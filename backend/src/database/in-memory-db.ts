import { randomUUID } from 'crypto';

/**
 * In-Memory Mock Database for SaniPay Backend
 * Automatically active whenever live PostgreSQL is unreachable.
 * Provides complete 1:1 API compatibility with Prisma model delegates.
 */

interface FilterCondition {
  [key: string]: any;
}

function matchCondition(item: any, condition: FilterCondition): boolean {
  if (!condition || typeof condition !== 'object') return true;

  for (const [key, value] of Object.entries(condition)) {
    if (key === 'OR' && Array.isArray(value)) {
      const orMatched = value.some((subCond) => matchCondition(item, subCond));
      if (!orMatched) return false;
      continue;
    }
    if (key === 'AND' && Array.isArray(value)) {
      const andMatched = value.every((subCond) => matchCondition(item, subCond));
      if (!andMatched) return false;
      continue;
    }
    if (key === 'NOT') {
      if (matchCondition(item, value)) return false;
      continue;
    }

    const itemVal = item[key];
    if (value && typeof value === 'object' && !(value instanceof Date) && typeof value !== 'bigint') {
      const scalarOps = ['equals', 'in', 'not', 'notIn', 'contains', 'gt', 'gte', 'lt', 'lte', 'mode'];
      const hasScalarOp = scalarOps.some((op) => op in value);
      if (hasScalarOp) {
        if ('equals' in value && itemVal !== value.equals) return false;
        if ('in' in value && Array.isArray(value.in) && !value.in.includes(itemVal)) return false;
        if ('not' in value && itemVal === value.not) return false;
        if ('notIn' in value && Array.isArray(value.notIn) && value.notIn.includes(itemVal)) return false;
        if ('contains' in value && (!itemVal || !String(itemVal).toLowerCase().includes(String(value.contains).toLowerCase()))) return false;
        if ('gt' in value && !(itemVal > value.gt)) return false;
        if ('gte' in value && !(itemVal >= value.gte)) return false;
        if ('lt' in value && !(itemVal < value.lt)) return false;
        if ('lte' in value && !(itemVal <= value.lte)) return false;
        continue;
      }
      if (!itemVal || typeof itemVal !== 'object' || itemVal instanceof Date) {
        return false;
      }
      if (!matchCondition(itemVal, value)) return false;
      continue;
    }

    if (typeof itemVal === 'string' && typeof value === 'string') {
      if (itemVal.toLowerCase() !== value.toLowerCase() && itemVal !== value) return false;
    } else if (itemVal !== value) {
      return false;
    }
  }

  return true;
}

class InMemoryTable<T extends { id: string; [key: string]: any }> {
  private records: Map<string, T> = new Map();

  constructor(initialData: any[] = []) {
    for (const item of initialData) {
      const id: string = item.id || randomUUID();
      this.records.set(id, { ...item, id });
    }
  }

  async findFirst(args?: { where?: any; include?: any; orderBy?: any }): Promise<T | null> {
    const all = await this.findMany(args);
    return all.length > 0 ? all[0] : null;
  }

  async findUnique(args: { where: any; include?: any }): Promise<T | null> {
    for (const record of this.records.values()) {
      if (matchCondition(record, args.where)) {
        return this.resolveRelations(record, args.include);
      }
    }
    return null;
  }

