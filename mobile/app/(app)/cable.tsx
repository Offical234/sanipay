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

interface PackageItem {
  code: string;
  name: string;
  priceKobo: number;
}

interface CableProvider {
  code: string;
  name: string;
  convenienceFeeKobo?: string | number;
  convenienceFeeFormatted?: string;
  packages: PackageItem[];
}

const DEFAULT_PROVIDERS: CableProvider[] = [
  {
    code: 'DSTV',
    name: 'DStv',
    packages: [
      { code: 'DSTV_PADI', name: 'DStv Padi', priceKobo: 295000 },
      { code: 'DSTV_YANGA', name: 'DStv Yanga', priceKobo: 420000 },
      { code: 'DSTV_CONFAM', name: 'DStv Confam', priceKobo: 740000 },
      { code: 'DSTV_COMPACT', name: 'DStv Compact', priceKobo: 1250000 },
      { code: 'DSTV_COMPACT_PLUS', name: 'DStv Compact Plus', priceKobo: 1980000 },
      { code: 'DSTV_PREMIUM', name: 'DStv Premium', priceKobo: 2950000 },
    ],
  },
  {
    code: 'GOTV',
    name: 'GOtv',
    packages: [
      { code: 'GOTV_SMALLIE', name: 'GOtv Smallie', priceKobo: 130000 },
      { code: 'GOTV_JINJA', name: 'GOtv Jinja', priceKobo: 270000 },
      { code: 'GOTV_JOLLI', name: 'GOtv Jolli', priceKobo: 395000 },
      { code: 'GOTV_MAX', name: 'GOtv Max', priceKobo: 570000 },
      { code: 'GOTV_SUPA', name: 'GOtv Supa', priceKobo: 760000 },
    ],
  },
  {
    code: 'STARTIMES',
    name: 'StarTimes',
    packages: [
      { code: 'STARTIMES_NOVA', name: 'StarTimes Nova', priceKobo: 140000 },
      { code: 'STARTIMES_BASIC', name: 'StarTimes Basic', priceKobo: 260000 },
      { code: 'STARTIMES_SMART', name: 'StarTimes Smart', priceKobo: 350000 },
      { code: 'STARTIMES_CLASSIC', name: 'StarTimes Classic', priceKobo: 380000 },
      { code: 'STARTIMES_SUPER', name: 'StarTimes Super', priceKobo: 650000 },
    ],
  },
];

