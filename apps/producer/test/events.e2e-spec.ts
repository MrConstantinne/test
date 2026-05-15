import { ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PublishDomainEventUseCase } from '../src/application/publish-domain-event.use-case';
import { validateProducerEnv } from '../src/config/env.validation';
import { MESSAGE_PUBLISHER, MessagePublisher } from '../src/domain/ports/message-publisher.port';
import { EventsController } from '../src/presentation/events/events.controller';

describe('Producer HTTP (e2e)', () => {
  let publishMock: jest.MockedFunction<MessagePublisher['publish']>;

  beforeEach(() => {
    process.env.RABBITMQ_URL = 'amqp://guest:guest@localhost:5672';
    process.env.PUBLISH_MAX_RETRIES = '3';
    process.env.PUBLISH_RETRY_BASE_DELAY_MS = '100';
    publishMock = jest.fn().mockResolvedValue(undefined);
  });

  it('POST /events возвращает 202 и вызывает MessagePublisher', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          validate: validateProducerEnv,
        }),
      ],
      controllers: [EventsController],
      providers: [
        PublishDomainEventUseCase,
        {
          provide: MESSAGE_PUBLISHER,
          useValue: { publish: publishMock } satisfies MessagePublisher,
        },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const res = await request(app.getHttpServer())
      .post('/events')
      .send({ eventType: 'Integration.Test', payload: { n: 1 } })
      .expect(202);

    expect(res.body.messageId).toBeDefined();
    expect(res.body.status).toBe('accepted');
    expect(publishMock).toHaveBeenCalledTimes(1);

    await app.close();
  });

  it('POST /events с невалидным messageId возвращает 400', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          validate: validateProducerEnv,
        }),
      ],
      controllers: [EventsController],
      providers: [
        PublishDomainEventUseCase,
        {
          provide: MESSAGE_PUBLISHER,
          useValue: { publish: publishMock } satisfies MessagePublisher,
        },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    await request(app.getHttpServer())
      .post('/events')
      .send({ messageId: 'not-a-uuid', eventType: 'Integration.Test', payload: { n: 1 } })
      .expect(400);

    expect(publishMock).not.toHaveBeenCalled();
    await app.close();
  });
});
