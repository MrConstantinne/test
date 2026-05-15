import type { Channel } from 'amqplib';
import { Injectable, Logger } from '@nestjs/common';
import { RmqTopology } from '@app/shared-contracts';
import { RabbitConnectionService } from './rabbit-connection.service';

@Injectable()
export class RabbitNotifyTopologyService {
  private readonly logger = new Logger(RabbitNotifyTopologyService.name);

  constructor(private readonly rabbitConnection: RabbitConnectionService) {
    this.rabbitConnection.onChannelsReady(async () => {
      const ch = this.rabbitConnection.getConsumeChannel();
      await RabbitNotifyTopologyService.assertNotifyTopology(ch);
      this.logger.log('Топология очереди notify объявлена');
    });
  }

  static async assertNotifyTopology(ch: Channel): Promise<void> {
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
