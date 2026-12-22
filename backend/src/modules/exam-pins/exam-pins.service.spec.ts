import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ExamPinsService } from './exam-pins.service';
import { PrismaService } from '../../database/prisma.service';
import { AuthService } from '../auth/auth.service';
import { WalletService } from '../wallet/wallet.service';

describe('ExamPinsService', () => {
  let service: ExamPinsService;
  let prisma: any;
  let authService: any;
  let walletService: any;

  const mockWaecPin = {
    id: 'exam-waec-01',
    code: 'WAEC',
    name: 'WAEC Result Checker PIN',
    description: 'Official WAEC scratch card / e-PIN',
    costPriceKobo: 340000n,
    sellingPriceKobo: 360000n,
    stockAvailable: 10,
    isActive: true,
  };

  beforeEach(async () => {
    prisma = {
      examPin: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      transaction: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({
          id: 'tx_exm_1',
          reference: 'SP_EXM_TEST_1',
        }),
      },
      $transaction: jest.fn(async (cb) => cb(prisma)),
    };

    authService = {
      verifyTransactionPin: jest.fn().mockResolvedValue({ valid: true }),
    };

    walletService = {
      debitWallet: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExamPinsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuthService, useValue: authService },
        { provide: WalletService, useValue: walletService },
      ],
    }).compile();

    service = module.get<ExamPinsService>(ExamPinsService);
  });

  describe('getActiveExamPins', () => {
    it('returns active exam PIN packages formatted in Naira', async () => {
      prisma.examPin.findMany.mockResolvedValue([mockWaecPin]);

      const res = await service.getActiveExamPins();
      expect(res.data).toHaveLength(1);
      expect(res.data[0].code).toBe('WAEC');
      expect(res.data[0].sellingPriceKobo).toBe('360000');
      expect(res.data[0].sellingPriceFormatted).toBe('₦3,600.00');
    });
  });

  describe('purchaseExamPin', () => {
    it('debits wallet, decrements stock, and returns generated PINs', async () => {
      prisma.examPin.findFirst.mockResolvedValue(mockWaecPin);

      const res = await service.purchaseExamPin('usr_1', {
        examCodeOrId: 'WAEC',
        quantity: 2,
        pin: '1234',
        idempotencyKey: 'idem_exam_1',
      });

      expect(authService.verifyTransactionPin).toHaveBeenCalledWith('usr_1', '1234');
      expect(walletService.debitWallet).toHaveBeenCalledWith(
        prisma,
        expect.objectContaining({
          userId: 'usr_1',
          amountKobo: 720000n,
          transactionId: 'tx_exm_1',
        }),
      );
      expect(prisma.examPin.update).toHaveBeenCalledWith({
        where: { id: 'exam-waec-01' },
        data: { stockAvailable: { decrement: 2 } },
      });
      expect(res.data.pins).toHaveLength(2);
      expect(res.data.totalDebitedFormatted).toBe('₦7,200.00');
    });

    it('rejects duplicate idempotency key with ConflictException', async () => {
      prisma.transaction.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.purchaseExamPin('usr_1', {
          examCodeOrId: 'WAEC',
          quantity: 1,
          pin: '1234',
          idempotencyKey: 'dup_key',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException when package is missing or inactive', async () => {
      prisma.examPin.findFirst.mockResolvedValue({ ...mockWaecPin, isActive: false });

      await expect(
        service.purchaseExamPin('usr_1', {
          examCodeOrId: 'WAEC',
          quantity: 1,
          pin: '1234',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when stock is insufficient', async () => {
      prisma.examPin.findFirst.mockResolvedValue({ ...mockWaecPin, stockAvailable: 1 });

      await expect(
        service.purchaseExamPin('usr_1', {
          examCodeOrId: 'WAEC',
          quantity: 3,
          pin: '1234',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
