import { Module } from '@nestjs/common';
import { RentCycleModule } from '../rent-cycle/rent-cycle.module';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';

@Module({
  imports: [RentCycleModule],
  controllers: [BillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
