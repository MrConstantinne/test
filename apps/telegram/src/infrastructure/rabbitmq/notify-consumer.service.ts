import type { Channel, ConsumeMessage } from 'amqplib';
import { publishWithConfirm } from '@app/shared-rabbitmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotifyEnvelope, RETRY_COUNT_HEADER, RmqTopology } from '@app/shared-contracts';
import { DeliverTelegramNotificationUseCase } from '../../application/deliver-telegram-notification.use-case';
import { PROCESSED_MESSAGE_STORE, ProcessedMessageStore } from '../../domain/ports/processed-message-store.port';
import { RabbitConnectionService } from './rabbit-connection.service';

@Injectable()
export class NotifyConsumerService {
  private readonly logger = new Logger(NotifyConsumerService.name);

  constructor(
    private readonly rabbitConnection: RabbitConnectionService,
    private readonly configService: ConfigService,
    private readonly deliverTelegramNotification: DeliverTelegramNotificationUseCase,
    @Inject(PROCESSED_MESSAGE_STORE)
    private readonly processedStore: ProcessedMessageStore,
  ) {
    this.rabbitConnection.onChannelsReady(async () => this.startConsuming());
  }

  private async startConsuming(): Promise<void> {
    const channel = this.rabbitConnection.getConsumeChannel();
    await channel.consume(
      RmqTopology.notifyQueue,
      (msg) => {
        void this.handleMessage(msg, channel);
      },
      { noAck: false },
    );
    this.logger.log(`Ожидание уведомлений из очереди ${RmqTopology.notifyQueue}`);
  }

  private async handleMessage(msg: ConsumeMessage | null, channel: Channel): Promise<void> {
    if (!msg) {
      return;
    }

    let envelope: NotifyEnvelope;
    try {
      envelope = NotifyConsumerService.parseEnvelope(msg.content);
    } catch (err) {
      this.logger.error(
        `Некорректное тело уведомления, DLQ: ${err instanceof Error ? err.message : String(err)}`,
      );
      channel.nack(msg, false, false);
      return;
    }

    const processed = await this.processedStore.isProcessed(envelope.messageId, 'telegram');
    if (processed) {
      this.logger.log(`Идемпотентность telegram: messageId=${envelope.messageId} уже отправлен, ack`);
      channel.ack(msg);
      return;
    }

    try {
      await this.deliverTelegramNotification.execute(envelope);
      await this.processedStore.markProcessed(envelope.messageId, 'telegram');
      channel.ack(msg);
      this.logger.log(`Уведомление успешно обработано messageId=${envelope.messageId}`);
    } catch (err) {
      this.logger.warn(
        `Сбой отправки в Telegram messageId=${envelope.messageId}: ${err instanceof Error ? err.message : String(err)}`,
      );
      await this.retryOrDeadLetter(msg, channel, envelope);
    }
  }

  private async retryOrDeadLetter(msg: ConsumeMessage, channel: Channel, envelope: NotifyEnvelope): Promise<void> {
    const maxRetries = this.configService.getOrThrow<number>('TELEGRAM_CONSUMER_MAX_RETRIES');
    const headers: Record<string, unknown> = { ...(msg.properties.headers ?? {}) };
    const retry = Number(headers[RETRY_COUNT_HEADER] ?? 0);
    if (retry + 1 >= maxRetries) {
      this.logger.error(`Лимит повторов telegram consumer для messageId=${envelope.messageId}, DLQ`);
      channel.nack(msg, false, false);
      return;
    }

    headers[RETRY_COUNT_HEADER] = retry + 1;
    const confirmChannel = this.rabbitConnection.getConfirmChannel();
    try {
      await publishWithConfirm(
        confirmChannel,
        { exchange: RmqTopology.notifyExchange, routingKey: RmqTopology.notifyRoutingKey },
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
        `Уведомление возвращено в очередь notify, попытка ${retry + 2}/${maxRetries}, messageId=${envelope.messageId}`,
      );
    } catch (publishErr) {
      this.logger.error(
        `Не удалось переопубликовать уведомление messageId=${envelope.messageId}: ${publishErr instanceof Error ? publishErr.message : String(publishErr)}`,
      );
      channel.nack(msg, false, true);
    }
  }

  private static parseEnvelope(body: Buffer): NotifyEnvelope {
    const raw: unknown = JSON.parse(body.toString());
    if (!NotifyConsumerService.isNotifyEnvelope(raw)) {
      throw new Error('Неверная структура NotifyEnvelope');
    }
    return raw;
  }

  private static isNotifyEnvelope(value: unknown): value is NotifyEnvelope {
    if (!value || typeof value !== 'object') {
      return false;
    }
    const o = value as Record<string, unknown>;
    return (
      typeof o.messageId === 'string' &&
      typeof o.sourceEventType === 'string' &&
      typeof o.telegramText === 'string' &&
      typeof o.occurredAt === 'string' &&
      typeof o.payload === 'object' &&
      o.payload !== null &&
      !Array.isArray(o.payload)
    );
  }
}
