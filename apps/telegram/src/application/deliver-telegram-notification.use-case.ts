import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotifyEnvelope } from '@app/shared-contracts';
import { TELEGRAM_NOTIFIER, TelegramNotifier } from '../domain/ports/telegram-notifier.port';

@Injectable()
export class DeliverTelegramNotificationUseCase {
  private readonly logger = new Logger(DeliverTelegramNotificationUseCase.name);

  constructor(
    @Inject(TELEGRAM_NOTIFIER)
    private readonly telegramNotifier: TelegramNotifier,
  ) {}

  async execute(envelope: NotifyEnvelope): Promise<void> {
    this.logger.log(`Доставка уведомления в Telegram messageId=${envelope.messageId}`);
    await this.telegramNotifier.sendMessage(envelope.telegramText);
    this.logger.log(`Уведомление доставлено messageId=${envelope.messageId}`);
  }
}