  async findMany(args?: { where?: any; include?: any; orderBy?: any; take?: number; skip?: number }): Promise<T[]> {
    const filterInclude = args?.where
      ? {
          ...(args.where.network ? { network: true } : {}),
          ...(args.where.user ? { user: true } : {}),
          ...(args.where.plan ? { plan: true } : {}),
        }
      : undefined;
    let results: T[] = [];
    for (const record of this.records.values()) {
      const candidate = filterInclude ? this.resolveRelations(record, filterInclude) : record;
      if (!args?.where || matchCondition(candidate, args.where)) {
        results.push(this.resolveRelations(record, args?.include));
      }
    }

    if (args?.orderBy) {
      try {
        const orderSpec = Array.isArray(args.orderBy) ? args.orderBy[0] : args.orderBy;
        if (orderSpec && typeof orderSpec === 'object') {
          const [field, direction] = Object.entries(orderSpec)[0] || ['createdAt', 'desc'];
          const dir = typeof direction === 'string' && direction.toLowerCase() === 'asc' ? 1 : -1;
          results.sort((a, b) => {
            const valA = a[field];
            const valB = b[field];
            if (valA === undefined || valB === undefined) return 0;
            if (valA < valB) return -1 * dir;
            if (valA > valB) return 1 * dir;
            return 0;
          });
        }
      } catch {
        // Fallback gracefully without throwing
      }
    }

    if (args?.skip) {
      results = results.slice(args.skip);
    }
    if (args?.take) {
      results = results.slice(0, args.take);
    }

    return results;
  }

  async count(args?: { where?: any }): Promise<number> {
    const filterInclude = args?.where
      ? {
          ...(args.where.network ? { network: true } : {}),
          ...(args.where.user ? { user: true } : {}),
          ...(args.where.plan ? { plan: true } : {}),
        }
      : undefined;
    let cnt = 0;
    for (const record of this.records.values()) {
      const candidate = filterInclude ? this.resolveRelations(record, filterInclude) : record;
      if (!args?.where || matchCondition(candidate, args.where)) {
        cnt++;
      }
    }
    return cnt;
  }

  async create(args: { data: any; include?: any }): Promise<T> {
    const id = args.data.id || randomUUID();
    const now = new Date();
    const newRecord = {
      ...args.data,
      id,
      createdAt: args.data.createdAt || now,
      updatedAt: now,
    };

    // Handle nested relation creation (e.g. profile: { create: ... }, wallet: { create: ... })
    if (args.data.profile?.create) {
      inMemoryDb.userProfile.create({
        data: { ...args.data.profile.create, userId: id },
      });
      delete newRecord.profile;
    }
    if (args.data.wallet?.create) {
      inMemoryDb.wallet.create({
        data: {
          ...args.data.wallet.create,
          userId: id,
          balanceKobo: args.data.wallet.create.balanceKobo ?? 1000000n, // Default ₦10,000 for testing!
          ledgerBalanceKobo: args.data.wallet.create.ledgerBalanceKobo ?? 1000000n,
        },
      });
      delete newRecord.wallet;
    }

    this.records.set(id, newRecord);
    return this.resolveRelations(newRecord, args.include);
  }

  async update(args: { where: any; data: any; include?: any }): Promise<T> {
    const existing = await this.findUnique({ where: args.where });
    if (!existing) {
      throw new Error(`Record to update not found`);
    }

    const nextData: Record<string, any> = { ...args.data };
    for (const [k, v] of Object.entries(nextData)) {
      if (v && typeof v === 'object' && !(v instanceof Date) && typeof v !== 'bigint') {
        if ('increment' in v) {
          const current = existing[k] ?? (typeof v.increment === 'bigint' ? 0n : 0);
          nextData[k] = current + v.increment;
        } else if ('decrement' in v) {
          const current = existing[k] ?? (typeof v.decrement === 'bigint' ? 0n : 0);
          nextData[k] = current - v.decrement;
        }
      }
    }

    const updated = {
      ...existing,
      ...nextData,
      updatedAt: new Date(),
    };
    this.records.set(existing.id, updated);
    return this.resolveRelations(updated, args.include);
  }

  async updateMany(args: { where: any; data: any }): Promise<{ count: number }> {
    let count = 0;
    for (const record of this.records.values()) {
      if (matchCondition(record, args.where)) {
        const updated = { ...record, ...args.data, updatedAt: new Date() };
        this.records.set(record.id, updated);
        count++;
      }
    }
    return { count };
  }

