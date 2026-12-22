import { Platform } from 'react-native';

// All API endpoints — matches NestJS backend controllers
const getDefaultApiBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return `http://${window.location.hostname}:3000/api/v1`;
    }
    return 'http://localhost:3000/api/v1';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api/v1';
  }
  return 'http://localhost:3000/api/v1';
};

export const API_BASE_URL = getDefaultApiBaseUrl();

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
  virtualAccount: '/wallet/virtual-account',
  verifyPayment: '/payments/verify',
  walletTransfer: '/wallet/transfer',
  walletTransactions: '/wallet/transactions',

  // VTU: Airtime & Data
  airtimeNetworks: '/airtime/networks',
  purchaseAirtime: '/airtime/purchase',
  dataNetworks: '/data/networks',
  dataPlans: '/data/plans',
  purchaseData: '/data/purchase',

  // VTU: Electricity & Cable
  electricityProviders: '/electricity/providers',
  verifyMeter: '/electricity/meter/verify',
  payElectricity: '/electricity/pay',
  cableProviders: '/cable/providers',
  verifySmartcard: '/cable/smartcard/verify',
  payCable: '/cable/pay',

  // VTU: Exam Pins
  examPins: '/exam-pins',
  purchaseExamPin: '/exam-pins/purchase',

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
  registerPushToken: '/notifications/push-token',
};
