import { connectWithRetry, delay } from '../connect-with-retry';

describe('connectWithRetry', () => {
  it('вызывает connect один раз при успехе', async () => {
    const connect = jest.fn().mockResolvedValue(undefined);
    await connectWithRetry({
      maxAttempts: 3,
      baseDelayMs: 10,
      label: 'test',
      connect,
    });
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('повторяет попытки и бросает ошибку после исчерпания лимита', async () => {
    const connect = jest
      .fn()
      .mockRejectedValueOnce(new Error('временный сбой'))
      .mockRejectedValueOnce(new Error('временный сбой'))
      .mockRejectedValueOnce(new Error('финальный сбой'));

    await expect(
      connectWithRetry({
        maxAttempts: 3,
        baseDelayMs: 1,
        label: 'RabbitMQ',
        connect,
      }),
    ).rejects.toThrow(/Не удалось подключиться к RabbitMQ/);

    expect(connect).toHaveBeenCalledTimes(3);
  });

  it('delay ожидает указанное время', async () => {
    const started = Date.now();
    await delay(20);
    expect(Date.now() - started).toBeGreaterThanOrEqual(15);
  });
});
