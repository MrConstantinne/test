export const TELEGRAM_NOTIFIER = Symbol('TELEGRAM_NOTIFIER');

export interface TelegramNotifier {
  sendMessage(text: string): Promise<void>;
}
