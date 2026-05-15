import { Inject, Injectable, Logger } from '@nestjs/common';
import { DomainEventEnvelope, NotifyEnvelope } from '@app/shared-contracts';
import { NOTIFY_PUBLISHER, NotifyPublisher } from '../domain/ports/notify-publisher.port';

@Injectable()
export class ProcessDomainEventUseCase {
  private readonly logger = new Logger(ProcessDomainEventUseCase.name);

  constructor(
    @Inject(NOTIFY_PUBLISHER)
    private readonly notifyPublisher: NotifyPublisher,
  ) {}

  async execute(event: DomainEventEnvelope): Promise<void> {
    this.logger.log(`Обработка доменного события messageId=${event.messageId} тип=${event.eventType}`);
    const notify: NotifyEnvelope = {
      messageId: event.messageId,
      sourceEventType: event.eventType,
      telegramText: this.formatTelegramText(event),
      payload: event.payload,
      occurredAt: event.occurredAt,
    };
    await this.notifyPublisher.publish(notify);
    this.logger.log(`Уведомление поставлено в очередь notify для messageId=${event.messageId}`);
  }

  private formatTelegramText(event: DomainEventEnvelope): string {
    const lines = [
      `Тип события: ${event.eventType}`,
      `Идентификатор: ${event.messageId}`,
      `Время: ${event.occurredAt}`,
      `Данные: ${JSON.stringify(event.payload)}`,
    ];
    return lines.join('\n');
  }
}
