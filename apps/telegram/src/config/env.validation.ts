import { plainToInstance } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, validateSync } from 'class-validator';

class TelegramEnv {
  @IsString()
  RABBITMQ_URL!: string;

  @IsString()
  TELEGRAM_BOT_TOKEN!: string;

  @IsString()
  TELEGRAM_CHAT_ID!: string;

  @IsOptional()
  @IsString()
  REDIS_URL?: string;

  @IsOptional()
  @IsString()
  TELEGRAM_HTTP_PORT?: string;

  @IsInt()
  @Min(1)
  @Max(20)
  TELEGRAM_CONSUMER_MAX_RETRIES!: number;
}

export function validateTelegramEnv(config: Record<string, unknown>): TelegramEnv {
  const withDefaults = {
    ...config,
    TELEGRAM_CONSUMER_MAX_RETRIES: config.TELEGRAM_CONSUMER_MAX_RETRIES ?? 5,
  };
  const validated = plainToInstance(TelegramEnv, withDefaults, { enableImplicitConversion: true });
  const errors = validateSync(validated, { whitelist: true });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validated;
}
