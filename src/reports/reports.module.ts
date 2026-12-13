import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsProcessor } from './reports.processor';
import { areBullWorkersEnabled } from '../common/safe-queue';

@Module({
  imports: [BullModule.registerQueue({ name: 'reports' })],
  controllers: [ReportsController],
  providers: [ReportsService, ...(areBullWorkersEnabled() ? [ReportsProcessor] : [])],
})
export class ReportsModule {}
