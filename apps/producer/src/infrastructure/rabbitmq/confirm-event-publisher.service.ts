import { delay, publishWithConfirm } from '@app/shared-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainEventEnvelope, RmqTopology } from '@app/shared-contracts';
import { MessagePublisher } from '../../domain/ports/message-publisher.port';
import { RabbitConnectionService } from './rabbit-connection.service';

@Injectable()
export class ConfirmEventPublisherService implements MessagePublisher {
  private readonly logger = new Logger(ConfirmEventPublisherService.name);

  constructor(
    private readonly rabbitConnection: RabbitConnectionService,
    private readonly configService: ConfigService,
  ) {}

  async publish(event: DomainEventEnvelope): Promise<void> {
    const body = Buffer.from(JSON.stringify(event));
    const maxRetries = this.configService.getOrThrow<number>('PUBLISH_MAX_RETRIES');
    const baseDelayMs = this.configService.getOrThrow<number>('PUBLISH_RETRY_BASE_DELAY_MS');
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this.publishOnce(body, event.messageId);
        return;
      } catch (err) {
        lastError = err;
        const wait = baseDelayMs * 2 ** (attempt - 1);
        this.logger.warn(
          `Временная ошибка публикации (попытка ${attempt}/${maxRetries}), повтор через ${wait} мс: ${err instanceof Error ? err.message : String(err)}`,
        );
        await delay(wait);
      }
    }
    this.logger.error(`Не удалось опубликовать сообщение после ${maxRetries} попыток`);
    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  }

  private async publishOnce(body: Buffer, messageId: string): Promise<void> {
    const ch = this.rabbitConnection.getConfirmChannel();
    await publishWithConfirm(
      ch,
      { exchange: RmqTopology.eventsExchange, routingKey: RmqTopology.eventsRoutingKey },
      body,
      {
        persistent: true,
        contentType: 'application/json',
        messageId,
        timestamp: Date.now(),
      },
    );
  }
}
