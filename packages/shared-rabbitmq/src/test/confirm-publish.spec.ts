import type { ConfirmChannel } from 'amqplib';
import { publishWithConfirm } from '../confirm-publish';

describe('publishWithConfirm', () => {
  it('публикует один раз при успешном publish и ждёт confirms', async () => {
    const publish = jest.fn().mockImplementation((_ex, _rk, _body, _opts, cb: (err: null) => void) => {
      cb(null);
      return true;
    });
    const waitForConfirms = jest.fn().mockResolvedValue(undefined);
    const channel = {
      publish,
      waitForConfirms,
      once: jest.fn(),
    } as unknown as ConfirmChannel;

    await publishWithConfirm(
      channel,
      { exchange: 'ex', routingKey: 'rk' },
      Buffer.from('{}'),
      { persistent: true },
    );

    expect(publish).toHaveBeenCalledTimes(1);
    expect(waitForConfirms).toHaveBeenCalledTimes(1);
  });

  it('при backpressure ждёт drain и публикует повторно без двойного resolve', async () => {
    let drainHandler: (() => void) | undefined;
    const publish = jest
      .fn()
      .mockImplementationOnce((_ex, _rk, _body, _opts, cb: (err: null) => void) => {
        return false;
      })
      .mockImplementationOnce((_ex, _rk, _body, _opts, cb: (err: null) => void) => {
        cb(null);
        return true;
      });

    const channel = {
      publish,
      waitForConfirms: jest.fn().mockResolvedValue(undefined),
      once: jest.fn((event: string, handler: () => void) => {
        if (event === 'drain') {
          drainHandler = handler;
        }
      }),
    } as unknown as ConfirmChannel;

    const publishPromise = publishWithConfirm(
      channel,
      { exchange: 'ex', routingKey: 'rk' },
      Buffer.from('{}'),
      { persistent: true },
    );

    expect(publish).toHaveBeenCalledTimes(1);
    drainHandler?.();
    await publishPromise;

    expect(publish).toHaveBeenCalledTimes(2);
  });
});
