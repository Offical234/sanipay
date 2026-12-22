import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useWalletStore } from '../../src/stores/walletStore';
import { useTransactionsStore } from '../../src/stores/transactionsStore';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Colors } from '../../src/theme/colors';

interface ExamPinPackage {
  id: string;
  code: string;
  name: string;
  description?: string;
  sellingPriceKobo: string;
  sellingPriceFormatted?: string;
  stockAvailable: number;
}

interface GeneratedPin {
  pin: string;
  serial: string;
}

export default function ExamPinsScreen() {
  const router = useRouter();
  const { wallet, fetchWallet } = useWalletStore();
  const { fetchTransactions } = useTransactionsStore();

  const [packages, setPackages] = useState<ExamPinPackage[]>([]);
  const [selected, setSelected] = useState<ExamPinPackage | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [pin, setPin] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [resultPins, setResultPins] = useState<GeneratedPin[] | null>(null);

  const fetchPackages = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await api.get<ExamPinPackage[]>(Endpoints.examPins);
      const list = Array.isArray(data) ? data : [];
      setPackages(list);
      setSelected((prev) =>
        prev ? list.find((p) => p.id === prev.id) ?? list[0] ?? null : list[0] ?? null,
      );
    } catch {
      setPackages([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPackages();
      fetchWallet();
    }, [fetchPackages, fetchWallet]),
  );

  const unitKobo = selected ? Number(selected.sellingPriceKobo) || 0 : 0;
  const totalKobo = unitKobo * quantity;
  const totalFormatted = `₦${(totalKobo / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
  })}`;

  const handlePurchase = async () => {
    if (!selected) {
      Alert.alert('Validation', 'Please select an exam PIN package.');
      return;
    }
    if (selected.stockAvailable < quantity) {
      Alert.alert('Out of Stock', `Only ${selected.stockAvailable} PIN(s) available.`);
      return;
    }
    if (wallet && wallet.balanceKobo < totalKobo) {
      Alert.alert('Insufficient Balance', 'Please fund your wallet to complete this purchase.');
      return;
    }
    if (!/^\d{4}$/.test(pin.trim())) {
      Alert.alert('PIN Required', 'Please enter your 4-digit transaction PIN.');
      return;
    }

    setPurchasing(true);
    try {
      const idempotencyKey = `idem_exam_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const res = await api.post<{
        examName: string;
        reference: string;
        pins: GeneratedPin[];
      }>(Endpoints.purchaseExamPin, {
        examCodeOrId: selected.id,
        quantity,
        pin: pin.trim(),
        idempotencyKey,
      });

      setPin('');
      setResultPins(res.pins || []);
      await Promise.all([fetchWallet(), fetchTransactions(true), fetchPackages()]);
    } catch (e: unknown) {
      Alert.alert('Purchase Failed', (e as Error).message || 'Could not purchase exam PIN.');
    } finally {
      setPurchasing(false);
    }
  };

  const handleSharePins = async () => {
    if (!resultPins || !selected) return;
    const text = [
      `SaniPay ${selected.name}`,
      ...resultPins.map((p, i) => `${i + 1}. PIN: ${p.pin} | Serial: ${p.serial}`),
    ].join('\n');
    try {
      await Share.share({ message: text });
    } catch {
      // Cancelled
    }
  };

  return (
    <ScreenWrapper title="Exam PINs" showBack>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.balanceBanner}>
          <Text style={styles.balanceLabel}>Wallet Balance</Text>
          <Text style={styles.balanceValue}>{wallet?.balanceFormatted || '₦0.00'}</Text>
        </View>

        {resultPins && (
          <Card style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              <Text style={styles.resultTitle}>Your Exam PIN(s)</Text>
            </View>
            {resultPins.map((p, idx) => (
              <View key={p.serial || idx} style={styles.pinBox}>
                <Text style={styles.pinValue} selectable>{p.pin}</Text>
                <Text style={styles.pinSerial} selectable>Serial: {p.serial}</Text>
              </View>
            ))}
            <View style={styles.resultActions}>
              <Button title="Share PINs" variant="outline" onPress={handleSharePins} style={{ flex: 1 }} />
              <Button title="Done" onPress={() => router.back()} style={{ flex: 1 }} />
            </View>
          </Card>
        )}

        <Text style={styles.sectionLabel}>Select Exam Package</Text>
        {loadingList ? (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
        ) : packages.length === 0 ? (
          <Text style={styles.emptyText}>No exam PIN packages are currently available.</Text>
        ) : (
          <View style={styles.list}>
            {packages.map((pkg) => {
              const active = selected?.id === pkg.id;
              return (
                <TouchableOpacity
                  key={pkg.id}
                  style={[styles.pkgCard, active && styles.pkgCardActive]}
                  onPress={() => {
                    setSelected(pkg);
                    setResultPins(null);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pkgName, active && { color: Colors.primary }]}>
                      {pkg.name}
                    </Text>
                    <Text style={styles.pkgMeta}>
                      {pkg.code} · {pkg.stockAvailable} in stock
                    </Text>
                  </View>
                  <Text style={[styles.pkgPrice, active && { color: Colors.primary }]}>
                    {pkg.sellingPriceFormatted ||
                      `₦${(Number(pkg.sellingPriceKobo) / 100).toLocaleString()}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Card style={styles.formCard}>
          <Text style={styles.sectionLabel}>Quantity</Text>
          <View style={styles.qtyRow}>
            {[1, 2, 3, 5].map((q) => (
              <TouchableOpacity
                key={q}
                style={[styles.qtyChip, quantity === q && styles.qtyChipActive]}
                onPress={() => setQuantity(q)}
              >
                <Text style={[styles.qtyText, quantity === q && styles.qtyTextActive]}>
                  {q}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalValue}>{totalFormatted}</Text>
          </View>

          <Input
            label="4-Digit Transaction PIN"
            placeholder="••••"
            value={pin}
            onChangeText={(t) => setPin(t.replace(/[^0-9]/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            style={styles.pinInput}
          />

          <Button
            title={purchasing ? 'Processing...' : `Buy ${quantity} PIN${quantity > 1 ? 's' : ''}`}
            onPress={handlePurchase}
            loading={purchasing}
            disabled={purchasing || !selected || pin.length !== 4}
            fullWidth
            size="lg"
          />
        </Card>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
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
  balanceLabel: { fontSize: 13, color: Colors.textLightSecondary, fontWeight: '500' },
  balanceValue: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textLightSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    textAlign: 'center',
    marginVertical: 20,
  },
  list: { gap: 8, marginBottom: 16 },
  pkgCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.darkSurface,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  pkgCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  pkgName: { fontSize: 14, fontWeight: '700', color: Colors.textLightPrimary },
  pkgMeta: { fontSize: 12, color: Colors.textLightSecondary, marginTop: 2 },
  pkgPrice: { fontSize: 15, fontWeight: '800', color: Colors.textLightPrimary },
  formCard: { padding: 20, borderRadius: 20 },
  qtyRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  qtyChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  qtyChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '20' },
  qtyText: { fontSize: 14, fontWeight: '600', color: Colors.textLightSecondary },
  qtyTextActive: { color: Colors.primary, fontWeight: '700' },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    marginBottom: 16,
  },
  totalLabel: { fontSize: 14, color: Colors.textLightSecondary, fontWeight: '600' },
  totalValue: { fontSize: 18, fontWeight: '800', color: Colors.primary },
  pinInput: {
    textAlign: 'center',
    letterSpacing: 14,
    fontSize: 22,
    fontWeight: '700',
  },
  resultCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.success + '50',
  },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  resultTitle: { fontSize: 15, fontWeight: '800', color: Colors.success },
  pinBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.darkBackground,
    marginBottom: 8,
  },
  pinValue: { fontSize: 18, fontWeight: '900', color: Colors.textLightPrimary, letterSpacing: 1.5 },
  pinSerial: { fontSize: 12, color: Colors.textLightSecondary, marginTop: 2 },
  resultActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
