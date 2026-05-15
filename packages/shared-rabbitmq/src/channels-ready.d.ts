export declare class ChannelsReadyRegistry {
    private readonly listeners;
    onReady(listener: () => Promise<void>): void;
    notifyReady(): Promise<void>;
}
