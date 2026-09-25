import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { api, storage } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { useAuthStore, User } from '../../src/stores/authStore';

export default function VerifyOtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();
  const phone = params.phone || '';

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      Alert.alert('Invalid OTP', 'Please enter a 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post<{
        user: User;
        accessToken: string;
        refreshToken: string;
      }>(Endpoints.verifyOtp, {
        phone,
        otp,
      });

      if (res.accessToken) {
        await storage.saveTokens(res.accessToken, res.refreshToken);
        await storage.saveUserJson(JSON.stringify(res.user));
        useAuthStore.setState({
          user: res.user,
          isAuthenticated: true,
          isLoading: false,
        });

        if (!res.user.hasTransactionPin) {
          router.replace('/(auth)/setup-pin');
        } else {
          router.replace('/(app)/home');
        }
      }
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'The OTP is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    try {
      await api.post(Endpoints.resendOtp, { phone });
      setCountdown(60);
      Alert.alert('OTP Sent', 'A fresh 6-digit verification code has been dispatched.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to resend code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenWrapper title="Verify OTP" showBack>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark-outline" size={42} color={Colors.primary} />
        </View>

        <Text style={styles.title}>Account Verification</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{' '}
          <Text style={styles.phoneHighlight}>{phone || 'your phone number'}</Text>
        </Text>

        <View style={styles.form}>
          <Input
            label="Verification Code"
            placeholder="123456"
            value={otp}
            onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            style={styles.otpInput}
          />

          <Button
            title={loading ? 'Verifying...' : 'Verify Code'}
            onPress={handleVerify}
            loading={loading}
            disabled={otp.length !== 6 || loading}
            style={styles.verifyBtn}
          />

          <View style={styles.resendRow}>
            <Text style={styles.resendText}>Didn't receive the code? </Text>
            {countdown > 0 ? (
              <Text style={styles.timerText}>Resend in {countdown}s</Text>
            ) : (
              <TouchableOpacity onPress={handleResend} disabled={resending}>
                {resending ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <Text style={styles.resendAction}>Resend OTP</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 30,
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textLightPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textLightSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  phoneHighlight: {
    color: Colors.primary,
    fontWeight: '700',
  },
  form: {
    width: '100%',
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 10,
    fontSize: 24,
    fontWeight: '700',
  },
  verifyBtn: {
    marginTop: 24,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  resendText: {
    fontSize: 14,
    color: Colors.textLightSecondary,
  },
  timerText: {
    fontSize: 14,
    color: Colors.textLightSecondary,
    fontWeight: '600',
  },
  resendAction: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '700',
  },
});
