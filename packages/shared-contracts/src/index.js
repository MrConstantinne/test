"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_MAX_RETRIES = exports.RETRY_COUNT_HEADER = exports.RmqTopology = void 0;
exports.RmqTopology = {
    eventsExchange: 'app.events',
    eventsQueue: 'events.queue',
    eventsRoutingKey: 'events.message',
    eventsDlxExchange: 'app.events.dlx',
    eventsDlqQueue: 'events.dlq',
    notifyExchange: 'app.notify',
    notifyQueue: 'notify.queue',
    notifyRoutingKey: 'notify.message',
    notifyDlxExchange: 'app.notify.dlx',
    notifyDlqQueue: 'notify.dlq',
};
exports.RETRY_COUNT_HEADER = 'x-retry-count';
exports.DEFAULT_MAX_RETRIES = 5;
//# sourceMappingURL=index.js.map