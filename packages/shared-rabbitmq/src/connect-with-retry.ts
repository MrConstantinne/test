import {ConnectWithRetryOptions} from "./interfaces";

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function connectWithRetry(options: ConnectWithRetryOptions): Promise<void> {
  const { maxAttempts, baseDelayMs, label, connect, onAttemptError } = options;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await connect();
      return;
    } catch (err) {
      lastError = err;
      onAttemptError?.(attempt, err);
      if (attempt >= maxAttempts) break;

      await delay(baseDelayMs * 2 ** (attempt - 1));
    }
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`Не удалось подключиться к ${label} после ${maxAttempts} попыток: ${message}`);
}
