import type { Channel, ConsumeMessage } from 'amqplib';
import { publishWithConfirm } from '@app/shared-rabbitmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainEventEnvelope, RETRY_COUNT_HEADER, RmqTopology } from '@app/shared-contracts';
import { ProcessDomainEventUseCase } from '../../application/process-domain-event.use-case';
import { PROCESSED_MESSAGE_STORE, ProcessedMessageStore } from '../../domain/ports/processed-message-store.port';
import { RabbitConnectionService } from './rabbit-connection.service';

@Injectable()
export class EventsConsumerService {
  private readonly logger = new Logger(EventsConsumerService.name);

  constructor(
    private readonly rabbitConnection: RabbitConnectionService,
    private readonly configService: ConfigService,
    private readonly processDomainEvent: ProcessDomainEventUseCase,
    @Inject(PROCESSED_MESSAGE_STORE)
    private readonly processedStore: ProcessedMessageStore,
  ) {
    this.rabbitConnection.onChannelsReady(async () => this.startConsuming());
  }

  private async startConsuming(): Promise<void> {
    const channel = this.rabbitConnection.getConsumeChannel();
    await channel.consume(
      RmqTopology.eventsQueue,
      (msg) => {
        void this.handleMessage(msg, channel);
      },
      { noAck: false },
    );
    this.logger.log(`Ожидание сообщений из очереди ${RmqTopology.eventsQueue}`);
  }

  private async handleMessage(msg: ConsumeMessage | null, channel: Channel): Promise<void> {
    if (!msg) return;

    let envelope: DomainEventEnvelope;
    try {
      envelope = EventsConsumerService.parseEnvelope(msg.content);
    } catch (err) {
      this.logger.error(
        `Некорректное тело сообщения, отправляем в DLQ: ${err instanceof Error ? err.message : String(err)}`,
      );
      channel.nack(msg, false, false);
      return;
    }

    const alreadyProcessed = await this.processedStore.isProcessed(envelope.messageId, 'consumer');
    if (alreadyProcessed) {
      this.logger.log(`messageId=${envelope.messageId} уже обработан, ack`);
      channel.ack(msg);
      return;
    }

    try {
      await this.processDomainEvent.execute(envelope);
      await this.processedStore.markProcessed(envelope.messageId, 'consumer');
      channel.ack(msg);
      this.logger.log(`Успешная обработка сообщения messageId=${envelope.messageId}`);
    } catch (err) {
      this.logger.warn(
        `Ошибка обработки messageId=${envelope.messageId}: ${err instanceof Error ? err.message : String(err)}`,
      );
      await this.retryOrDeadLetter(msg, channel, envelope);
    }
  }

  private async retryOrDeadLetter(msg: ConsumeMessage, channel: Channel, envelope: DomainEventEnvelope): Promise<void> {
    const maxRetries = this.configService.getOrThrow<number>('CONSUMER_EVENT_MAX_RETRIES');
    const headers: Record<string, unknown> = { ...(msg.properties.headers ?? {}) };
    const retry = Number(headers[RETRY_COUNT_HEADER] ?? 0);
    if (retry + 1 >= maxRetries) {
      this.logger.error(`Лимит повторов (${maxRetries}) для messageId=${envelope.messageId}, сообщение уходит в DLQ`);
      channel.nack(msg, false, false);
      return;
    }

    headers[RETRY_COUNT_HEADER] = retry + 1;
    const confirmChannel = this.rabbitConnection.getConfirmChannel();
    try {
      await publishWithConfirm(
        confirmChannel,
        { exchange: RmqTopology.eventsExchange, routingKey: RmqTopology.eventsRoutingKey },
        msg.content,
        {
          persistent: true,
          contentType: 'application/json',
          headers,
          messageId: envelope.messageId,
        },
      );
      channel.ack(msg);
      this.logger.warn(
        `Сообщение переотправлено в очередь событий (попытка ${retry + 2}/${maxRetries}) messageId=${envelope.messageId}`,
      );
    } catch (publishErr) {
      this.logger.error(
        `Не удалось переопубликовать сообщение messageId=${envelope.messageId}: ${publishErr instanceof Error ? publishErr.message : String(publishErr)}`,
      );
      channel.nack(msg, false, true);
    }
  }

  private static parseEnvelope(body: Buffer): DomainEventEnvelope {
    const raw: unknown = JSON.parse(body.toString());
    if (!EventsConsumerService.isDomainEventEnvelope(raw)) {
      throw new Error('Неверная структура DomainEventEnvelope');
    }
    return raw;
  }

  private static isDomainEventEnvelope(value: unknown): value is DomainEventEnvelope {
    if (!value || typeof value !== 'object') {
      return false;
    }
    const o = value as Record<string, unknown>;
    return (
      typeof o.messageId === 'string' &&
      typeof o.eventType === 'string' &&
      typeof o.occurredAt === 'string' &&
      typeof o.payload === 'object' &&
      o.payload !== null &&
      !Array.isArray(o.payload)
    );
  }
}
