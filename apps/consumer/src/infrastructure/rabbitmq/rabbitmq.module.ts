import { Module } from '@nestjs/common';
import { IdempotencyModule } from '../idempotency/idempotency.module';
import { ProcessDomainEventUseCase } from '../../application/process-domain-event.use-case';
import { NOTIFY_PUBLISHER } from '../../domain/ports/notify-publisher.port';
import { ConfirmNotifyPublisherService } from './confirm-notify-publisher.service';
import { EventsConsumerService } from './events-consumer.service';
import { RabbitConnectionService } from './rabbit-connection.service';
import { RabbitFullTopologyService } from './rabbit-full-topology.service';

@Module({
  imports: [IdempotencyModule],
  providers: [
    RabbitConnectionService,
    RabbitFullTopologyService,
    ConfirmNotifyPublisherService,
    {
      provide: NOTIFY_PUBLISHER,
      useExisting: ConfirmNotifyPublisherService,
    },
    ProcessDomainEventUseCase,
    EventsConsumerService,
  ],
})
export class RabbitMqModule {}
