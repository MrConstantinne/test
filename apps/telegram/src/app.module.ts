import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IdempotencyModule } from './infrastructure/idempotency/idempotency.module';
import { RabbitMqModule } from './infrastructure/rabbitmq/rabbitmq.module';
import { validateTelegramEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateTelegramEnv,
    }),
    IdempotencyModule,
    RabbitMqModule,
  ],
})
export class AppModule {}
