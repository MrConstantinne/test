import { Module } from '@nestjs/common';
import { RabbitConnectionService } from './rabbit-connection.service';
import { RabbitEventsTopologyService } from './rabbit-events-topology.service';
import { ConfirmEventPublisherService } from './confirm-event-publisher.service';
import { MESSAGE_PUBLISHER } from '../../domain/ports/message-publisher.port';

@Module({
  providers: [
    RabbitConnectionService,
    RabbitEventsTopologyService,
    ConfirmEventPublisherService,
    {
      provide: MESSAGE_PUBLISHER,
      useExisting: ConfirmEventPublisherService,
    },
  ],
  exports: [MESSAGE_PUBLISHER, RabbitConnectionService],
})
export class RabbitMqModule {}
