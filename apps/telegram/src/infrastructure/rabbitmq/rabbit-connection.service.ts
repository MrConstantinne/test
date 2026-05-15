import type { Channel, ChannelModel, ConfirmChannel } from 'amqplib';
import { connect } from 'amqplib';
import { ChannelsReadyRegistry, connectWithRetry, delay } from '@app/shared-rabbitmq';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const STARTUP_MAX_ATTEMPTS = 15;
const STARTUP_BASE_DELAY_MS = 1_000;
const RECONNECT_BASE_DELAY_MS = 2_000;
const RECONNECT_MAX_DELAY_MS = 30_000;

@Injectable()
export class RabbitConnectionService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitConnectionService.name);
  private readonly channelsReady = new ChannelsReadyRegistry();
  private connection: ChannelModel | null = null;
  private consumeChannel: Channel | null = null;
  private confirmChannel: ConfirmChannel | null = null;
  private destroying = false;
  private intentionalClose = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    await connectWithRetry({
      maxAttempts: STARTUP_MAX_ATTEMPTS,
      baseDelayMs: STARTUP_BASE_DELAY_MS,
      label: 'RabbitMQ (telegram)',
      connect: () => this.establishConnection(),
      onAttemptError: (attempt, err) => {
        this.logger.warn(
          `Попытка подключения ${attempt}/${STARTUP_MAX_ATTEMPTS} не удалась: ${err instanceof Error ? err.message : String(err)}`,
        );
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    this.destroying = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    await this.close();
  }

  onChannelsReady(listener: () => Promise<void>): void {
    this.channelsReady.onReady(listener);
  }

  getConsumeChannel(): Channel {
    if (!this.consumeChannel) {
      throw new Error('Consumer-канал RabbitMQ не готов (telegram-service)');
    }
    return this.consumeChannel;
  }

  getConfirmChannel(): ConfirmChannel {
    if (!this.confirmChannel) {
      throw new Error('Confirm-канал RabbitMQ не готов (telegram-service)');
    }
    return this.confirmChannel;
  }

  private async establishConnection(): Promise<void> {
    await this.close();
    const url = this.configService.getOrThrow<string>('RABBITMQ_URL');
    this.logger.log('Подключение к RabbitMQ (telegram-service)…');
    const conn = await connect(url);
    this.connection = conn;
    conn.on('error', (err) => this.logger.error(`Ошибка соединения RabbitMQ: ${err.message}`));
    conn.on('close', () => {
      this.consumeChannel = null;
      this.confirmChannel = null;
      this.connection = null;
      this.logger.warn('Соединение RabbitMQ закрыто');
      if (!this.intentionalClose && !this.destroying) {
        void this.scheduleReconnect();
      }
    });
    this.consumeChannel = await conn.createChannel();
    this.confirmChannel = await conn.createConfirmChannel();
    await this.consumeChannel.prefetch(10);
    this.reconnectAttempt = 0;
    this.logger.log('Каналы RabbitMQ telegram-service готовы');
    await this.channelsReady.notifyReady();
  }

  private async scheduleReconnect(): Promise<void> {
    if (this.destroying || this.reconnectTimer) {
      return;
    }
    this.reconnectAttempt += 1;
    const wait = Math.min(RECONNECT_BASE_DELAY_MS * 2 ** (this.reconnectAttempt - 1), RECONNECT_MAX_DELAY_MS);
    this.logger.warn(`Переподключение к RabbitMQ через ${wait} мс (попытка ${this.reconnectAttempt})`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void connectWithRetry({
        maxAttempts: 5,
        baseDelayMs: RECONNECT_BASE_DELAY_MS,
        label: 'RabbitMQ (telegram, reconnect)',
        connect: () => this.establishConnection(),
        onAttemptError: (_attempt, err) => {
          this.logger.warn(`Ошибка переподключения: ${err instanceof Error ? err.message : String(err)}`);
        },
      }).catch((err) => {
        this.logger.error(`Переподключение не удалось: ${err instanceof Error ? err.message : String(err)}`);
        void this.scheduleReconnect();
      });
    }, wait);
    await delay(0);
  }

  private async close(): Promise<void> {
    this.intentionalClose = true;
    try {
      await this.consumeChannel?.close();
    } catch {
      /* ignore */
    }
    try {
      await this.confirmChannel?.close();
    } catch {
      /* ignore */
    }
    try {
      await this.connection?.close();
    } catch {
      /* ignore */
    }
    this.consumeChannel = null;
    this.confirmChannel = null;
    this.connection = null;
    this.intentionalClose = false;
  }
}
