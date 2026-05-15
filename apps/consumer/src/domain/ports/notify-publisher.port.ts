import { NotifyEnvelope } from '@app/shared-contracts';

export const NOTIFY_PUBLISHER = Symbol('NOTIFY_PUBLISHER');

export interface NotifyPublisher {
  publish(envelope: NotifyEnvelope): Promise<void>;
}
