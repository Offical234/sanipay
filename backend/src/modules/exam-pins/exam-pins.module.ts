import { Module } from '@nestjs/common';
import { ExamPinsController } from './exam-pins.controller';
import { ExamPinsService } from './exam-pins.service';
import { AuthModule } from '../auth/auth.module';
import { WalletModule } from '../wallet/wallet.module';

@Module({
  imports: [AuthModule, WalletModule],
  controllers: [ExamPinsController],
  providers: [ExamPinsService],
  exports: [ExamPinsService],
})
export class ExamPinsModule {}
