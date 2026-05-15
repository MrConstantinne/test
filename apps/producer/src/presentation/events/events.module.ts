import { Module } from '@nestjs/common';
import { PublishDomainEventUseCase } from '../../application/publish-domain-event.use-case';
import { RabbitMqModule } from '../../infrastructure/rabbitmq/rabbitmq.module';
import { EventsController } from './events.controller';

@Module({
  imports: [RabbitMqModule],
  controllers: [EventsController],
  providers: [PublishDomainEventUseCase],
})
export class EventsModule {}