export default function CableScreen() {
  const router = useRouter();
  const { wallet, fetchWallet } = useWalletStore();
  const { fetchTransactions } = useTransactionsStore();

  const [providers, setProviders] = useState<CableProvider[]>(DEFAULT_PROVIDERS);
  const [selectedProvider, setSelectedProvider] = useState<CableProvider>(DEFAULT_PROVIDERS[0]);
  const [selectedPackage, setSelectedPackage] = useState<PackageItem>(DEFAULT_PROVIDERS[0].packages[0]);
  const [smartcardNumber, setSmartcardNumber] = useState('');
  const [months, setMonths] = useState(1);
  const [pin, setPin] = useState('');

  // Verification state
  const [verifying, setVerifying] = useState(false);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const fetchProviders = useCallback(async () => {
    try {
      const res = await api.get<CableProvider[]>(Endpoints.cableProviders);
      if (Array.isArray(res) && res.length > 0) {
        const normalized = res.map((p) => ({
          ...p,
          packages: (p.packages ?? []).map((pkg) => ({
            ...pkg,
            priceKobo: Number(pkg.priceKobo) || 0,
          })),
        }));
        setProviders(normalized);
        setSelectedProvider((prev) => {
          const match = normalized.find((p) => p.code === prev.code) ?? normalized[0];
          if (match.packages.length > 0) {
            setSelectedPackage((prevPkg) =>
              match.packages.find((pkg) => pkg.code === prevPkg?.code) ?? match.packages[0],
            );
          }
          return match;
        });
      }
    } catch {
      // Fallback to defaults
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProviders();
      fetchWallet();
    }, [fetchProviders, fetchWallet]),
  );

  const handleProviderSelect = (prov: CableProvider) => {
    setSelectedProvider(prov);
    if (prov.packages?.length > 0) {
      setSelectedPackage(prov.packages[0]);
    }
    setCustomerName(null);
  };

  const handleVerifySmartcard = async () => {
    if (!smartcardNumber.trim() || smartcardNumber.length < 8) {
      Alert.alert('Invalid Smartcard', 'Please enter a valid smartcard or IUC number (min 8 digits).');
      return;
    }

    setVerifying(true);
    setCustomerName(null);
    try {
      const res = await api.post<{ customerName?: string; name?: string }>(
        Endpoints.verifySmartcard,
        {
          providerCode: selectedProvider.code,
          smartcardNumber: smartcardNumber.trim(),
        }
      );
      const name = res.customerName || res.name || 'Verified Customer';
      setCustomerName(name);
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Unable to verify smartcard number.');
    } finally {
      setVerifying(false);
    }
  };

  const totalKobo = selectedPackage ? selectedPackage.priceKobo * months : 0;
  const feeKobo = Number(selectedProvider.convenienceFeeKobo ?? 0) || 0;
  const grandTotalKobo = totalKobo + feeKobo;
  const totalNaira = grandTotalKobo / 100;

  const handlePay = async () => {
    if (!smartcardNumber.trim() || smartcardNumber.trim().length < 8) {
      Alert.alert('Smartcard Required', 'Please enter and verify a valid smartcard number (min 8 digits).');
      return;
    }
    if (!selectedPackage) {
      Alert.alert('Package Required', 'Please select a subscription package.');
      return;
    }
    if (totalKobo < 100000) {
      Alert.alert('Invalid Amount', 'Minimum cable subscription is ₦1,000.00.');
      return;
    }
    if (wallet && wallet.balanceKobo < grandTotalKobo) {
      Alert.alert('Insufficient Balance', 'Please fund your wallet to complete this subscription.');
      return;
    }
    if (pin.length !== 4) {
      Alert.alert('PIN Required', 'Please enter your 4-digit transaction PIN.');
      return;
    }

    setPaying(true);
    try {
      const idempotencyKey = `idem_cab_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

      await api.post(Endpoints.payCable, {
        providerCode: selectedProvider.code,
        smartcardNumber: smartcardNumber.trim(),
        packageCode: selectedPackage.code,
        packageName: selectedPackage.name,
        amountKobo: totalKobo,
        renewalMonths: months,
        pin,
        idempotencyKey,
      });

      await Promise.all([fetchWallet(), fetchTransactions(true)]);

      Alert.alert(
        'Subscription Activated',
        `Successfully subscribed to ${selectedPackage.name} for ${months} month(s).`,
        [
          { text: 'View History', onPress: () => router.replace('/(app)/history') },
          { text: 'Done', onPress: () => router.replace('/(app)/home') },
        ]
      );
    } catch (err: any) {
      Alert.alert('Payment Failed', err.message || 'Could not process cable subscription.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <ScreenWrapper title="Cable TV Subscription" showBack>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Wallet Balance Banner */}
        <View style={styles.balanceBanner}>
          <Text style={styles.balanceBannerLabel}>Wallet Balance</Text>
          <Text style={styles.balanceBannerValue}>{wallet?.balanceFormatted || '₦0.00'}</Text>
        </View>

        {/* Provider Tabs */}
        <Text style={styles.sectionLabel}>Select Provider</Text>
        <View style={styles.providerRow}>
          {providers.map((p) => {
            const isSelected = selectedProvider.code === p.code;
            return (
              <TouchableOpacity
                key={p.code}
                style={[styles.providerBtn, isSelected && styles.providerBtnActive]}
                onPress={() => handleProviderSelect(p)}
              >
                <Text style={[styles.providerText, isSelected && styles.providerTextActive]}>
                  {p.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Card style={styles.card}>
          {/* Smartcard Input with Verify */}
          <View style={styles.smartcardRow}>
            <View style={{ flex: 1 }}>
              <Input
                label="Smartcard / IUC Number"
                placeholder="Enter 10-digit number"
                value={smartcardNumber}
                onChangeText={(val) => {
                  setSmartcardNumber(val);
                  setCustomerName(null);
                }}
                keyboardType="numeric"
              />
            </View>
            <TouchableOpacity
              style={[styles.verifyBtn, (!smartcardNumber || verifying) && styles.verifyBtnDisabled]}
              onPress={handleVerifySmartcard}
              disabled={!smartcardNumber || verifying}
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

          {/* Package Selection */}
          <Text style={styles.label}>Select Package / Bouquet</Text>
          <View style={styles.packageList}>
            {selectedProvider.packages.map((pkg) => {
              const isSelected = selectedPackage?.code === pkg.code;
              return (
                <TouchableOpacity
                  key={pkg.code}
                  style={[styles.packageItem, isSelected && styles.packageItemActive]}
                  onPress={() => setSelectedPackage(pkg)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.packageName, isSelected && styles.packageNameActive]}>
                      {pkg.name}
                    </Text>
                    <Text style={styles.packagePrice}>
                      ₦{(pkg.priceKobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })} / mo
                    </Text>
                  </View>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={isSelected ? Colors.primary : Colors.textLightSecondary}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Subscription Months */}
          <Text style={[styles.label, { marginTop: 16 }]}>Duration (Months)</Text>
          <View style={styles.monthsRow}>
            {[1, 2, 3, 6, 12].map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.monthChip, months === m && styles.monthChipActive]}
                onPress={() => setMonths(m)}
              >
                <Text style={[styles.monthText, months === m && styles.monthTextActive]}>
                  {m}M
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Total Summary */}
          <View style={styles.totalBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalSubLabel}>Bouquet ({months}M)</Text>
              <Text style={styles.totalSubValue}>
                ₦{(totalKobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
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
                ₦{totalNaira.toLocaleString('en-NG', { minimumFractionDigits: 2 })}
              </Text>
            </View>
          </View>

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
            title={paying ? 'Processing...' : 'Subscribe Now'}
            onPress={handlePay}
            loading={paying}
            disabled={paying || !smartcardNumber || !selectedPackage || pin.length !== 4}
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
  providerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  providerBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: Colors.darkSurface,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  providerBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  providerText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLightSecondary,
  },
  providerTextActive: {
    color: Colors.black,
  },
  card: {
    padding: 20,
    borderRadius: 20,
  },
  smartcardRow: {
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
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textLightSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  packageList: {
    gap: 8,
  },
  packageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  packageItemActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  packageName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLightPrimary,
  },
  packageNameActive: {
    color: Colors.primary,
  },
  packagePrice: {
    fontSize: 12,
    color: Colors.textLightSecondary,
    marginTop: 2,
  },
  monthsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  monthChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  monthChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '25',
  },
  monthText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightSecondary,
  },
  monthTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  totalBox: {
    padding: 16,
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
  pinInput: {
    textAlign: 'center',
    letterSpacing: 14,
    fontSize: 22,
    fontWeight: '700',
  },
  payBtn: {
    marginTop: 16,
  },
});
