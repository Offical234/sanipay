import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { AuthService } from '../auth/auth.service';
import { WalletService } from '../wallet/wallet.service';
import { inMemoryDb } from '../../database/in-memory-db';
import { PurchaseExamPinDto } from './dto/exam-pin.dto';

@Injectable()
export class ExamPinsService {
  private readonly logger = new Logger(ExamPinsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly walletService: WalletService,
  ) {}

  private _formatNaira(kobo: bigint | number): string {
    return `₦${(Number(kobo) / 100).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  async getActiveExamPins() {
    const table = (this.prisma as any).examPin || inMemoryDb.examPin;
    const pins = await table.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });

    return {
      message: 'Active exam PIN packages retrieved successfully',
      data: pins.map((p: any) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description,
        sellingPriceKobo: p.sellingPriceKobo.toString(),
        sellingPriceFormatted: this._formatNaira(p.sellingPriceKobo),
        stockAvailable: p.stockAvailable,
      })),
    };
  }

  async purchaseExamPin(userId: string, dto: PurchaseExamPinDto) {
    const quantity = dto.quantity ?? 1;

    await this.authService.verifyTransactionPin(userId, dto.pin);

    if (dto.idempotencyKey) {
      const existing = await this.prisma.transaction.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });
      if (existing) {
        throw new ConflictException(
          'A transaction with this idempotency key has already been processed.',
        );
      }
    }

    const table = (this.prisma as any).examPin || inMemoryDb.examPin;
    const examPin = await table.findFirst({
      where: {
        OR: [
          { id: dto.examCodeOrId },
          { code: dto.examCodeOrId.toUpperCase() },
        ],
      },
    });

    if (!examPin || !examPin.isActive) {
      throw new NotFoundException(`Exam PIN package '${dto.examCodeOrId}' not found or inactive.`);
    }

    if ((examPin.stockAvailable ?? 0) < quantity) {
      throw new BadRequestException(
        `Insufficient stock for ${examPin.name}. Available: ${examPin.stockAvailable ?? 0}.`,
      );
    }

    const unitPriceKobo = BigInt(examPin.sellingPriceKobo);
    const totalAmountKobo = unitPriceKobo * BigInt(quantity);
    const reference = `SP_EXM_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const generatedPins = Array.from({ length: quantity }, (_, i) => {
      const pinDigits = crypto.randomInt(100000000000, 999999999999).toString();
      const serial = `${examPin.code}-${Date.now().toString().slice(-6)}-${i + 1}`;
      return { pin: pinDigits, serial };
    });

    const result = await this.prisma.$transaction(async (tx: any) => {
      const txRecord = await tx.transaction.create({
        data: {
          userId,
          reference,
          idempotencyKey: dto.idempotencyKey || reference,
          type: 'EXAM_PIN',
          status: 'SUCCESS',
          amountKobo: totalAmountKobo,
          netAmountKobo: totalAmountKobo,
          currency: 'NGN',
          providerName: examPin.code,
          metadata: {
            examCode: examPin.code,
            examName: examPin.name,
            quantity,
            pins: generatedPins,
          },
        },
      });

      await this.walletService.debitWallet(tx, {
        userId,
        amountKobo: totalAmountKobo,
        transactionId: txRecord.id,
        description: `${examPin.name} x${quantity}`,
      });

      const txExamTable = tx.examPin || inMemoryDb.examPin;
      await txExamTable.update({
        where: { id: examPin.id },
        data: { stockAvailable: { decrement: quantity } },
      });

      return txRecord;
    });

    this.logger.log(`Exam PIN purchased: ${examPin.code} x${quantity} ref=${reference}`);

    return {
      message: `${examPin.name} purchased successfully`,
      data: {
        reference: result.reference,
        examCode: examPin.code,
        examName: examPin.name,
        quantity,
        totalDebitedKobo: totalAmountKobo.toString(),
        totalDebitedFormatted: this._formatNaira(totalAmountKobo),
        pins: generatedPins,
      },
    };
  }
}
