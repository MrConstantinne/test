import { plainToInstance } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, validateSync } from 'class-validator';

class ConsumerEnv {
  @IsString()
  RABBITMQ_URL!: string;

  @IsOptional()
  @IsString()
  REDIS_URL?: string;

  @IsOptional()
  @IsString()
  CONSUMER_HTTP_PORT?: string;

  @IsInt()
  @Min(1)
  @Max(15)
  NOTIFY_PUBLISH_MAX_RETRIES!: number;

  @IsInt()
  @Min(50)
  @Max(60_000)
  NOTIFY_PUBLISH_RETRY_BASE_DELAY_MS!: number;

  @IsInt()
  @Min(1)
  @Max(20)
  CONSUMER_EVENT_MAX_RETRIES!: number;
}

export function validateConsumerEnv(config: Record<string, unknown>): ConsumerEnv {
  const withDefaults = {
    ...config,
    NOTIFY_PUBLISH_MAX_RETRIES: config.NOTIFY_PUBLISH_MAX_RETRIES ?? 5,
    NOTIFY_PUBLISH_RETRY_BASE_DELAY_MS: config.NOTIFY_PUBLISH_RETRY_BASE_DELAY_MS ?? 500,
    CONSUMER_EVENT_MAX_RETRIES: config.CONSUMER_EVENT_MAX_RETRIES ?? 5,
  };
  const validated = plainToInstance(ConsumerEnv, withDefaults, { enableImplicitConversion: true });
  const errors = validateSync(validated, { whitelist: true });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validated;
}
