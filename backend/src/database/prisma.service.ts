import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { inMemoryDb } from './in-memory-db';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  public isConnected = false;

  private isInMemoryFallbackAllowed(): boolean {
    if (process.env.NODE_ENV === 'production') {
      return false;
    }
    return process.env.ALLOW_IN_MEMORY_DB !== 'false';
  }

  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? ['error', 'warn']
          : ['error'],
    });

    return new Proxy(this, {
      get(target: any, prop: string | symbol, receiver: any) {
        if (typeof prop === 'string') {
          if (!target.isConnected && target.isInMemoryFallbackAllowed()) {
            if (prop === '$transaction') {
              return async (arg: any) => {
                if (typeof arg === 'function') {
                  return arg(receiver);
                }
                if (Array.isArray(arg)) {
                  return Promise.all(arg);
                }
                return arg;
              };
            }
            if (prop === '$queryRaw' || prop === '$queryRawUnsafe') {
              return async () => [{ '?column?': 1 }];
            }
            if (inMemoryDb.hasModel(prop)) {
              return inMemoryDb.getModel(prop);
            }
          }
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.isConnected = true;
      this.logger.log('Database connected successfully (Prisma PostgreSQL)');
    } catch (err) {
      this.isConnected = false;
      if (!this.isInMemoryFallbackAllowed()) {
        this.logger.error(
          'Database connection failed and in-memory fallback is disabled. Refusing to start.',
        );
        throw err;
      }
      this.logger.warn(
        'Database connection deferred: server is operating with offline/mock mode until PostgreSQL service is started.',
      );
    }
  }

  async onModuleDestroy() {
    if (this.isConnected) {
      await this.$disconnect();
      this.logger.log('Database disconnected successfully');
    }
  }

  /**
   * Helper to execute queries with pessimistic row-level locking
   * Example: Lock a wallet for atomic updates
   */
  async lockWallet(tx: any, userId: string) {
    if (!this.isConnected && this.isInMemoryFallbackAllowed()) {
      const w = await (tx || this).wallet.findUnique({ where: { userId } });
      return w
        ? {
            id: w.id,
            user_id: w.userId,
            balance_kobo: w.balanceKobo,
            is_locked: w.isLocked,
          }
        : null;
    }
    const result = await tx.$queryRawUnsafe(
      `SELECT id, user_id, balance_kobo, is_locked FROM wallets WHERE user_id = $1::uuid FOR UPDATE`,
      userId,
    );
    return Array.isArray(result) && result.length > 0 ? result[0] : null;
  }
}
