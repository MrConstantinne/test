export declare const RmqTopology: {
    readonly eventsExchange: "app.events";
    readonly eventsQueue: "events.queue";
    readonly eventsRoutingKey: "events.message";
    readonly eventsDlxExchange: "app.events.dlx";
    readonly eventsDlqQueue: "events.dlq";
    readonly notifyExchange: "app.notify";
    readonly notifyQueue: "notify.queue";
    readonly notifyRoutingKey: "notify.message";
    readonly notifyDlxExchange: "app.notify.dlx";
    readonly notifyDlqQueue: "notify.dlq";
};
export declare const RETRY_COUNT_HEADER = "x-retry-count";
export declare const DEFAULT_MAX_RETRIES = 5;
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
