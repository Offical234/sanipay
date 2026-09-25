import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
  ActivityIndicator,
} from 'react-native';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useWalletStore } from '../../src/stores/walletStore';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Colors } from '../../src/theme/colors';
import { useRouter } from 'expo-router';

const NETWORKS = [
  { id: 'MTN', label: 'MTN', color: Colors.mtnYellow },
  { id: 'AIRTEL', label: 'Airtel', color: Colors.airtelRed },
  { id: 'GLO', label: 'Glo', color: Colors.gloGreen },
  { id: '9MOBILE', label: '9Mobile', color: Colors.nineMobileGreen },
];

interface DataPlan {
  id: string;
  name: string;
  price: number;
  validity: string;
  description: string;
}

export default function DataScreen() {
  const router = useRouter();
  const { fetchWallet } = useWalletStore();
  const [network, setNetwork] = useState('MTN');
  const [phone, setPhone] = useState('');
  const [plans, setPlans] = useState<DataPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<DataPlan | null>(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPlans(network);
  }, [network]);

  const fetchPlans = async (net: string) => {
    setLoadingPlans(true);
    setSelectedPlan(null);
    try {
      const data = await api.get<DataPlan[]>(Endpoints.dataPlans, { network: net });
      setPlans(data);
    } catch {
      setPlans([]);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handlePurchase = async () => {
    if (!phone.trim() || !selectedPlan) {
      Alert.alert('Validation', 'Please enter phone number and select a plan.');
      return;
    }
    setLoading(true);
    try {
      await api.post(Endpoints.purchaseData, {
        network,
        phone: phone.trim(),
        planId: selectedPlan.id,
      });
      await fetchWallet();
      Alert.alert('Success! 🎉', `${selectedPlan.name} data sent to ${phone}`, [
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
          {NETWORKS.map((n) => (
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
                <Text style={styles.planValidity}>{p.validity} · {p.description}</Text>
              </View>
              <Text style={[styles.planPrice, selectedPlan?.id === p.id && { color: Colors.primary }]}>
                ₦{p.price.toLocaleString()}
              </Text>
            </TouchableOpacity>
          ))
        )}

        <Button
          title={
            selectedPlan
              ? `Pay ₦${selectedPlan.price.toLocaleString()} — ${selectedPlan.name}`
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
