import { delay, publishWithConfirm } from '@app/shared-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotifyEnvelope, RmqTopology } from '@app/shared-contracts';
import { NotifyPublisher } from '../../domain/ports/notify-publisher.port';
import { RabbitConnectionService } from './rabbit-connection.service';

@Injectable()
export class ConfirmNotifyPublisherService implements NotifyPublisher {
  private readonly logger = new Logger(ConfirmNotifyPublisherService.name);

  constructor(
    private readonly rabbitConnection: RabbitConnectionService,
    private readonly configService: ConfigService,
  ) {}

  async publish(envelope: NotifyEnvelope): Promise<void> {
    const body = Buffer.from(JSON.stringify(envelope));
    const maxRetries = this.configService.getOrThrow<number>('NOTIFY_PUBLISH_MAX_RETRIES');
    const baseDelayMs = this.configService.getOrThrow<number>('NOTIFY_PUBLISH_RETRY_BASE_DELAY_MS');
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this.publishOnce(body, envelope.messageId);
        return;
      } catch (err) {
        lastError = err;
        const wait = baseDelayMs * 2 ** (attempt - 1);
        this.logger.warn(
          `Ошибка публикации уведомления (попытка ${attempt}/${maxRetries}), пауза ${wait} мс: ${err instanceof Error ? err.message : String(err)}`,
        );
        await delay(wait);
      }
    }
    this.logger.error('Не удалось опубликовать уведомление после всех попыток');
    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  }

  private async publishOnce(body: Buffer, messageId: string): Promise<void> {
    const ch = this.rabbitConnection.getConfirmChannel();
    await publishWithConfirm(
      ch,
      { exchange: RmqTopology.notifyExchange, routingKey: RmqTopology.notifyRoutingKey },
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
