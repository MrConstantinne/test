import { Module } from '@nestjs/common';
import { PROCESSED_MESSAGE_STORE } from '../../domain/ports/processed-message-store.port';
import { HybridProcessedMessageStore } from './hybrid-processed-message.store';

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
