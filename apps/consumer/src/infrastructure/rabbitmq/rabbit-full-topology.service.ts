import type { Channel } from 'amqplib';
import { Injectable, Logger } from '@nestjs/common';
import { RmqTopology } from '@app/shared-contracts';
import { RabbitConnectionService } from './rabbit-connection.service';

/** Объявляет топологию доменных событий и очереди уведомлений + DLQ. */
@Injectable()
export class RabbitFullTopologyService {
  private readonly logger = new Logger(RabbitFullTopologyService.name);

  constructor(private readonly rabbitConnection: RabbitConnectionService) {
    this.rabbitConnection.onChannelsReady(async () => {
      const ch = this.rabbitConnection.getConsumeChannel();
      await RabbitFullTopologyService.assertFullTopology(ch);
      this.logger.log('Топология RabbitMQ для consumer объявлена');
    });
  }

  static async assertFullTopology(ch: Channel): Promise<void> {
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

    await ch.assertExchange(RmqTopology.notifyDlxExchange, 'fanout', { durable: true });
    await ch.assertQueue(RmqTopology.notifyDlqQueue, { durable: true });
    await ch.bindQueue(RmqTopology.notifyDlqQueue, RmqTopology.notifyDlxExchange, '');

    await ch.assertExchange(RmqTopology.notifyExchange, 'topic', { durable: true });
    await ch.assertQueue(RmqTopology.notifyQueue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RmqTopology.notifyDlxExchange,
      },
    });
    await ch.bindQueue(RmqTopology.notifyQueue, RmqTopology.notifyExchange, RmqTopology.notifyRoutingKey);
  }
}
