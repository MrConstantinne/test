"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChannelsReadyRegistry = void 0;
class ChannelsReadyRegistry {
    constructor() {
        this.listeners = [];
    }
    onReady(listener) {
        this.listeners.push(listener);
    }
    async notifyReady() {
        for (const listener of this.listeners) {
            await listener();
        }
    }
}
exports.ChannelsReadyRegistry = ChannelsReadyRegistry;
//# sourceMappingURL=channels-ready.js.map