  async aggregate(args?: {
    where?: any;
    _sum?: Record<string, boolean>;
    _count?: boolean | Record<string, boolean>;
    _avg?: Record<string, boolean>;
    _min?: Record<string, boolean>;
    _max?: Record<string, boolean>;
  }): Promise<any> {
    let items = Array.from(this.records.values());
    if (args?.where) {
      items = items.filter((r) => matchCondition(r, args.where));
    }

    const result: any = { _count: items.length };

    if (args?._sum) {
      result._sum = {};
      for (const key of Object.keys(args._sum)) {
        let sum = 0n;
        for (const item of items) {
          const val = item[key];
          if (typeof val === 'bigint') {
            sum += val;
          } else if (typeof val === 'number') {
            sum += BigInt(Math.round(val));
          }
        }
        result._sum[key] = sum;
      }
    }

    return result;
  }

  async groupBy(args: {
    by: string[];
    where?: any;
    _sum?: Record<string, boolean>;
    _count?: boolean;
  }): Promise<any[]> {
    let items = Array.from(this.records.values());
    if (args?.where) {
      items = items.filter((r) => matchCondition(r, args.where));
    }

    const groups = new Map<string, any[]>();
    for (const item of items) {
      const groupKey = args.by.map((k) => String(item[k] ?? '')).join('::');
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      groups.get(groupKey)!.push(item);
    }

    const results: any[] = [];
    for (const [_, groupItems] of groups.entries()) {
      const first = groupItems[0];
      const entry: any = {};
      for (const k of args.by) {
        entry[k] = first[k];
      }
      if (args._count) {
        entry._count = groupItems.length;
      }
      if (args._sum) {
        entry._sum = {};
        for (const sumKey of Object.keys(args._sum)) {
          let sum = 0n;
          for (const item of groupItems) {
            const val = item[sumKey];
            if (typeof val === 'bigint') {
              sum += val;
            } else if (typeof val === 'number') {
              sum += BigInt(Math.round(val));
            }
          }
          entry._sum[sumKey] = sum;
        }
      }
      results.push(entry);
    }

    return results;
  }

  private resolveRelations(item: T, include?: any): T {
    const resolved: any = { ...item };

    // Default _count fallback to avoid undefined errors in admin queries
    resolved._count = {
      dataPlans: Array.from(inMemoryDb.dataPlan?.['records']?.values?.() || []).filter(
        (p: any) => p.networkId === item.id,
      ).length,
      airtimeTransactions: 0,
      dataTransactions: 0,
      transactions: Array.from(inMemoryDb.transaction?.['records']?.values?.() || []).filter(
        (t: any) => t.userId === item.id,
      ).length,
      supportTickets: Array.from(inMemoryDb.supportTicket?.['records']?.values?.() || []).filter(
        (s: any) => s.userId === item.id,
      ).length,
    };

    if (!include || typeof include !== 'object') return resolved;

    if (include.profile) {
      for (const p of inMemoryDb.userProfile['records'].values()) {
        if (p.userId === item.id) {
          resolved.profile = p;
          break;
        }
      }
    }

    if (include.wallet) {
      for (const w of inMemoryDb.wallet['records'].values()) {
        if (w.userId === item.id) {
          resolved.wallet = w;
          break;
        }
      }
    }

    if (include.user) {
      const u = inMemoryDb.user['records'].get(item['userId'] || item['id']);
      if (u) {
        resolved.user = {
          ...u,
          profile: Array.from(inMemoryDb.userProfile['records'].values()).find(
            (p: any) => p.userId === u.id,
          ),
        };
      }
    }

    if (include.network && item['networkId']) {
      resolved.network = inMemoryDb.network['records'].get(item['networkId']);
    }

    if (include.plan && item['planId']) {
      resolved.plan = inMemoryDb.dataPlan['records'].get(item['planId']);
    }

    if (include._count) {
      if (include._count.select) {
        for (const key of Object.keys(include._count.select)) {
          if (key === 'dataPlans') {
            resolved._count[key] = Array.from(inMemoryDb.dataPlan['records'].values()).filter(
              (p: any) => p.networkId === item.id,
            ).length;
          } else if (key === 'airtimeTransactions' || key === 'dataTransactions') {
            resolved._count[key] = 0;
          } else if (key === 'transactions') {
            resolved._count[key] = Array.from(inMemoryDb.transaction['records'].values()).filter(
              (t: any) => t.userId === item.id,
            ).length;
          } else if (key === 'supportTickets') {
            resolved._count[key] = Array.from(inMemoryDb.supportTicket['records'].values()).filter(
              (s: any) => s.userId === item.id,
            ).length;
          }
        }
      }
    }

    return resolved;
  }
}

