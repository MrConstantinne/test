import type { ConfirmChannel } from 'amqplib';
import { Injectable, Logger } from '@nestjs/common';
import { RmqTopology } from '@app/shared-contracts';
import { RabbitConnectionService } from './rabbit-connection.service';

@Injectable()
export class RabbitEventsTopologyService {
  private readonly logger = new Logger(RabbitEventsTopologyService.name);

  constructor(private readonly rabbitConnection: RabbitConnectionService) {
    this.rabbitConnection.onChannelsReady(async () => {
      const ch = this.rabbitConnection.getConfirmChannel();
      await this.assertTopology(ch);
      this.logger.log('Топология событий RabbitMQ объявлена');
    });
  }

  async assertTopology(ch: ConfirmChannel): Promise<void> {
    await ch.assertExchange(RmqTopology.eventsDlxExchange, 'fanout', { durable: true });
    await ch.assertQueue(RmqTopology.eventsDlqQueue, { durable: true });
    await ch.bindQueue(RmqTopology.eventsDlqQueue, RmqTopology.eventsDlxExchange, '');

    await ch.assertExchange(RmqTopology.eventsExchange, 'topic', { durable: true });
    await ch.assertQueue(RmqTopology.eventsQueue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RmqTopology.eventsDlxExchange,
      },
    });
    await ch.bindQueue(RmqTopology.eventsQueue, RmqTopology.eventsExchange, RmqTopology.eventsRoutingKey);
  }
}
