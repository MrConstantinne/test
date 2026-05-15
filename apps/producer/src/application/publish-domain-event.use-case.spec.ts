import { PublishDomainEventUseCase } from './publish-domain-event.use-case';
import { MessagePublisher } from '../domain/ports/message-publisher.port';

describe('PublishDomainEventUseCase', () => {
  it('вызывает publish у MessagePublisher', async () => {
    const publisher: Pick<MessagePublisher, 'publish'> = {
      publish: jest.fn().mockResolvedValue(undefined),
    };
    const uc = new PublishDomainEventUseCase(publisher as MessagePublisher);
    await uc.execute({
      messageId: '550e8400-e29b-41d4-a716-446655440000',
      eventType: 'Unit.Test',
      payload: { x: 1 },
      occurredAt: new Date().toISOString(),
    });
    expect(publisher.publish).toHaveBeenCalledTimes(1);
  });
});