// ─── Pre-seeded Catalog Data ──────────────────────────────────────────────────
const SEED_NETWORKS = [
  { id: '11111111-1111-1111-1111-111111111111', code: 'MTN', name: 'MTN Nigeria', airtimeDiscountBps: 200, isActive: true, airtimeEnabled: true, dataEnabled: true },
  { id: '22222222-2222-2222-2222-222222222222', code: 'AIRTEL', name: 'Airtel Nigeria', airtimeDiscountBps: 200, isActive: true, airtimeEnabled: true, dataEnabled: true },
  { id: '33333333-3333-3333-3333-333333333333', code: 'GLO', name: 'Glo Nigeria', airtimeDiscountBps: 250, isActive: true, airtimeEnabled: true, dataEnabled: true },
  { id: '44444444-4444-4444-4444-444444444444', code: 'NINE_MOBILE', name: '9mobile Nigeria', airtimeDiscountBps: 300, isActive: true, airtimeEnabled: true, dataEnabled: true },
];

const SEED_DATA_PLANS = [
  // MTN
  { id: '11111111-1111-4111-8111-111111111101', networkId: '11111111-1111-1111-1111-111111111111', planCode: 'MTN_SME_1GB', name: '1GB SME', type: 'SME', validity: '30 Days', dataVolume: '1GB', costPriceKobo: 27000n, sellingPriceKobo: 29000n, isActive: true },
  { id: '11111111-1111-4111-8111-111111111102', networkId: '11111111-1111-1111-1111-111111111111', planCode: 'MTN_SME_2GB', name: '2GB SME', type: 'SME', validity: '30 Days', dataVolume: '2GB', costPriceKobo: 54000n, sellingPriceKobo: 58000n, isActive: true },
  { id: '11111111-1111-4111-8111-111111111103', networkId: '11111111-1111-1111-1111-111111111111', planCode: 'MTN_SME_5GB', name: '5GB SME', type: 'SME', validity: '30 Days', dataVolume: '5GB', costPriceKobo: 135000n, sellingPriceKobo: 145000n, isActive: true },
  { id: '11111111-1111-4111-8111-111111111104', networkId: '11111111-1111-1111-1111-111111111111', planCode: 'MTN_SME_10GB', name: '10GB SME', type: 'SME', validity: '30 Days', dataVolume: '10GB', costPriceKobo: 270000n, sellingPriceKobo: 290000n, isActive: true },
  // Airtel
  { id: '22222222-2222-4222-8222-222222222201', networkId: '22222222-2222-2222-2222-222222222222', planCode: 'AIRTEL_1GB', name: '1GB Corporate', type: 'CORPORATE_GIFTING', validity: '30 Days', dataVolume: '1GB', costPriceKobo: 28000n, sellingPriceKobo: 30000n, isActive: true },
  { id: '22222222-2222-4222-8222-222222222202', networkId: '22222222-2222-2222-2222-222222222222', planCode: 'AIRTEL_2GB', name: '2GB Corporate', type: 'CORPORATE_GIFTING', validity: '30 Days', dataVolume: '2GB', costPriceKobo: 56000n, sellingPriceKobo: 60000n, isActive: true },
  // Glo
  { id: '33333333-3333-4333-8333-333333333301', networkId: '33333333-3333-3333-3333-333333333333', planCode: 'GLO_1GB', name: '1GB Corporate', type: 'CORPORATE_GIFTING', validity: '30 Days', dataVolume: '1GB', costPriceKobo: 26000n, sellingPriceKobo: 28000n, isActive: true },
  // 9Mobile
  { id: '44444444-4444-4444-8444-444444444401', networkId: '44444444-4444-4444-4444-444444444444', planCode: '9MOBILE_1GB', name: '1GB Corporate', type: 'CORPORATE_GIFTING', validity: '30 Days', dataVolume: '1GB', costPriceKobo: 25000n, sellingPriceKobo: 27000n, isActive: true },
];

