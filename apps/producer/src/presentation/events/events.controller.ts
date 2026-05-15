import { Body, Controller, HttpCode, HttpStatus, Logger, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { DomainEventEnvelope } from '@app/shared-contracts';
import { PublishDomainEventUseCase } from '../../application/publish-domain-event.use-case';
import { PublishEventDto, PublishEventResponseDto } from './dto/publish-event.dto';

@ApiTags('События')
@Controller()
export class EventsController {
  private readonly logger = new Logger(EventsController.name);

  constructor(private readonly publishDomainEvent: PublishDomainEventUseCase) {}

  @Post('events')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Опубликовать доменное событие в RabbitMQ' })
  @ApiResponse({ status: 202, description: 'Событие принято к отправке', type: PublishEventResponseDto })
  @ApiResponse({ status: 400, description: 'Ошибка валидации тела запроса' })
  @ApiResponse({ status: 500, description: 'Не удалось опубликовать после повторных попыток' })
  async publishEvent(@Body() dto: PublishEventDto): Promise<PublishEventResponseDto> {
    const messageId = dto.messageId ?? randomUUID();
    const envelope: DomainEventEnvelope = {
      messageId,
      eventType: dto.eventType,
      payload: dto.payload,
      occurredAt: new Date().toISOString(),
    };
    this.logger.log(`Запрос публикации события messageId=${messageId} тип=${dto.eventType}`);
    await this.publishDomainEvent.execute(envelope);
    return { messageId, status: 'accepted' };
  }
}
