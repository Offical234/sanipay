import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useAuthStore } from '../../src/stores/authStore';
import { useWalletStore } from '../../src/stores/walletStore';

interface ReferralSummary {
  referralCode: string;
  referralLink?: string;
  totalReferred: number;
  counts?: {
    pendingQualification: number;
    qualified: number;
    rewarded: number;
  };
  unclaimedRewardsKobo: string;
  unclaimedRewardsFormatted?: string;
  totalEarnedKobo: string;
  totalEarnedFormatted?: string;
}

interface ReferralRecord {
  id: string;
  refereeName: string;
  refereePhone?: string;
  rewardAmountKobo: string;
  rewardAmountFormatted?: string;
  status: string;
  isPaid?: boolean;
  joinedAt: string;
}

export default function ReferralScreen() {
  const user = useAuthStore((s) => s.user);
  const fetchWallet = useWalletStore((s) => s.fetchWallet);

  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [history, setHistory] = useState<ReferralRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);

  const loadReferralData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, histRes] = await Promise.allSettled([
        api.get<ReferralSummary>(Endpoints.referralSummary),
        api.get<ReferralRecord[]>(Endpoints.referralHistory),
      ]);

      if (sumRes.status === 'fulfilled') {
        setSummary(sumRes.value);
      }
      if (histRes.status === 'fulfilled') {
        setHistory(Array.isArray(histRes.value) ? histRes.value : []);
      }
    } catch {
      // Handled
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReferralData();
    }, [loadReferralData]),
  );

  const code = summary?.referralCode || user?.referralCode || 'SANIPAY';

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join SaniPay for fast, reliable data, airtime, and bill payments! Use my referral code: ${code}`,
      });
    } catch {
      // Cancelled
    }
  };

  const unclaimedKobo = Number(summary?.unclaimedRewardsKobo ?? 0);
  const totalEarnedKobo = Number(summary?.totalEarnedKobo ?? 0);
  const activeCount =
    (summary?.counts?.qualified ?? 0) + (summary?.counts?.rewarded ?? 0);

  const handleClaim = async () => {
    if (!summary || unclaimedKobo <= 0) {
      Alert.alert('No Bonus', 'You have no unclaimed referral earnings currently.');
      return;
    }

    setClaiming(true);
    try {
      await api.post(Endpoints.claimReferral, {});
      await fetchWallet();
      await loadReferralData();
      Alert.alert('Success', 'Referral bonus successfully credited to your wallet balance!');
    } catch (err: any) {
      Alert.alert('Claim Error', err.message || 'Unable to claim referral earnings.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <ScreenWrapper title="Refer & Earn" showBack>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadReferralData}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Banner Card */}
        <Card style={styles.bannerCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="gift-outline" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.bannerTitle}>Earn Bonus on Friends' Transactions</Text>
          <Text style={styles.bannerDesc}>
            Share your unique referral code with friends and family. Earn cash bonus every time they transact.
          </Text>

          {/* Referral Code Box */}
          <View style={styles.codeBox}>
            <View>
              <Text style={styles.codeLabel}>YOUR REFERRAL CODE</Text>
              <Text style={styles.codeValue}>{code}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Ionicons name="share-social-outline" size={18} color={Colors.black} />
              <Text style={styles.shareBtnText}>Share</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Total Referrals</Text>
            <Text style={styles.statValue}>{summary?.totalReferred ?? 0}</Text>
          </Card>

          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Active</Text>
            <Text style={styles.statValue}>{activeCount}</Text>
          </Card>

          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Total Earned</Text>
            <Text style={styles.statValue}>
              {summary?.totalEarnedFormatted || `₦${(totalEarnedKobo / 100).toLocaleString()}`}
            </Text>
          </Card>
        </View>

        {/* Claim Rewards Section */}
        <Card style={styles.claimCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.claimLabel}>Unclaimed Bonus</Text>
            <Text style={styles.claimValue}>
              {summary?.unclaimedRewardsFormatted ||
                `₦${(unclaimedKobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`}
            </Text>
          </View>
          <Button
            title={claiming ? 'Claiming...' : 'Claim to Wallet'}
            onPress={handleClaim}
            loading={claiming}
            disabled={claiming || !summary || unclaimedKobo <= 0}
            style={styles.claimBtn}
          />
        </Card>

        {/* Referral List */}
        <Text style={styles.sectionHeader}>Referred Users ({history.length})</Text>
        {history.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No referred users yet. Share your code to start earning!</Text>
          </View>
        ) : (
          history.map((item) => (
            <Card key={item.id} style={styles.historyCard}>
              <View style={styles.userAvatar}>
                <Ionicons name="person" size={16} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{item.refereeName || 'Referred Friend'}</Text>
                <Text style={styles.userDate}>
                  {new Date(item.joinedAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.userReward}>
                +{item.rewardAmountFormatted || `₦${(Number(item.rewardAmountKobo) / 100).toLocaleString()}`}
              </Text>
            </Card>
          ))
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  bannerCard: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textLightPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  bannerDesc: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  codeBox: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.darkBackground,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textLightSecondary,
    letterSpacing: 0.5,
  },
  codeValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: 2,
    marginTop: 2,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.black,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textLightSecondary,
    marginBottom: 4,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLightPrimary,
  },
  claimCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  claimLabel: {
    fontSize: 12,
    color: Colors.textLightSecondary,
    fontWeight: '600',
  },
  claimValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.primary,
    marginTop: 2,
  },
  claimBtn: {
    paddingHorizontal: 16,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textLightPrimary,
    marginBottom: 12,
  },
  emptyBox: {
    padding: 30,
    alignItems: 'center',
    backgroundColor: Colors.darkSurface,
    borderRadius: 14,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    textAlign: 'center',
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLightPrimary,
  },
  userDate: {
    fontSize: 11,
    color: Colors.textLightSecondary,
    marginTop: 2,
  },
  userReward: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.success,
  },
});
