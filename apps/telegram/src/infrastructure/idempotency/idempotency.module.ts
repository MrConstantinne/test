import { Module } from '@nestjs/common';
import { HybridProcessedMessageStore } from './hybrid-processed-message.store';
import { PROCESSED_MESSAGE_STORE } from '../../domain/ports/processed-message-store.port';

@Module({
  providers: [
    HybridProcessedMessageStore,
    {
      provide: PROCESSED_MESSAGE_STORE,
      useExisting: HybridProcessedMessageStore,
    },
  ],
  exports: [PROCESSED_MESSAGE_STORE],
})
export class IdempotencyModule {}
