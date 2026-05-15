import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventsModule } from './presentation/events/events.module';
import { RabbitMqModule } from './infrastructure/rabbitmq/rabbitmq.module';
import { validateProducerEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateProducerEnv,
    }),
    RabbitMqModule,
    EventsModule,
  ],
})
export class AppModule {}
