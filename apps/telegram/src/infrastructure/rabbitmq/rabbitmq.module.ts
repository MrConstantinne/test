import { Module } from '@nestjs/common';
import { IdempotencyModule } from '../idempotency/idempotency.module';
import { TelegramBotNotifierService } from '../telegram/telegram-bot-notifier.service';
import { DeliverTelegramNotificationUseCase } from '../../application/deliver-telegram-notification.use-case';
import { TELEGRAM_NOTIFIER } from '../../domain/ports/telegram-notifier.port';
import { NotifyConsumerService } from './notify-consumer.service';
import { RabbitConnectionService } from './rabbit-connection.service';
import { RabbitNotifyTopologyService } from './rabbit-notify-topology.service';

@Module({
  imports: [IdempotencyModule],
  providers: [
    RabbitConnectionService,
    RabbitNotifyTopologyService,
    TelegramBotNotifierService,
    {
      provide: TELEGRAM_NOTIFIER,
      useExisting: TelegramBotNotifierService,
    },
    DeliverTelegramNotificationUseCase,
    NotifyConsumerService,
  ],
})
export class RabbitMqModule {}
