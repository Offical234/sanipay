import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { useWalletStore } from '../../src/stores/walletStore';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';

const QUICK_AMOUNTS = [1000, 2000, 5000, 10000, 20000];

export default function WalletScreen() {
  const router = useRouter();
  const { wallet, isLoading, fetchWallet } = useWalletStore();

  const [amount, setAmount] = useState('');
  const [gateway, setGateway] = useState<'PAYSTACK' | 'FLUTTERWAVE'>('PAYSTACK');
  const [funding, setFunding] = useState(false);
  const [showBalance, setShowBalance] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchWallet();
    }, [fetchWallet]),
  );

  const handleFund = async () => {
    const numericAmount = parseInt(amount, 10);
    if (!numericAmount || numericAmount < 100) {
      Alert.alert('Invalid Amount', 'Minimum funding amount is ₦100.');
      return;
    }

    setFunding(true);
    try {
      const amountKobo = numericAmount * 100;
      const idempotencyKey = `idem_fund_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

      const res = await api.post<{
        authorizationUrl?: string;
        checkoutUrl?: string;
        paymentUrl?: string;
        reference: string;
      }>(Endpoints.fundWallet, {
        amountKobo,
        gateway,
        idempotencyKey,
      });

      const url = res.authorizationUrl || res.checkoutUrl || res.paymentUrl;
      if (url) {
        await WebBrowser.openBrowserAsync(url);
        // Refresh wallet balance after browser is closed
        await fetchWallet();
        Alert.alert('Payment Completed', 'Please check your updated wallet balance.');
      } else {
        Alert.alert('Notice', 'Funding request initiated. Reference: ' + res.reference);
        await fetchWallet();
      }
    } catch (err: any) {
      Alert.alert('Funding Failed', err.message || 'Unable to initiate wallet funding.');
    } finally {
      setFunding(false);
    }
  };

  return (
    <ScreenWrapper title="Wallet & Funds" showBack>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchWallet}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Wallet Balance Card */}
        <Card style={styles.balanceCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>Available Balance</Text>
            <TouchableOpacity onPress={() => setShowBalance(!showBalance)}>
              <Ionicons
                name={showBalance ? 'eye-outline' : 'eye-off-outline'}
                size={22}
                color={Colors.textLightSecondary}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.balanceValue}>
            {showBalance ? wallet?.balanceFormatted || '₦0.00' : '••••••••'}
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => router.push('/(app)/transfer')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="paper-plane" size={18} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Transfer</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => router.push('/(app)/history')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="receipt-outline" size={18} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>History</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Top Up Section */}
        <Text style={styles.sectionTitle}>Fund Wallet</Text>

        <Card style={styles.fundCard}>
          <Text style={styles.label}>Choose Quick Amount</Text>
          <View style={styles.quickGrid}>
            {QUICK_AMOUNTS.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[
                  styles.quickChip,
                  amount === amt.toString() && styles.quickChipActive,
                ]}
                onPress={() => setAmount(amt.toString())}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    amount === amt.toString() && styles.quickChipTextActive,
                  ]}
                >
                  ₦{amt.toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Or Enter Custom Amount (₦)"
            placeholder="e.g. 5000"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />

          <Text style={[styles.label, { marginTop: 12 }]}>Select Payment Gateway</Text>
          <View style={styles.gatewayRow}>
            <TouchableOpacity
              style={[
                styles.gatewayBtn,
                gateway === 'PAYSTACK' && styles.gatewayBtnActive,
              ]}
              onPress={() => setGateway('PAYSTACK')}
            >
              <Ionicons
                name="card-outline"
                size={20}
                color={gateway === 'PAYSTACK' ? Colors.primary : Colors.textLightSecondary}
              />
              <Text
                style={[
                  styles.gatewayText,
                  gateway === 'PAYSTACK' && styles.gatewayTextActive,
                ]}
              >
                Paystack
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.gatewayBtn,
                gateway === 'FLUTTERWAVE' && styles.gatewayBtnActive,
              ]}
              onPress={() => setGateway('FLUTTERWAVE')}
            >
              <Ionicons
                name="globe-outline"
                size={20}
                color={gateway === 'FLUTTERWAVE' ? Colors.primary : Colors.textLightSecondary}
              />
              <Text
                style={[
                  styles.gatewayText,
                  gateway === 'FLUTTERWAVE' && styles.gatewayTextActive,
                ]}
              >
                Flutterwave
              </Text>
            </TouchableOpacity>
          </View>

          <Button
            title={funding ? 'Redirecting to payment...' : 'Proceed to Checkout'}
            onPress={handleFund}
            loading={funding}
            disabled={!amount || funding}
            style={styles.fundBtn}
          />
        </Card>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  balanceCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardLabel: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    fontWeight: '500',
  },
  balanceValue: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.textLightPrimary,
    marginBottom: 20,
    letterSpacing: -0.5,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.darkBorder,
    paddingTop: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.darkBackground,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  actionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightPrimary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textLightPrimary,
    marginBottom: 12,
  },
  fundCard: {
    padding: 20,
    borderRadius: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textLightSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  quickChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '20',
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightSecondary,
  },
  quickChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  gatewayRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  gatewayBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    backgroundColor: Colors.darkBackground,
    gap: 8,
  },
  gatewayBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  gatewayText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightSecondary,
  },
  gatewayTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  fundBtn: {
    marginTop: 4,
  },
});
