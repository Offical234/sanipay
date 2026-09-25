// All API endpoints — matches NestJS backend controllers
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000/api/v1';

export const Endpoints = {
  // Auth
  register: '/auth/register',
  login: '/auth/login',
  verifyOtp: '/auth/verify-otp',
  resendOtp: '/auth/resend-otp',
  refreshToken: '/auth/refresh-token',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',

  // User Profile
  userProfile: '/users/me',
  changePassword: '/users/me/password',
  setTransactionPin: '/users/me/transaction-pin',

  // Wallet
  wallet: '/wallet/balance',
  fundWallet: '/wallet/fund/initialize',
  walletTransfer: '/wallet/transfer',
  walletTransactions: '/wallet/transactions',

  // VTU: Airtime & Data
  purchaseAirtime: '/airtime/purchase',
  dataPlans: '/data/plans',
  purchaseData: '/data/purchase',

  // VTU: Electricity & Cable
  electricityProviders: '/electricity/providers',
  verifyMeter: '/electricity/meter/verify',
  payElectricity: '/electricity/pay',
  cableProviders: '/cable/providers',
  verifySmartcard: '/cable/smartcard/verify',
  payCable: '/cable/pay',

  // Transactions
  transactions: '/transactions',
  transactionSummary: '/transactions/summary',

  // Referrals
  referralSummary: '/referrals/summary',
  referralHistory: '/referrals/history',
  claimReferral: '/referrals/claim',

  // Support & Notifications
  supportTickets: '/support/tickets',
  notifications: '/notifications',
  notificationsUnreadCount: '/notifications/unread-count',
  readAllNotifications: '/notifications/read-all',
};
