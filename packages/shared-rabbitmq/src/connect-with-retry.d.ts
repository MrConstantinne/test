import { ConnectWithRetryOptions } from "./interfaces";
export declare function delay(ms: number): Promise<void>;
export declare function connectWithRetry(options: ConnectWithRetryOptions): Promise<void>;
