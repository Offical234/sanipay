import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useWalletStore } from '../../src/stores/walletStore';
import { useTransactionsStore } from '../../src/stores/transactionsStore';

interface Provider {
  id?: string;
  code: string;
  name: string;
  convenienceFeeKobo?: string | number;
  convenienceFeeFormatted?: string;
}

const DEFAULT_DISCOS: Provider[] = [
  { code: 'IKEDC', name: 'Ikeja Electric (IKEDC)' },
  { code: 'EKEDC', name: 'Eko Electric (EKEDC)' },
  { code: 'AEDC', name: 'Abuja Electric (AEDC)' },
  { code: 'IBEDC', name: 'Ibadan Electric (IBEDC)' },
  { code: 'PHED', name: 'Port Harcourt (PHED)' },
  { code: 'KEDCO', name: 'Kano Electric (KEDCO)' },
];

export default function ElectricityScreen() {
  const router = useRouter();
  const { wallet, fetchWallet } = useWalletStore();
  const { fetchTransactions } = useTransactionsStore();

  const [providers, setProviders] = useState<Provider[]>(DEFAULT_DISCOS);
  const [selectedProvider, setSelectedProvider] = useState<Provider>(DEFAULT_DISCOS[0]);
  const [meterType, setMeterType] = useState<'PREPAID' | 'POSTPAID'>('PREPAID');
  const [meterNumber, setMeterNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');

  // Meter verification state
  const [verifying, setVerifying] = useState(false);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const fetchProviders = useCallback(async () => {
    try {
      const res = await api.get<Provider[]>(Endpoints.electricityProviders);
      if (Array.isArray(res) && res.length > 0) {
        setProviders(res);
        setSelectedProvider((prev) => res.find((p) => p.code === prev.code) ?? res[0]);
      }
    } catch {
      // Fallback to default DisCos
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProviders();
      fetchWallet();
    }, [fetchProviders, fetchWallet]),
  );

  const handleVerifyMeter = async () => {
    if (!meterNumber.trim() || meterNumber.length < 6) {
      Alert.alert('Invalid Meter', 'Please enter a valid meter number.');
      return;
    }

    setVerifying(true);
    setCustomerName(null);
    try {
      const res = await api.post<{ customerName?: string; name?: string; address?: string }>(
        Endpoints.verifyMeter,
        {
          providerCode: selectedProvider.code,
          meterNumber: meterNumber.trim(),
          meterType,
        }
      );
      const name = res.customerName || res.name || 'Verified Customer';
      setCustomerName(name);
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Unable to verify meter number.');
    } finally {
      setVerifying(false);
    }
  };

  const feeKobo = Number(selectedProvider.convenienceFeeKobo ?? 0) || 0;
  const parsedAmount = parseInt(amount, 10) || 0;
  const totalPayableKobo = parsedAmount * 100 + feeKobo;

  const handlePay = async () => {
    if (!meterNumber.trim() || meterNumber.trim().length < 6 || meterNumber.trim().length > 20) {
      Alert.alert('Invalid Meter', 'Please enter a valid meter number (6 to 20 characters).');
      return;
    }
    const numAmount = parseInt(amount, 10);
    if (!numAmount || numAmount < 500) {
      Alert.alert('Invalid Amount', 'Minimum electricity payment is ₦500.');
      return;
    }
    if (wallet && wallet.balanceKobo < totalPayableKobo) {
      Alert.alert('Insufficient Balance', 'Please fund your wallet to complete this payment.');
      return;
    }
    const cleanPhone = phone.trim();
    if (!/^(0)(7|8|9)(0|1)\d{8}$/.test(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid 11-digit Nigerian mobile number (e.g. 08012345678).');
      return;
    }
    if (pin.length !== 4) {
      Alert.alert('PIN Required', 'Please enter your 4-digit transaction PIN.');
      return;
    }

    setPaying(true);
    try {
      const idempotencyKey = `idem_ele_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

      const res = await api.post<{
        token?: string;
        units?: string;
        message?: string;
        reference: string;
      }>(Endpoints.payElectricity, {
        providerCode: selectedProvider.code,
        meterNumber: meterNumber.trim(),
        meterType,
        amountKobo: numAmount * 100,
        customerPhone: cleanPhone,
        pin,
        idempotencyKey,
      });

      await Promise.all([fetchWallet(), fetchTransactions(true)]);

      const tokenMessage = res.token ? `\n\nToken: ${res.token}` : '';
      Alert.alert(
        'Payment Successful',
        `Electricity purchase of ₦${numAmount.toLocaleString()} completed.${tokenMessage}`,
        [
          { text: 'View History', onPress: () => router.replace('/(app)/history') },
          { text: 'Done', onPress: () => router.replace('/(app)/home') },
        ]
      );
    } catch (err: any) {
      Alert.alert('Payment Failed', err.message || 'Electricity transaction could not be processed.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <ScreenWrapper title="Electricity Bill" showBack>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Wallet Balance Banner */}
        <View style={styles.balanceBanner}>
          <Text style={styles.balanceBannerLabel}>Wallet Balance</Text>
          <Text style={styles.balanceBannerValue}>{wallet?.balanceFormatted || '₦0.00'}</Text>
        </View>

        {/* DisCo Selector */}
        <Text style={styles.sectionLabel}>Select Distribution Company (DisCo)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.discoScroll}>
          {providers.map((disco) => {
            const isSelected = selectedProvider.code === disco.code;
            return (
              <TouchableOpacity
                key={disco.code}
                style={[styles.discoChip, isSelected && styles.discoChipActive]}
                onPress={() => {
                  setSelectedProvider(disco);
                  setCustomerName(null);
                }}
              >
                <Text style={[styles.discoText, isSelected && styles.discoTextActive]}>
                  {disco.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Meter Type Toggle */}
        <View style={styles.typeToggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, meterType === 'PREPAID' && styles.toggleBtnActive]}
            onPress={() => {
              setMeterType('PREPAID');
              setCustomerName(null);
            }}
          >
            <Text style={[styles.toggleText, meterType === 'PREPAID' && styles.toggleTextActive]}>
              Prepaid
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleBtn, meterType === 'POSTPAID' && styles.toggleBtnActive]}
            onPress={() => {
              setMeterType('POSTPAID');
              setCustomerName(null);
            }}
          >
            <Text style={[styles.toggleText, meterType === 'POSTPAID' && styles.toggleTextActive]}>
              Postpaid
            </Text>
          </TouchableOpacity>
        </View>

        {/* Form Details Card */}
        <Card style={styles.card}>
          <View style={styles.meterRow}>
            <View style={{ flex: 1 }}>
              <Input
                label="Meter Number"
                placeholder="Enter meter number"
                value={meterNumber}
                onChangeText={(val) => {
                  setMeterNumber(val);
                  setCustomerName(null);
                }}
                keyboardType="numeric"
              />
            </View>
            <TouchableOpacity
              style={[styles.verifyBtn, (!meterNumber || verifying) && styles.verifyBtnDisabled]}
              onPress={handleVerifyMeter}
              disabled={!meterNumber || verifying}
            >
              {verifying ? (
                <ActivityIndicator size="small" color={Colors.black} />
              ) : (
                <Text style={styles.verifyBtnText}>Verify</Text>
              )}
            </TouchableOpacity>
          </View>

          {customerName && (
            <View style={styles.customerBox}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
              <Text style={styles.customerText}>Customer: {customerName}</Text>
            </View>
          )}

          <Input
            label="Amount (₦ - Min ₦500)"
            placeholder="e.g. 5000"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />

          <Input
            label="Phone Number (for SMS token)"
            placeholder="08012345678"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          {(parsedAmount > 0 || feeKobo > 0) && (
            <View style={styles.totalBox}>
              <View style={styles.totalRow}>
                <Text style={styles.totalSubLabel}>Electricity Amount</Text>
                <Text style={styles.totalSubValue}>
                  ₦{parsedAmount.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                </Text>
              </View>
              {feeKobo > 0 && (
                <View style={styles.totalRow}>
                  <Text style={styles.totalSubLabel}>Convenience Fee</Text>
                  <Text style={styles.totalSubValue}>
                    {selectedProvider.convenienceFeeFormatted ||
                      `₦${(feeKobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`}
                  </Text>
                </View>
              )}
              <View style={[styles.totalRow, styles.totalDivider]}>
                <Text style={styles.totalLabel}>Total Payable</Text>
                <Text style={styles.totalValue}>
                  ₦{(totalPayableKobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                </Text>
              </View>
            </View>
          )}

          <Input
            label="4-Digit Transaction PIN"
            placeholder="••••"
            value={pin}
            onChangeText={(text) => setPin(text.replace(/[^0-9]/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            style={styles.pinInput}
          />

          <Button
            title={paying ? 'Processing Payment...' : 'Pay Electricity Bill'}
            onPress={handlePay}
            loading={paying}
            disabled={paying || !meterNumber || !amount || !phone || pin.length !== 4}
            style={styles.payBtn}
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
  balanceBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.darkSurface,
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  balanceBannerLabel: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    fontWeight: '500',
  },
  balanceBannerValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textLightSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  discoScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  discoChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.darkSurface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  discoChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  discoText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLightSecondary,
  },
  discoTextActive: {
    color: Colors.black,
  },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.darkSurface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightSecondary,
  },
  toggleTextActive: {
    color: Colors.black,
    fontWeight: '700',
  },
  card: {
    padding: 20,
    borderRadius: 20,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  verifyBtn: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  verifyBtnDisabled: {
    opacity: 0.5,
  },
  verifyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.black,
  },
  customerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.success + '1A',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  customerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.success,
  },
  pinInput: {
    textAlign: 'center',
    letterSpacing: 14,
    fontSize: 22,
    fontWeight: '700',
  },
  payBtn: {
    marginTop: 16,
  },
  totalBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    marginBottom: 16,
    gap: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.darkBorder,
    paddingTop: 8,
    marginTop: 2,
  },
  totalSubLabel: {
    fontSize: 13,
    color: Colors.textLightSecondary,
  },
  totalSubValue: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightPrimary,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textLightSecondary,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
});
