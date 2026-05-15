import type { ConfirmChannel, Options } from 'amqplib';
import {ConfirmPublishTarget} from "./interfaces";

export async function publishWithConfirm(
  channel: ConfirmChannel,
  target: ConfirmPublishTarget,
  body: Buffer,
  publishOptions: Options.Publish,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    let settled = false;

    const attemptPublish = (): void => {
      const accepted = channel.publish(target.exchange, target.routingKey, body, publishOptions, (err) => {
        if (settled) return;
        settled = true;

        err ? reject(err) : resolve();
      });

      if (!accepted) {
        channel.once('drain', attemptPublish);
      }
    };

    attemptPublish();
  });

  await channel.waitForConfirms();
}
