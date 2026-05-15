import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { ProcessedMessageStore } from '../../domain/ports/processed-message-store.port';

const TTL_SECONDS = 60 * 60 * 24 * 30;

@Injectable()
export class HybridProcessedMessageStore implements ProcessedMessageStore, OnModuleDestroy {
  private readonly logger = new Logger(HybridProcessedMessageStore.name);
  private readonly redis: Redis | null;
  private readonly memoryKeys = new Set<string>();

  constructor(configService: ConfigService) {
    const url = configService.get<string>('REDIS_URL');
    if (url) {
      this.redis = new Redis(url);
      this.redis.on('error', (err) => this.logger.error(`Ошибка Redis: ${err.message}`));
      this.logger.log('Идемпотентность telegram-service: Redis');
    } else {
      this.redis = null;
      this.logger.warn('Идемпотентность telegram-service: память процесса (без Redis)');
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
  }

  async isProcessed(messageId: string, scope: string): Promise<boolean> {
    const key = HybridProcessedMessageStore.storageKey(scope, messageId);
    if (this.redis) {
      const v = await this.redis.get(key);
      return v === '1';
    }
    return this.memoryKeys.has(key);
  }

  async markProcessed(messageId: string, scope: string): Promise<void> {
    const key = HybridProcessedMessageStore.storageKey(scope, messageId);
    if (this.redis) {
      await this.redis.set(key, '1', 'EX', TTL_SECONDS);
    } else {
      this.memoryKeys.add(key);
    }
    this.logger.debug(`Отмечено как отправлено scope=${scope} messageId=${messageId}`);
  }

  private static storageKey(scope: string, messageId: string): string {
    return `idempotency:${scope}:${messageId}`;
  }
}
