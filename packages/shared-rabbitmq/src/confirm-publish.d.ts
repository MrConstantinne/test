import type { ConfirmChannel, Options } from 'amqplib';
import { ConfirmPublishTarget } from "./interfaces";
export declare function publishWithConfirm(channel: ConfirmChannel, target: ConfirmPublishTarget, body: Buffer, publishOptions: Options.Publish): Promise<void>;
