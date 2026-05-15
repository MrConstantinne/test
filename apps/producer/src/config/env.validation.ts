import { plainToInstance } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min, Max, validateSync } from 'class-validator';

class ProducerEnv {
  @IsString()
  RABBITMQ_URL!: string;

  @IsOptional()
  @IsString()
  PRODUCER_HTTP_PORT?: string;

  @IsInt()
  @Min(1)
  @Max(10)
  PUBLISH_MAX_RETRIES!: number;

  @IsInt()
  @Min(50)
  @Max(60_000)
  PUBLISH_RETRY_BASE_DELAY_MS!: number;
}

export function validateProducerEnv(config: Record<string, unknown>): ProducerEnv {
  const allowDefaults = {
    ...config,
    PUBLISH_MAX_RETRIES: config.PUBLISH_MAX_RETRIES ?? 5,
    PUBLISH_RETRY_BASE_DELAY_MS: config.PUBLISH_RETRY_BASE_DELAY_MS ?? 500,
  };
  const validated = plainToInstance(ProducerEnv, allowDefaults, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { whitelist: true });
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return validated;
}
