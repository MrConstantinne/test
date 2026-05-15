import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { TelegramNotifier } from '../../domain/ports/telegram-notifier.port';

@Injectable()
export class TelegramBotNotifierService implements TelegramNotifier {
  private readonly logger = new Logger(TelegramBotNotifierService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendMessage(text: string): Promise<void> {
    const token = this.configService.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
    const chatId = this.configService.getOrThrow<string>('TELEGRAM_CHAT_ID');
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    this.logger.log('Отправка сообщения в Telegram Bot API');
    await axios.post(
      url,
      {
        chat_id: chatId,
        text,
      },
      { timeout: 15_000 },
    );
    this.logger.log('Сообщение успешно принято Telegram API');
  }
}
