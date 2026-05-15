export const RmqTopology = {
  eventsExchange: 'app.events',
  eventsQueue: 'events.queue',
  eventsRoutingKey: 'events.message',
  eventsDlxExchange: 'app.events.dlx',
  eventsDlqQueue: 'events.dlq',

  notifyExchange: 'app.notify',
  notifyQueue: 'notify.queue',
  notifyRoutingKey: 'notify.message',
  notifyDlxExchange: 'app.notify.dlx',
  notifyDlqQueue: 'notify.dlq',
} as const;

export const RETRY_COUNT_HEADER = 'x-retry-count';

export const DEFAULT_MAX_RETRIES = 5;

export interface DomainEventEnvelope<T = Record<string, unknown>> {
  messageId: string;
  eventType: string;
  payload: T;
  occurredAt: string;
}

export interface NotifyEnvelope<T = Record<string, unknown>> {
  messageId: string;
  sourceEventType: string;
  telegramText: string;
  payload: T;
  occurredAt: string;
}
