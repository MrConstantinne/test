export const PROCESSED_MESSAGE_STORE = Symbol('PROCESSED_MESSAGE_STORE');

export interface ProcessedMessageStore {
  isProcessed(messageId: string, scope: string): Promise<boolean>;

  markProcessed(messageId: string, scope: string): Promise<void>;
}
