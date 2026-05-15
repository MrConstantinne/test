"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.delay = delay;
exports.connectWithRetry = connectWithRetry;
function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
async function connectWithRetry(options) {
    const { maxAttempts, baseDelayMs, label, connect, onAttemptError } = options;
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            await connect();
            return;
        }
        catch (err) {
            lastError = err;
            onAttemptError?.(attempt, err);
            if (attempt >= maxAttempts)
                break;
            await delay(baseDelayMs * 2 ** (attempt - 1));
        }
    }
    const message = lastError instanceof Error ? lastError.message : String(lastError);
    throw new Error(`Не удалось подключиться к ${label} после ${maxAttempts} попыток: ${message}`);
}
//# sourceMappingURL=connect-with-retry.js.map