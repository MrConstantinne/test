import { ConfigService } from '@nestjs/config';
import { HybridProcessedMessageStore } from './hybrid-processed-message.store';

describe('HybridProcessedMessageStore', () => {
  it('без Redis хранит обработанные идентификаторы в памяти', async () => {
    const config = {
      get: jest.fn().mockImplementation((key: string) => (key === 'REDIS_URL' ? undefined : undefined)),
    } as unknown as ConfigService;

    const store = new HybridProcessedMessageStore(config);
    expect(await store.isProcessed('mid-1', 'consumer')).toBe(false);
    await store.markProcessed('mid-1', 'consumer');
    expect(await store.isProcessed('mid-1', 'consumer')).toBe(true);
    await store.onModuleDestroy();
  });
});
