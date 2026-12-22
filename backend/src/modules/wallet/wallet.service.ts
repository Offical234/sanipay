import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AuthService } from '../auth/auth.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaystackAdapter } from '../../providers/payment/paystack.adapter';
import { FlutterwaveAdapter } from '../../providers/payment/flutterwave.adapter';
import { MockPaymentAdapter } from '../../providers/payment/mock-payment.adapter';
import { KudaAdapter } from '../../providers/payment/kuda.adapter';
import { IPaymentGateway } from '../../providers/payment/payment.interface';
import {
  FundWalletDto,
  PaymentGatewayOption,
  TransferFundsDto,
  WalletHistoryQueryDto,
  VirtualAccountBankOption,
} from './dto/wallet.dto';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly notificationsService: NotificationsService,
    private readonly paystackAdapter: PaystackAdapter,
    private readonly flutterwaveAdapter: FlutterwaveAdapter,
    private readonly mockPaymentAdapter: MockPaymentAdapter,
    private readonly kudaAdapter: KudaAdapter,
  ) {}

  // ──────────────────────────── GET WALLET BALANCE ─────────────────────────

  async getWallet(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            role: true,
            profile: { select: { fullName: true } },
          },
        },
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found for this account.');
    }

    const balanceKobo = wallet.balanceKobo;
    const balanceNaira = (Number(balanceKobo) / 100).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return {
      walletId: wallet.id,
      currency: wallet.currency,
      balanceKobo: balanceKobo.toString(),
      balanceFormatted: `₦${balanceNaira}`,
      ledgerBalanceKobo: wallet.ledgerBalanceKobo.toString(),
      isLocked: wallet.isLocked,
      lockReason: wallet.lockReason,
      owner: {
        fullName: wallet.user.profile?.fullName ?? '',
        phone: wallet.user.phone,
        email: wallet.user.email,
      },
    };
  }

  // ──────────────────────────── CREDIT WALLET ──────────────────────────────

  async creditWallet(
    tx: any,
    params: {
      userId: string;
      amountKobo: bigint;
      transactionId: string;
      description: string;
    },
  ) {
    const { userId, amountKobo, transactionId, description } = params;

    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException(`Wallet not found for user ${userId}`);
    }

    const balanceBeforeKobo = wallet.balanceKobo;
    const balanceAfterKobo = balanceBeforeKobo + amountKobo;

    // Atomic wallet balance update
    await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        balanceKobo: balanceAfterKobo,
        ledgerBalanceKobo: balanceAfterKobo,
        version: { increment: 1 },
      },
    });

    // Create immutable audit ledger record
    const ledgerEntry = await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        transactionId,
        type: 'CREDIT',
        amountKobo,
        balanceBeforeKobo,
        balanceAfterKobo,
        description,
      },
    });

    return { balanceBeforeKobo, balanceAfterKobo, ledgerEntry };
  }

  // ──────────────────────────── DEBIT WALLET ───────────────────────────────

  async debitWallet(
    tx: any,
    params: {
      userId: string;
      amountKobo: bigint;
      transactionId: string;
      description: string;
    },
  ) {
    const { userId, amountKobo, transactionId, description } = params;

    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException(`Wallet not found for user ${userId}`);
    }

    if (wallet.isLocked) {
      throw new ForbiddenException(
        `Wallet is locked: ${wallet.lockReason || 'Please contact customer support.'}`,
      );
    }

    if (wallet.balanceKobo < amountKobo) {
      const currentNaira = (Number(wallet.balanceKobo) / 100).toFixed(2);
      const requiredNaira = (Number(amountKobo) / 100).toFixed(2);
      throw new BadRequestException(
        `Insufficient wallet balance. Available: ₦${currentNaira}, Required: ₦${requiredNaira}. Please fund your wallet.`,
      );
    }

    const balanceBeforeKobo = wallet.balanceKobo;
    const balanceAfterKobo = balanceBeforeKobo - amountKobo;

    // Atomic wallet balance update
    await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        balanceKobo: balanceAfterKobo,
        ledgerBalanceKobo: balanceAfterKobo,
        version: { increment: 1 },
      },
    });

    // Create immutable audit ledger record
    const ledgerEntry = await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        transactionId,
        type: 'DEBIT',
        amountKobo,
        balanceBeforeKobo,
        balanceAfterKobo,
        description,
      },
    });

    return { balanceBeforeKobo, balanceAfterKobo, ledgerEntry };
  }

  // ────────────────────────── INITIALIZE FUNDING ───────────────────────────

  async initializeFunding(userId: string, dto: FundWalletDto) {
    const { amountKobo, gateway, idempotencyKey } = dto;

    // Idempotency check: prevent duplicate initialization
    if (idempotencyKey) {
      const existing = await this.prisma.transaction.findUnique({
        where: { idempotencyKey },
      });
      if (existing) {
        return {
          message: 'Existing funding transaction retrieved',
          reference: existing.reference,
          amountKobo: existing.amountKobo.toString(),
          status: existing.status,
          gateway: existing.providerName,
        };
      }
    }

    const reference = `SP_FUND_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const amountBigInt = BigInt(amountKobo);

    const transaction = await this.prisma.transaction.create({
      data: {
        userId,
        reference,
        idempotencyKey: idempotencyKey || reference,
        type: 'WALLET_FUNDING',
        status: 'PENDING',
        amountKobo: amountBigInt,
        netAmountKobo: amountBigInt,
        currency: 'NGN',
        providerName: gateway,
        metadata: {
          gateway,
          channel: 'CHECKOUT',
        },
      },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        profile: { select: { fullName: true } },
      },
    });

    const adapterMap: Record<PaymentGatewayOption, IPaymentGateway> = {
      [PaymentGatewayOption.PAYSTACK]: this.paystackAdapter,
      [PaymentGatewayOption.FLUTTERWAVE]: this.flutterwaveAdapter,
      [PaymentGatewayOption.MOCK]: this.mockPaymentAdapter,
    };
    const adapter = adapterMap[gateway];
    if (!adapter) {
      throw new BadRequestException(`Unsupported payment gateway: ${gateway}`);
    }

    const initResult = await adapter.initializePayment({
      reference: transaction.reference,
      amountKobo: amountBigInt,
      email: user?.email || `${userId}@sanipay.ng`,
      customerName: user?.profile?.fullName || undefined,
      metadata: {
        userId,
        transactionId: transaction.id,
        gateway,
      },
    });

    return {
      message: 'Funding checkout initialized successfully',
      reference: transaction.reference,
      amountKobo: transaction.amountKobo.toString(),
      authorizationUrl: initResult.checkoutUrl,
      accessCode: initResult.accessCode,
      gateway,
      currency: 'NGN',
    };
  }

  // ──────────────────────── DEDICATED VIRTUAL ACCOUNT ──────────────────────

  async getOrCreateVirtualAccount(
    userId: string,
    preferredBank: VirtualAccountBankOption = VirtualAccountBankOption.WEMA_BANK,
  ) {
    const existing = await this.prisma.virtualAccount.findFirst({
      where: { userId, bankSlug: preferredBank, isActive: true },
    });

    if (existing) {
      return {
        message: 'Dedicated virtual account retrieved successfully',
        data: {
          id: existing.id,
          accountNumber: existing.accountNumber,
          accountName: existing.accountName,
          bankName: existing.bankName,
          bankSlug: existing.bankSlug,
          provider: existing.provider,
        },
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: { select: { fullName: true } } },
    });
    if (!user) {
      throw new NotFoundException('User account not found.');
    }

    const fullName = (user.profile?.fullName || 'SaniPay User').trim();
    const parts = fullName.split(/\s+/);
    const firstName = parts[0] || 'SaniPay';
    const lastName = parts.slice(1).join(' ') || 'Customer';

    const generated =
      preferredBank === VirtualAccountBankOption.KUDA_BANK
        ? await this.kudaAdapter.createVirtualAccount({
            userId,
            email: user.email,
            firstName,
            lastName,
            phone: user.phone,
          })
        : await this.paystackAdapter.createDedicatedVirtualAccount({
            userId,
            email: user.email,
            firstName,
            lastName,
            phone: user.phone,
            preferredBank,
          });

    const created = await this.prisma.virtualAccount.create({
      data: {
        userId,
        accountNumber: generated.accountNumber,
        accountName: generated.accountName,
        bankName: generated.bankName,
        bankSlug: generated.bankSlug,
        provider: preferredBank === VirtualAccountBankOption.KUDA_BANK ? 'KUDA' : 'PAYSTACK',
        providerReference: generated.providerReference,
        isActive: true,
      },
    });

    return {
      message: 'Dedicated virtual account provisioned successfully',
      data: {
        id: created.id,
        accountNumber: created.accountNumber,
        accountName: created.accountName,
        bankName: created.bankName,
        bankSlug: created.bankSlug,
        provider: created.provider,
      },
    };
  }

  // ──────────────────────────── TRANSFER FUNDS (P2P) ───────────────────────

  async transferFunds(senderId: string, dto: TransferFundsDto) {
    const { recipientIdentifier, amountKobo, pin, narration, idempotencyKey } = dto;

    // 1. Check idempotency
    const existing = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      throw new ConflictException(
        'A transfer with this idempotency key has already been executed.',
      );
    }

    // 2. Validate transaction PIN
    await this.authService.verifyTransactionPin(senderId, pin);

    // 3. Find recipient
    const recipient = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: recipientIdentifier.toLowerCase() },
          { phone: recipientIdentifier },
        ],
      },
      include: { profile: true },
    });

    if (!recipient) {
      throw new NotFoundException(
        'Recipient account not found. Please verify the recipient phone number or email.',
      );
    }

    if (recipient.id === senderId) {
      throw new BadRequestException('You cannot transfer funds to your own wallet.');
    }

    // 4. Find sender details
    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
      include: { profile: true },
    });

    if (!sender) {
      throw new NotFoundException('Sender account not found.');
    }

    const amountBigInt = BigInt(amountKobo);
    const reference = `SP_TRF_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // 5. Execute double-entry ledger transfer atomically
    const result = await this.prisma.$transaction(async (tx) => {
      // Create master transaction record
      const masterTx = await tx.transaction.create({
        data: {
          userId: senderId,
          reference,
          idempotencyKey,
          type: 'WALLET_TRANSFER',
          status: 'SUCCESS',
          amountKobo: amountBigInt,
          netAmountKobo: amountBigInt,
          currency: 'NGN',
          metadata: {
            senderId,
            recipientId: recipient.id,
            recipientName: recipient.profile?.fullName ?? recipient.phone,
            narration: narration || 'P2P Transfer',
          },
        },
      });

      // Debit sender wallet
      const debitResult = await this.debitWallet(tx, {
        userId: senderId,
        amountKobo: amountBigInt,
        transactionId: masterTx.id,
        description: `Transfer to ${recipient.profile?.fullName ?? recipient.phone}: ${narration || 'P2P Transfer'}`,
      });

      // Credit recipient wallet
      const creditResult = await this.creditWallet(tx, {
        userId: recipient.id,
        amountKobo: amountBigInt,
        transactionId: masterTx.id,
        description: `Transfer from ${sender.profile?.fullName ?? sender.phone}: ${narration || 'P2P Transfer'}`,
      });

      return {
        masterTx,
        debitResult,
        creditResult,
      };
    });

    const amountNaira = (Number(amountBigInt) / 100).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    this.logger.log(
      `P2P Transfer executed: ${sender.phone} -> ${recipient.phone} [₦${amountNaira}, Ref: ${reference}]`,
    );

    // Notify sender and recipient
    await Promise.all([
      this.notificationsService.dispatchNotification({
        userId: senderId,
        title: 'Transfer Sent',
        message: `₦${amountNaira} sent to ${recipient.profile?.fullName ?? recipient.phone}. Ref: ${reference}`,
        type: 'WALLET',
        metadata: { reference, amountKobo: amountBigInt.toString() },
      }),
      this.notificationsService.dispatchNotification({
        userId: recipient.id,
        title: 'Transfer Received',
        message: `₦${amountNaira} received from ${sender.profile?.fullName ?? sender.phone}. Ref: ${reference}`,
        type: 'WALLET',
        metadata: { reference, amountKobo: amountBigInt.toString() },
      }),
    ]);

    return {
      message: `₦${amountNaira} transferred successfully to ${recipient.profile?.fullName ?? recipient.phone}.`,
      reference,
      amountKobo: amountBigInt.toString(),
      amountFormatted: `₦${amountNaira}`,
      recipient: {
        id: recipient.id,
        fullName: recipient.profile?.fullName ?? '',
        phone: recipient.phone,
      },
      balanceAfterKobo: result.debitResult.balanceAfterKobo.toString(),
    };
  }

  // ──────────────────────────── WALLET HISTORY ─────────────────────────────

  async getTransactions(userId: string, query: WalletHistoryQueryDto) {
    const { page = 1, limit = 20, type } = query;
    const skip = (page - 1) * limit;

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found.');
    }

    const where: any = { walletId: wallet.id };
    if (type) {
      where.type = type;
    }

    const [total, records] = await Promise.all([
      this.prisma.walletTransaction.count({ where }),
      this.prisma.walletTransaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          transaction: {
            select: {
              reference: true,
              type: true,
              status: true,
            },
          },
        },
      }),
    ]);

    const formattedRecords = records.map((rec) => ({
      id: rec.id,
      reference: rec.transaction.reference,
      transactionType: rec.transaction.type,
      type: rec.type,
      amountKobo: rec.amountKobo.toString(),
      amountFormatted: `${rec.type === 'CREDIT' ? '+' : '-'}₦${(Number(rec.amountKobo) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      balanceBeforeKobo: rec.balanceBeforeKobo.toString(),
      balanceAfterKobo: rec.balanceAfterKobo.toString(),
      description: rec.description,
      createdAt: rec.createdAt,
    }));

    return {
      message: 'Wallet transaction history retrieved successfully',
      data: formattedRecords,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
