import { Module } from '@nestjs/common';
import { RentCycleModule } from '../rent-cycle/rent-cycle.module';
import { MeterReadingsController } from './meter-readings.controller';
import { MeterReadingsService } from './meter-readings.service';

@Module({
  imports: [RentCycleModule],
  controllers: [MeterReadingsController],
  providers: [MeterReadingsService],
})
export class MeterReadingsModule {}
