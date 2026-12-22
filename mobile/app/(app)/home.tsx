import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Animated,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { useWalletStore } from '../../src/stores/walletStore';
import { useTransactionsStore } from '../../src/stores/transactionsStore';
import { useNotificationsStore } from '../../src/stores/notificationsStore';
import { Colors } from '../../src/theme/colors';
import { Badge } from '../../src/components/ui/Card';

interface ServiceItem {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route: string;
}

const SERVICES: ServiceItem[] = [
  { title: 'Airtime', icon: 'phone-portrait-outline', color: Colors.primary, route: '/(app)/airtime' },
  { title: 'Data Bundle', icon: 'wifi-outline', color: Colors.secondary, route: '/(app)/data' },
  { title: 'Electricity', icon: 'flash-outline', color: Colors.warning, route: '/(app)/electricity' },
  { title: 'Cable TV', icon: 'tv-outline', color: Colors.accent, route: '/(app)/cable' },
  { title: 'Exam PINs', icon: 'school-outline', color: Colors.success, route: '/(app)/exam-pins' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuthStore();
  const { wallet, fetchWallet } = useWalletStore();
  const { transactions, fetchTransactions } = useTransactionsStore();
  const { unreadCount, fetchUnreadCount } = useNotificationsStore();
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const loadData = useCallback(async () => {
    await Promise.all([
      fetchWallet(),
      fetchTransactions(true),
      fetchUnreadCount(),
      refreshProfile(),
    ]);
  }, [fetchWallet, fetchTransactions, fetchUnreadCount, refreshProfile]);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [fadeAnim]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const displayName =
    user?.fullName?.split(' ')[0] ?? user?.email.split('@')[0] ?? 'Customer';

  const statusColor = (status: string) => {
    if (status === 'SUCCESS') return 'green';
    if (status === 'FAILED') return 'red';
    if (status === 'PENDING' || status === 'PROCESSING') return 'yellow';
    return 'gray';
  };

  return (
    <Animated.View style={[{ flex: 1, backgroundColor: Colors.darkBackground }, { opacity: fadeAnim }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ─────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.greeting}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.helloText}>Hello,</Text>
              <Text style={styles.nameText}>{displayName} 👋</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(app)/notifications')}
            style={styles.bellBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={24} color={Colors.textLightPrimary} />
            {unreadCount > 0 && <View style={styles.bellDot} />}
          </TouchableOpacity>
        </View>

        {/* ── Wallet Card ─────────────────────────────────────────── */}
        <View style={styles.walletCard}>
          <View style={styles.walletCardInner}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>Wallet Balance</Text>
              <TouchableOpacity onPress={() => setBalanceVisible(!balanceVisible)}>
                <Ionicons
                  name={balanceVisible ? 'eye-outline' : 'eye-off-outline'}
                  size={18}
                  color={Colors.primaryLight}
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.balanceAmount}>
              {balanceVisible ? (wallet?.balanceFormatted ?? '₦0.00') : '••••••••'}
            </Text>
            <View style={styles.walletActions}>
              <TouchableOpacity
                style={styles.fundBtn}
                onPress={() => router.push('/(app)/wallet')}
                activeOpacity={0.85}
              >
                <Ionicons name="add-circle-outline" size={16} color={Colors.black} />
                <Text style={styles.fundBtnText}>Fund Wallet</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.transferBtn}
                onPress={() => router.push('/(app)/transfer')}
                activeOpacity={0.85}
              >
                <Ionicons name="send-outline" size={16} color={Colors.white} />
                <Text style={styles.transferBtnText}>Transfer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── Quick Services ──────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Quick Services</Text>
        <View style={styles.servicesGrid}>
          {SERVICES.map((s) => (
            <TouchableOpacity
              key={s.title}
              style={styles.serviceItem}
              onPress={() => router.push(s.route as never)}
              activeOpacity={0.75}
            >
              <View style={[styles.serviceIcon, { backgroundColor: `${s.color}1F`, borderColor: `${s.color}4D` }]}>
                <Ionicons name={s.icon} size={26} color={s.color} />
              </View>
              <Text style={styles.serviceLabel}>{s.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Referral Banner ────────────────────────────────────── */}
        <TouchableOpacity
          style={styles.referralBanner}
          onPress={() => router.push('/(app)/referral')}
          activeOpacity={0.85}
        >
          <View style={styles.referralIcon}>
            <Ionicons name="gift-outline" size={20} color={Colors.primary} />
          </View>
          <View style={styles.referralText}>
            <Text style={styles.referralTitle}>Invite Friends, Earn ₦200</Text>
            <Text style={styles.referralSub}>Get instant cash reward on their first recharge.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
        </TouchableOpacity>

        {/* ── Recent Transactions ─────────────────────────────────── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity onPress={() => router.push('/(app)/history')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {transactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={40} color={Colors.darkBorder} />
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubText}>Fund wallet or recharge airtime to get started</Text>
          </View>
        ) : (
          transactions.slice(0, 4).map((tx) => (
            <View key={tx.id} style={styles.txItem}>
              <View style={styles.txLeft}>
                <View style={styles.txIcon}>
                  <Ionicons name="swap-horizontal-outline" size={18} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.txType}>
                    {tx.type.replace(/_/g, ' ')}
                  </Text>
                  <Text style={styles.txRef} numberOfLines={1}>{tx.reference}</Text>
                </View>
              </View>
              <View style={styles.txRight}>
                <Text
                  style={[
                    styles.txAmount,
                    { color: tx.status === 'SUCCESS' ? Colors.primary : Colors.error },
                  ]}
                >
                  {tx.amountFormatted}
                </Text>
                <Badge label={tx.status} color={statusColor(tx.status) as 'green' | 'red' | 'yellow' | 'gray'} />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 56, paddingBottom: 100 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 24,
  },
  greeting: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: `${Colors.primary}20`, alignItems: 'center', justifyContent: 'center',
  },
  helloText: { fontSize: 12, color: Colors.textLightSecondary },
  nameText: { fontSize: 16, fontWeight: '700', color: Colors.textLightPrimary },
  bellBtn: { position: 'relative', padding: 4 },
  bellDot: {
    position: 'absolute', top: 4, right: 4,
    width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary,
  },

  walletCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 16,
  },
  walletCardInner: {
    padding: 22,
    backgroundColor: '#064E3B',
    borderWidth: 1,
    borderColor: `${Colors.primary}55`,
    borderRadius: 20,
  },
  balanceHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  balanceLabel: { fontSize: 13, color: Colors.primaryLight, fontWeight: '600' },
  balanceAmount: {
    fontSize: 32, fontWeight: '900', color: Colors.white, letterSpacing: -0.5, marginBottom: 20,
  },
  walletActions: { flexDirection: 'row', gap: 12 },
  fundBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: Colors.primary, borderRadius: 10, paddingVertical: 12,
  },
  fundBtnText: { color: Colors.black, fontWeight: '700', fontSize: 13 },
  transferBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10,
    paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
  },
  transferBtnText: { color: Colors.white, fontWeight: '700', fontSize: 13 },

  sectionTitle: {
    fontSize: 18, fontWeight: '700', color: Colors.textLightPrimary, marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  seeAll: { color: Colors.primary, fontSize: 13, fontWeight: '700' },

  servicesGrid: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28,
  },
  serviceItem: { alignItems: 'center', gap: 8 },
  serviceIcon: {
    width: 62, height: 62, borderRadius: 16,
    borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  serviceLabel: { fontSize: 12, fontWeight: '600', color: Colors.textLightPrimary },

  referralBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.darkSurface,
    borderRadius: 14, padding: 16, marginBottom: 28,
    borderWidth: 1, borderColor: `${Colors.primary}30`,
  },
  referralIcon: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: `${Colors.primary}20`,
    alignItems: 'center', justifyContent: 'center',
  },
  referralText: { flex: 1 },
  referralTitle: { fontSize: 14, fontWeight: '700', color: Colors.textLightPrimary },
  referralSub: { fontSize: 12, color: Colors.textLightSecondary, marginTop: 2 },

  emptyState: {
    alignItems: 'center', paddingVertical: 40, gap: 8,
  },
  emptyText: { fontSize: 15, fontWeight: '600', color: Colors.textLightSecondary },
  emptySubText: { fontSize: 12, color: Colors.textLightSecondary, textAlign: 'center' },

  txItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.darkSurface, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.darkBorder,
    padding: 14, marginBottom: 10,
  },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  txIcon: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: `${Colors.primary}15`, alignItems: 'center', justifyContent: 'center',
  },
  txType: { fontSize: 14, fontWeight: '600', color: Colors.textLightPrimary },
  txRef: { fontSize: 11, color: Colors.textLightSecondary, fontFamily: 'monospace', maxWidth: 120 },
  txRight: { alignItems: 'flex-end', gap: 4 },
  txAmount: { fontSize: 14, fontWeight: '800' },
});
