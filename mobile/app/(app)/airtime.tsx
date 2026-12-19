import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useWalletStore } from '../../src/stores/walletStore';
import { useTransactionsStore } from '../../src/stores/transactionsStore';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Colors } from '../../src/theme/colors';

const NETWORKS = [
  { id: 'MTN', label: 'MTN', color: Colors.mtnYellow },
  { id: 'AIRTEL', label: 'Airtel', color: Colors.airtelRed },
  { id: 'GLO', label: 'Glo', color: Colors.gloGreen },
  { id: 'NINE_MOBILE', label: '9Mobile', color: Colors.nineMobileGreen },
];

const AMOUNTS = ['100', '200', '500', '1000', '2000', '5000'];

export default function AirtimeScreen() {
  const router = useRouter();
  const { fetchWallet } = useWalletStore();
  const { fetchTransactions } = useTransactionsStore();
  const [network, setNetwork] = useState('MTN');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePurchase = async () => {
    const cleanPhone = phone.trim();
    if (!/^(0)(7|8|9)(0|1)\d{8}$/.test(cleanPhone)) {
      Alert.alert('Validation', 'Please enter a valid 11-digit Nigerian mobile number (e.g. 08012345678).');
      return;
    }
    const amtNum = parseFloat(amount);
    if (isNaN(amtNum) || amtNum < 50 || amtNum > 50000) {
      Alert.alert('Validation', 'Airtime amount must be between ₦50 and ₦50,000.');
      return;
    }
    if (!/^\d{4}$/.test(pin.trim())) {
      Alert.alert('Validation', 'Please enter your 4-digit transaction PIN.');
      return;
    }
    setLoading(true);
    try {
      const idempotencyKey = `idem_air_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      await api.post(Endpoints.purchaseAirtime, {
        networkCode: network,
        recipientPhone: cleanPhone,
        amountKobo: Math.round(amtNum * 100),
        pin: pin.trim(),
        idempotencyKey,
      });
      await Promise.all([fetchWallet(), fetchTransactions(true)]);
      Alert.alert('Success! 🎉', `₦${amtNum.toLocaleString()} airtime sent to ${cleanPhone}`, [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e: unknown) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper title="Buy Airtime" showBack>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Network selector */}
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
              <Text
                style={[
                  styles.networkLabel,
                  network === n.id && { color: n.color, fontWeight: '700' },
                ]}
              >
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

        <Text style={styles.label}>Quick Amount</Text>
        <View style={styles.amountGrid}>
          {AMOUNTS.map((a) => (
            <TouchableOpacity
              key={a}
              style={[
                styles.amountBtn,
                amount === a && { borderColor: Colors.primary, backgroundColor: `${Colors.primary}15` },
              ]}
              onPress={() => setAmount(a)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.amountLabel,
                  amount === a && { color: Colors.primary, fontWeight: '700' },
                ]}
              >
                ₦{parseInt(a).toLocaleString()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Custom Amount (₦)"
          value={amount}
          onChangeText={setAmount}
          placeholder="Enter amount"
          keyboardType="numeric"
        />

        <Input
          label="Transaction PIN"
          value={pin}
          onChangeText={setPin}
          placeholder="Enter 4-digit PIN"
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
        />

        <Button
          title={`Pay ₦${parseFloat(amount || '0').toLocaleString('en-NG', { minimumFractionDigits: 2 })}`}
          onPress={handlePurchase}
          loading={loading}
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
    borderWidth: 1, borderColor: Colors.darkBorder,
    borderRadius: 10, paddingVertical: 12, paddingHorizontal: 10,
    backgroundColor: Colors.darkSurface,
  },
  networkDot: { width: 8, height: 8, borderRadius: 4 },
  networkLabel: { fontSize: 13, color: Colors.textLightSecondary },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  amountBtn: {
    width: '30%', borderWidth: 1, borderColor: Colors.darkBorder,
    borderRadius: 10, paddingVertical: 12, alignItems: 'center',
    backgroundColor: Colors.darkSurface,
  },
  amountLabel: { fontSize: 13, color: Colors.textLightPrimary },
  payBtn: { marginTop: 12 },
});
