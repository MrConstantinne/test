export class ChannelsReadyRegistry {
  private readonly listeners: Array<() => Promise<void>> = [];

  onReady(listener: () => Promise<void>): void {
    this.listeners.push(listener);
  }

  async notifyReady(): Promise<void> {
    for (const listener of this.listeners) {
      await listener();
    }
  }
}
