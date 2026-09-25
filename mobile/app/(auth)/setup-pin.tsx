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
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useAuthStore } from '../../src/stores/authStore';

export default function SetupPinScreen() {
  const router = useRouter();
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSetPin = async () => {
    if (pin.length !== 4) {
      Alert.alert('Invalid PIN', 'Transaction PIN must be 4 digits.');
      return;
    }
    if (pin !== confirmPin) {
      Alert.alert('Mismatch', 'PINs do not match. Please verify.');
      return;
    }
    if (!password) {
      Alert.alert('Password Required', 'Please enter your account password to confirm.');
      return;
    }

    setLoading(true);
    try {
      await api.patch(Endpoints.setTransactionPin, {
        pin,
        password,
      });

      await refreshProfile();
      Alert.alert('Success', 'Transaction PIN has been configured successfully!', [
        {
          text: 'Continue',
          onPress: () => router.replace('/(app)/home'),
        },
      ]);
    } catch (err: any) {
      Alert.alert('Setup Failed', err.message || 'Could not set transaction PIN.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper title="Setup PIN" showBack>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconCircle}>
            <Ionicons name="keypad-outline" size={40} color={Colors.primary} />
          </View>

          <Text style={styles.title}>Create Transaction PIN</Text>
          <Text style={styles.subtitle}>
            Your 4-digit PIN secures all withdrawals, transfers, and utility purchases.
          </Text>

          <View style={styles.form}>
            <Input
              label="4-Digit PIN"
              placeholder="••••"
              value={pin}
              onChangeText={(text) => setPin(text.replace(/[^0-9]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              style={styles.pinInput}
            />

            <Input
              label="Confirm 4-Digit PIN"
              placeholder="••••"
              value={confirmPin}
              onChangeText={(text) =>
                setConfirmPin(text.replace(/[^0-9]/g, '').slice(0, 4))
              }
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              style={styles.pinInput}
            />

            <Input
              label="Account Password"
              placeholder="Enter current password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Button
              title={loading ? 'Saving PIN...' : 'Set PIN & Proceed'}
              onPress={handleSetPin}
              loading={loading}
              disabled={loading || pin.length !== 4 || confirmPin.length !== 4 || !password}
              style={styles.submitBtn}
            />

            <Button
              title="Skip for Now"
              variant="outline"
              onPress={() => router.replace('/(app)/home')}
              style={styles.skipBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textLightPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textLightSecondary,
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  form: {
    width: '100%',
  },
  pinInput: {
    textAlign: 'center',
    letterSpacing: 16,
    fontSize: 24,
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: 20,
  },
  skipBtn: {
    marginTop: 12,
  },
});
