export interface ConfirmPublishTarget {
    exchange: string;
    routingKey: string;
}
export interface ConnectWithRetryOptions {
    maxAttempts: number;
    baseDelayMs: number;
    label: string;
    connect: () => Promise<void>;
    onAttemptError?: (attempt: number, error: unknown) => void;
}
