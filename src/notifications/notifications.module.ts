import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsService } from './notifications.service';
import { NotificationsProcessor } from './notifications.processor';
import { areBullWorkersEnabled } from '../common/safe-queue';

@Module({
  imports: [BullModule.registerQueue({ name: 'notifications' })],
  providers: [NotificationsService, ...(areBullWorkersEnabled() ? [NotificationsProcessor] : [])],
  exports: [NotificationsService],
})
export class NotificationsModule {}
