"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishWithConfirm = publishWithConfirm;
async function publishWithConfirm(channel, target, body, publishOptions) {
    await new Promise((resolve, reject) => {
        let settled = false;
        const attemptPublish = () => {
            const accepted = channel.publish(target.exchange, target.routingKey, body, publishOptions, (err) => {
                if (settled)
                    return;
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
//# sourceMappingURL=confirm-publish.js.map