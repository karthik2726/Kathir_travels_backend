import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DispatchService } from './dispatch.service';
import { DispatchProcessor } from './dispatch.processor';
import { areBullWorkersEnabled } from '../common/safe-queue';

@Module({
  imports: [BullModule.registerQueue({ name: 'dispatch' })],
  providers: [DispatchService, ...(areBullWorkersEnabled() ? [DispatchProcessor] : [])],
  exports: [DispatchService],
})
export class DispatchModule {}
