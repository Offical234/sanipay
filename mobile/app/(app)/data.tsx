import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
  ActivityIndicator,
} from 'react-native';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useWalletStore } from '../../src/stores/walletStore';
import { useTransactionsStore } from '../../src/stores/transactionsStore';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Colors } from '../../src/theme/colors';
import { useFocusEffect, useRouter } from 'expo-router';

const NETWORK_META: Record<string, { label: string; color: string }> = {
  MTN: { label: 'MTN', color: Colors.mtnYellow },
  AIRTEL: { label: 'Airtel', color: Colors.airtelRed },
  GLO: { label: 'Glo', color: Colors.gloGreen },
  NINE_MOBILE: { label: '9Mobile', color: Colors.nineMobileGreen },
};

const DEFAULT_NETWORKS = [
  { id: 'MTN', label: 'MTN', color: Colors.mtnYellow },
  { id: 'AIRTEL', label: 'Airtel', color: Colors.airtelRed },
  { id: 'GLO', label: 'Glo', color: Colors.gloGreen },
  { id: 'NINE_MOBILE', label: '9Mobile', color: Colors.nineMobileGreen },
];

interface ApiNetwork {
  id: string;
  code: string;
  name: string;
}

interface DataPlan {
  id: string;
  planCode: string;
  name: string;
  type: string;
  validity: string;
  sellingPriceKobo: string;
  sellingPriceFormatted?: string;
}

const getPlanPriceNaira = (plan: DataPlan): number => {
  const kobo = Number(plan.sellingPriceKobo);
  return Number.isFinite(kobo) ? kobo / 100 : 0;
};

export default function DataScreen() {
  const router = useRouter();
  const { fetchWallet } = useWalletStore();
  const { fetchTransactions } = useTransactionsStore();
  const [networks, setNetworks] = useState(DEFAULT_NETWORKS);
  const [network, setNetwork] = useState('MTN');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [plans, setPlans] = useState<DataPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<DataPlan | null>(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchNetworks = useCallback(async () => {
    try {
      const res = await api.get<ApiNetwork[]>(Endpoints.dataNetworks);
      if (Array.isArray(res) && res.length > 0) {
        const mapped = res.map((n) => {
          const meta = NETWORK_META[n.code] ?? { label: n.name, color: Colors.primary };
          return { id: n.code, label: meta.label, color: meta.color };
        });
        setNetworks(mapped);
        setNetwork((prev) =>
          mapped.some((m) => m.id === prev) ? prev : mapped[0].id,
        );
      }
    } catch {
      // Keep fallback networks
    }
  }, []);

  const fetchPlans = useCallback(async (net: string) => {
    setLoadingPlans(true);
    setSelectedPlan(null);
    try {
      const data = await api.get<DataPlan[]>(Endpoints.dataPlans, { network: net });
      setPlans(Array.isArray(data) ? data : []);
    } catch {
      setPlans([]);
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchNetworks();
      fetchPlans(network);
    }, [fetchNetworks, fetchPlans, network]),
  );

  const handlePurchase = async () => {
    const cleanPhone = phone.trim();
    if (!/^(0)(7|8|9)(0|1)\d{8}$/.test(cleanPhone)) {
      Alert.alert('Validation', 'Please enter a valid 11-digit Nigerian mobile number (e.g. 08012345678).');
      return;
    }
    if (!selectedPlan) {
      Alert.alert('Validation', 'Please select a data plan.');
      return;
    }
    if (!/^\d{4}$/.test(pin.trim())) {
      Alert.alert('Validation', 'Please enter your 4-digit transaction PIN.');
      return;
    }
    setLoading(true);
    try {
      const idempotencyKey = `idem_dat_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      await api.post(Endpoints.purchaseData, {
        planId: selectedPlan.id,
        recipientPhone: cleanPhone,
        pin: pin.trim(),
        idempotencyKey,
      });
      await Promise.all([fetchWallet(), fetchTransactions(true)]);
      Alert.alert('Success! 🎉', `${selectedPlan.name} data sent to ${cleanPhone}`, [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e: unknown) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper title="Buy Data Bundle" showBack>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Select Network</Text>
        <View style={styles.networkRow}>
          {networks.map((n) => (
            <TouchableOpacity
              key={n.id}
              style={[
                styles.networkBtn,
                network === n.id && { borderColor: n.color, backgroundColor: `${n.color}15` },
              ]}
              onPress={() => setNetwork(n.id)}
              activeOpacity={0.75}
            >
              <View style={[styles.networkDot, { backgroundColor: n.color }]} />
              <Text style={[styles.networkLabel, network === n.id && { color: n.color, fontWeight: '700' }]}>
                {n.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          placeholder="08123456789"
          keyboardType="phone-pad"
          maxLength={11}
        />

        <Text style={styles.label}>Select Data Plan</Text>
        {loadingPlans ? (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
        ) : plans.length === 0 ? (
          <Text style={styles.noPlans}>No plans available for {network}</Text>
        ) : (
          plans.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.planItem,
                selectedPlan?.id === p.id && { borderColor: Colors.primary, backgroundColor: `${Colors.primary}10` },
              ]}
              onPress={() => setSelectedPlan(p)}
              activeOpacity={0.75}
            >
              <View>
                <Text style={[styles.planName, selectedPlan?.id === p.id && { color: Colors.primary }]}>
                  {p.name}
                </Text>
                <Text style={styles.planValidity}>{p.validity} · {p.type.replace(/_/g, ' ')}</Text>
              </View>
              <Text style={[styles.planPrice, selectedPlan?.id === p.id && { color: Colors.primary }]}>
                {p.sellingPriceFormatted || `₦${getPlanPriceNaira(p).toLocaleString()}`}
              </Text>
            </TouchableOpacity>
          ))
        )}

        <Input
          label="Transaction PIN"
          value={pin}
          onChangeText={setPin}
          placeholder="Enter 4-digit PIN"
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          containerStyle={{ marginTop: 12 }}
        />

        <Button
          title={
            selectedPlan
              ? `Pay ${selectedPlan.sellingPriceFormatted || `₦${getPlanPriceNaira(selectedPlan).toLocaleString()}`} — ${selectedPlan.name}`
              : 'Select a Plan'
          }
          onPress={handlePurchase}
          loading={loading}
          disabled={!selectedPlan}
          fullWidth
          size="lg"
          style={styles.payBtn}
        />
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textLightSecondary, marginBottom: 10 },
  networkRow: { flexDirection: 'row', gap: 10, marginBottom: 20, flexWrap: 'wrap' },
  networkBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: Colors.darkBorder, borderRadius: 10,
    paddingVertical: 12, paddingHorizontal: 10, backgroundColor: Colors.darkSurface,
  },
  networkDot: { width: 8, height: 8, borderRadius: 4 },
  networkLabel: { fontSize: 13, color: Colors.textLightSecondary },
  noPlans: { color: Colors.textLightSecondary, textAlign: 'center', marginVertical: 20 },
  planItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.darkSurface, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.darkBorder, padding: 14, marginBottom: 10,
  },
  planName: { fontSize: 14, fontWeight: '700', color: Colors.textLightPrimary },
  planValidity: { fontSize: 12, color: Colors.textLightSecondary, marginTop: 2 },
  planPrice: { fontSize: 15, fontWeight: '800', color: Colors.textLightPrimary },
  payBtn: { marginTop: 20 },
});
