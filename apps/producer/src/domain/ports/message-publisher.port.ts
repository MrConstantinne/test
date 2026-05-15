import { DomainEventEnvelope } from '@app/shared-contracts';

export const MESSAGE_PUBLISHER = Symbol('MESSAGE_PUBLISHER');

export interface MessagePublisher {
  publish(event: DomainEventEnvelope): Promise<void>;
}
