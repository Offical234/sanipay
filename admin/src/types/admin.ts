export interface DashboardOverview {
  users: {
    total: number;
    active: number;
    suspended: number;
    pendingVerification: number;
  };
  transactions: {
    total: number;
    today: number;
    thisMonth: number;
    byStatus: {
      successful: number;
      failed: number;
      refunded: number;
      processing: number;
    };
  };
  revenue: {
    totalKobo: string;
    totalFormatted: string;
    todayKobo: string;
    todayFormatted: string;
    thisMonthKobo: string;
    thisMonthFormatted: string;
  };
  wallets: {
    totalFundsHeldKobo: string;
    totalFundsHeldFormatted: string;
  };
  volumeByType: Array<{
    type: string;
    count: number;
    volumeKobo: string;
    volumeFormatted: string;
  }>;
  recentActivity: Array<{
    id: string;
    reference: string;
    type: string;
    status: string;
    amountFormatted: string;
    user: {
      name: string;
      phone: string;
    };
    createdAt: string;
  }>;
}

export interface AdminUser {
  id: string;
  email: string;
  phone: string;
  role: string;
  status: 'ACTIVE' | 'SUSPENDED';
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  fullName: string | null;
  bvnVerified: boolean;
  walletBalance: {
    kobo: string;
    formatted: string;
    isLocked: boolean;
  } | null;
  transactionCount: number;
  ticketCount: number;
  createdAt: string;
}

export interface AdminTransaction {
  id: string;
  reference: string;
  type: string;
  status: 'SUCCESS' | 'FAILED' | 'PROCESSING' | 'REFUNDED';
  amountFormatted: string;
  amountKobo: string;
  netAmountKobo: string;
  netAmountFormatted: string;
  providerName: string;
  providerReference?: string | null;
  failureReason?: string | null;
  user: {
    name: string;
    email: string;
    phone: string;
  };
  createdAt: string;
}

export interface AdminRefund {
  id: string;
  transactionId: string;
  transactionRef: string;
  transactionType: string;
  amountKobo: string;
  amountFormatted: string;
  status: string;
  reason: string;
  processedBy: string;
  user: {
    name: string;
    email: string;
    phone: string;
  };
  createdAt: string;
}

export interface NetworkPricing {
  id: string;
  code: string;
  name: string;
  airtimeDiscountBps: number;
  airtimeDiscountPercent: string;
  isActive: boolean;
  airtimeEnabled: boolean;
  dataEnabled: boolean;
  dataPlansCount: number;
  airtimeTxnCount: number;
  dataTxnCount: number;
  updatedAt: string;
}

export interface DataPlan {
  id: string;
  planCode: string;
  name: string;
  type: string;
  validity: string;
  costPriceKobo: string;
  costPriceFormatted: string;
  sellingPriceKobo: string;
  sellingPriceFormatted: string;
  marginKobo: string;
  marginFormatted: string;
  isActive: boolean;
  network: {
    id: string;
    code: string;
    name: string;
  };
  updatedAt: string;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description: string | null;
  isSecret: boolean;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  senderId: string;
  senderType: 'USER' | 'ADMIN';
  message: string;
  attachments?: Record<string, unknown> | null;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  subject: string;
  category: 'AIRTIME' | 'DATA' | 'ELECTRICITY' | 'CABLE_TV' | 'WALLET' | 'GENERAL';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  transactionId?: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  user?: {
    email: string;
    phone: string;
    profile?: { fullName: string | null } | null;
  };
  messages?: SupportMessage[];
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorType: 'USER' | 'ADMIN' | 'SYSTEM';
  action: string;
  targetEntity: string;
  targetId: string | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface ExamPinService {
  id: string;
  code: string;
  name: string;
  description?: string;
  costPriceKobo: string;
  costPriceFormatted: string;
  sellingPriceKobo: string;
  sellingPriceFormatted: string;
  marginKobo: string;
  marginFormatted: string;
  stockAvailable: number;
  isActive: boolean;
  updatedAt: string;
}

export interface UtilityProviderPricing {
  id: string;
  code: string;
  name: string;
  type: 'ELECTRICITY' | 'CABLE_TV';
  convenienceFeeKobo: string;
  convenienceFeeFormatted: string;
  isActive: boolean;
  updatedAt?: string;
}

