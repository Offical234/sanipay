import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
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

export default function TransferScreen() {
  const router = useRouter();
  const { wallet, fetchWallet } = useWalletStore();
  const { fetchTransactions } = useTransactionsStore();

  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTransfer = async () => {
    const numAmount = parseInt(amount, 10);
    if (!recipient.trim()) {
      Alert.alert('Recipient Required', 'Please enter recipient phone number or email.');
      return;
    }
    if (!numAmount || numAmount < 100) {
      Alert.alert('Invalid Amount', 'Minimum transfer amount is ₦100.');
      return;
    }
    if (wallet && wallet.balanceKobo < numAmount * 100) {
      Alert.alert('Insufficient Balance', 'Your wallet balance is insufficient for this transfer.');
      return;
    }
    if (pin.length !== 4) {
      Alert.alert('PIN Required', 'Please enter your 4-digit transaction PIN.');
      return;
    }

    setLoading(true);
    try {
      const idempotencyKey = `idem_xfer_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

      await api.post(Endpoints.walletTransfer, {
        recipientIdentifier: recipient.trim(),
        amountKobo: numAmount * 100,
        pin,
        narration: narration.trim() || undefined,
        idempotencyKey,
      });

      await Promise.all([fetchWallet(), fetchTransactions(true)]);

      Alert.alert(
        'Transfer Successful',
        `₦${numAmount.toLocaleString()} has been sent to ${recipient.trim()}.`,
        [
          { text: 'View History', onPress: () => router.replace('/(app)/history') },
          { text: 'Done', onPress: () => router.replace('/(app)/home') },
        ]
      );
    } catch (err: any) {
      Alert.alert('Transfer Failed', err.message || 'Unable to complete transfer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper title="Transfer Funds" showBack>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Balance info banner */}
          <View style={styles.balanceBanner}>
            <Text style={styles.balanceBannerLabel}>Available Balance</Text>
            <Text style={styles.balanceBannerValue}>
              {wallet?.balanceFormatted || '₦0.00'}
            </Text>
          </View>

          <Card style={styles.card}>
            <Input
              label="Recipient Phone or Email"
              placeholder="e.g. 08012345678 or user@mail.com"
              value={recipient}
              onChangeText={setRecipient}
              autoCapitalize="none"
            />

            <Input
              label="Amount (₦)"
              placeholder="e.g. 2000"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />

            <Input
              label="Narration / Note (Optional)"
              placeholder="What is this for?"
              value={narration}
              onChangeText={setNarration}
            />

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
              title={loading ? 'Processing Transfer...' : 'Send Money'}
              onPress={handleTransfer}
              loading={loading}
              disabled={loading || !recipient || !amount || pin.length !== 4}
              style={styles.sendBtn}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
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
  card: {
    padding: 20,
    borderRadius: 20,
  },
  pinInput: {
    textAlign: 'center',
    letterSpacing: 14,
    fontSize: 22,
    fontWeight: '700',
  },
  sendBtn: {
    marginTop: 16,
  },
});