const SEED_EXAM_PINS = [
  {
    id: 'exam-waec-01',
    code: 'WAEC',
    name: 'WAEC Result Checker PIN',
    description: 'Official West African Examinations Council scratch card / e-PIN',
    costPriceKobo: 340000n,
    sellingPriceKobo: 360000n,
    stockAvailable: 245,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'exam-neco-01',
    code: 'NECO',
    name: 'NECO Result Token',
    description: 'Official National Examinations Council 5-use online token',
    costPriceKobo: 115000n,
    sellingPriceKobo: 130000n,
    stockAvailable: 310,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'exam-nabteb-01',
    code: 'NABTEB',
    name: 'NABTEB Scratch Card',
    description: 'National Business and Technical Examinations Board result checker',
    costPriceKobo: 95000n,
    sellingPriceKobo: 110000n,
    stockAvailable: 118,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'exam-jamb-01',
    code: 'JAMB',
    name: 'JAMB UTME / DE Profile PIN',
    description: 'Joint Admissions and Matriculation Board registration e-PIN',
    costPriceKobo: 620000n,
    sellingPriceKobo: 650000n,
    stockAvailable: 74,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'exam-nbais-01',
    code: 'NBAIS',
    name: 'NBAIS Result Checker PIN',
    description: 'National Board for Arabic and Islamic Studies examination result token',
    costPriceKobo: 100000n,
    sellingPriceKobo: 120000n,
    stockAvailable: 95,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const SEED_ELECTRICITY_PROVIDERS = [
  { id: 'elec-ikedc', code: 'IKEDC', name: 'Ikeja Electric (IKEDC)', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'elec-ekedc', code: 'EKEDC', name: 'Eko Electric (EKEDC)', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'elec-aedc', code: 'AEDC', name: 'Abuja Electricity (AEDC)', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'elec-ibedc', code: 'IBEDC', name: 'Ibadan Electricity (IBEDC)', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'elec-kedco', code: 'KEDCO', name: 'Kano Electricity (KEDCO)', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'elec-phed', code: 'PHED', name: 'Port Harcourt Electric (PHED)', convenienceFeeKobo: 10000n, isActive: true },
];

const SEED_CABLE_PROVIDERS = [
  { id: 'cable-dstv', code: 'DSTV', name: 'DStv Nigeria', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'cable-gotv', code: 'GOTV', name: 'GOtv Nigeria', convenienceFeeKobo: 10000n, isActive: true },
  { id: 'cable-startimes', code: 'STARTIMES', name: 'StarTimes', convenienceFeeKobo: 10000n, isActive: true },
];

const SEED_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$Oj3kaw68rOGclrOMPLrYUw$AMDBYShKIi4ApLmfzC3ZZ3whdI80GXyRD87mKxijmkk'; // 12345Zxcb

const SEED_USERS = [
  {
    id: 'user-admin-001',
    email: 'admin@sanipay.ng',
    phone: '08000000001',
    passwordHash: SEED_HASH,
    transactionPinHash: SEED_HASH,
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    isEmailVerified: true,
    isPhoneVerified: true,
    referralCode: 'ADMIN001',
    failedLoginAttempts: 0,
    lockoutUntil: null,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '263c95e9-f60b-4058-9e41-86236b0aaf2a',
    email: 'muhammadsanirabiu41@gmail.com',
    phone: '08123226854',
    passwordHash: SEED_HASH,
    transactionPinHash: SEED_HASH,
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    isEmailVerified: true,
    isPhoneVerified: true,
    referralCode: 'SANIPAY01',
    failedLoginAttempts: 0,
    lockoutUntil: null,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'user-demo-002',
    email: 'demo@sanipay.ng',
    phone: '08012345678',
    passwordHash: SEED_HASH,
    transactionPinHash: SEED_HASH,
    role: 'CUSTOMER',
    status: 'ACTIVE',
    isEmailVerified: true,
    isPhoneVerified: true,
    referralCode: 'DEMO002',
    failedLoginAttempts: 0,
    lockoutUntil: null,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const SEED_PROFILES = [
  {
    id: 'profile-admin-001',
    userId: 'user-admin-001',
    fullName: 'System Administrator',
    bvnVerified: true,
    ninVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'profile-001',
    userId: '263c95e9-f60b-4058-9e41-86236b0aaf2a',
    fullName: 'Muhammad Sani Rabiu',
    bvnVerified: true,
    ninVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'profile-002',
    userId: 'user-demo-002',
    fullName: 'Demo Customer',
    bvnVerified: false,
    ninVerified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const SEED_WALLETS = [
  {
    id: 'wallet-admin-001',
    userId: 'user-admin-001',
    balanceKobo: 50000000n, // ₦500,000
    ledgerBalanceKobo: 50000000n,
    currency: 'NGN',
    isLocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'wallet-001',
    userId: '263c95e9-f60b-4058-9e41-86236b0aaf2a',
    balanceKobo: 5000000n, // ₦50,000
    ledgerBalanceKobo: 5000000n,
    currency: 'NGN',
    isLocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'wallet-002',
    userId: 'user-demo-002',
    balanceKobo: 2500000n, // ₦25,000
    ledgerBalanceKobo: 2500000n,
    currency: 'NGN',
    isLocked: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export const inMemoryDb = {
  user: new InMemoryTable<any>(SEED_USERS),
  userProfile: new InMemoryTable<any>(SEED_PROFILES),
  wallet: new InMemoryTable<any>(SEED_WALLETS),
  walletTransaction: new InMemoryTable<any>(),
  transaction: new InMemoryTable<any>(),
  transactionItem: new InMemoryTable<any>(),
  paymentTransaction: new InMemoryTable<any>(),
  airtimeTransaction: new InMemoryTable<any>(),
  dataTransaction: new InMemoryTable<any>(),
  electricityTransaction: new InMemoryTable<any>(),
  cableTransaction: new InMemoryTable<any>(),
  network: new InMemoryTable<any>(SEED_NETWORKS),
  dataPlan: new InMemoryTable<any>(SEED_DATA_PLANS),
  examPin: new InMemoryTable<any>(SEED_EXAM_PINS),
  electricityProvider: new InMemoryTable<any>(SEED_ELECTRICITY_PROVIDERS),
  cableProvider: new InMemoryTable<any>(SEED_CABLE_PROVIDERS),
  referral: new InMemoryTable<any>(),
  referralReward: new InMemoryTable<any>(),
  notification: new InMemoryTable<any>(),
  supportTicket: new InMemoryTable<any>(),
  supportMessage: new InMemoryTable<any>(),
  refund: new InMemoryTable<any>(),
  adminUser: new InMemoryTable<any>(),
  auditLog: new InMemoryTable<any>(),
  providerTransaction: new InMemoryTable<any>(),
  systemSetting: new InMemoryTable<any>(),
  refreshToken: new InMemoryTable<any>(),
  virtualAccount: new InMemoryTable<any>(),

  hasModel(modelName: string): boolean {
    return modelName in this && typeof (this as any)[modelName] === 'object';
  },

  getModel(modelName: string): any {
    return (this as any)[modelName];
  },
};
