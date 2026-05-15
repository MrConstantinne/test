import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

export class PublishEventDto {
  @ApiPropertyOptional({
    description: 'Уникальный идентификатор сообщения (UUID); если не задан — будет сгенерирован',
  })
  @IsOptional()
  @IsUUID()
  messageId?: string;

  @ApiProperty({ description: 'Тип доменного события', example: 'Order.Created' })
  @IsString()
  eventType!: string;

  @ApiProperty({
    description: 'Полезная нагрузка события (JSON-объект)',
    example: { orderId: 'abc', total: 100 },
  })
  @IsObject()
  payload!: Record<string, unknown>;
}

export class PublishEventResponseDto {
  @ApiProperty({ description: 'Идентификатор опубликованного сообщения' })
  messageId!: string;

  @ApiProperty({ description: 'Статус приёма', example: 'accepted' })
  status!: string;
}
