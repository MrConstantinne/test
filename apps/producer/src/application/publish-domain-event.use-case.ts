import { Inject, Injectable, Logger } from '@nestjs/common';
import { DomainEventEnvelope } from '@app/shared-contracts';
import { MESSAGE_PUBLISHER, MessagePublisher } from '../domain/ports/message-publisher.port';

@Injectable()
export class PublishDomainEventUseCase {
  private readonly logger = new Logger(PublishDomainEventUseCase.name);

  constructor(
    @Inject(MESSAGE_PUBLISHER)
    private readonly publisher: MessagePublisher,
  ) {}

  async execute(event: DomainEventEnvelope): Promise<void> {
    this.logger.log(`Публикация события messageId=${event.messageId} тип=${event.eventType}`);
    await this.publisher.publish(event);
    this.logger.log(`Событие успешно отправлено в брокер messageId=${event.messageId}`);
  }
}
