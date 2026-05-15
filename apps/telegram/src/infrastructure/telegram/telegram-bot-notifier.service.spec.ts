import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { TelegramBotNotifierService } from './telegram-bot-notifier.service';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('TelegramBotNotifierService', () => {
  it('отправляет сообщение в Telegram Bot API', async () => {
    mockedAxios.post.mockResolvedValue({ data: { ok: true } });
    const config = {
      getOrThrow: jest.fn((key: string) => {
        if (key === 'TELEGRAM_BOT_TOKEN') {
          return 'test-token';
        }
        if (key === 'TELEGRAM_CHAT_ID') {
          return '12345';
        }
        throw new Error(`Неизвестный ключ ${key}`);
      }),
    } as unknown as ConfigService;

    const notifier = new TelegramBotNotifierService(config);
    await notifier.sendMessage('тестовое уведомление');

    expect(mockedAxios.post).toHaveBeenCalledWith(
      'https://api.telegram.org/bottest-token/sendMessage',
      { chat_id: '12345', text: 'тестовое уведомление' },
      { timeout: 15_000 },
    );
  });
});
