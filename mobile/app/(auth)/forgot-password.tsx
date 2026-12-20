import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Colors } from '../../src/theme/colors';

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&_#^])[A-Za-z\d@$!%*?&_#^]{8,}$/;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async () => {
    const cleanId = identifier.trim();
    if (!cleanId) {
      Alert.alert('Validation', 'Please enter your registered email or phone number.');
      return;
    }

    setLoading(true);
    try {
      await api.post(Endpoints.forgotPassword, { identifier: cleanId });
      setStep('reset');
      Alert.alert(
        'OTP Sent',
        'If an account exists for that email or phone, a 6-digit reset code has been sent.',
      );
    } catch (err: unknown) {
      Alert.alert('Request Failed', (err as Error).message || 'Could not send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const cleanId = identifier.trim();
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      Alert.alert('Validation', 'Please enter the 6-digit OTP.');
      return;
    }
    if (!PASSWORD_REGEX.test(newPassword)) {
      Alert.alert(
        'Weak Password',
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character (@$!%*?&_#^).',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post(Endpoints.resetPassword, {
        identifier: cleanId,
        otp: cleanOtp,
        newPassword,
      });
      Alert.alert('Password Reset', 'Your password has been updated. Please sign in.', [
        { text: 'Sign In', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (err: unknown) {
      Alert.alert('Reset Failed', (err as Error).message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textLightPrimary} />
        </TouchableOpacity>

        <Text style={styles.heading}>
          {step === 'request' ? 'Forgot Password?' : 'Reset Password'}
        </Text>
        <Text style={styles.sub}>
          {step === 'request'
            ? 'Enter your registered email or phone number to receive a 6-digit reset OTP.'
            : `Enter the 6-digit OTP sent to ${identifier.trim()} and choose a new password.`}
        </Text>

        {step === 'request' ? (
          <>
            <Input
              label="Email or Phone"
              value={identifier}
              onChangeText={setIdentifier}
              placeholder="you@example.com or 08012345678"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Button
              title="Send Reset Code"
              onPress={handleRequestOtp}
              loading={loading}
              fullWidth
              size="lg"
              style={styles.btn}
            />
          </>
        ) : (
          <>
            <Input
              label="6-Digit OTP"
              value={otp}
              onChangeText={(t) => setOtp(t.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
            />

            <Input
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Min 8 chars (A-z, 0-9, symbol)"
              secureTextEntry={!showPass}
              rightIcon={
                <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                  <Ionicons
                    name={showPass ? 'eye-off' : 'eye'}
                    size={20}
                    color={Colors.textLightSecondary}
                  />
                </TouchableOpacity>
              }
            />

            <Input
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              secureTextEntry={!showPass}
            />

            <Button
              title="Reset Password"
              onPress={handleResetPassword}
              loading={loading}
              fullWidth
              size="lg"
              style={styles.btn}
            />

            <TouchableOpacity
              style={styles.resendWrap}
              onPress={handleRequestOtp}
              disabled={loading}
            >
              <Text style={styles.resendText}>Didn't receive a code? Resend OTP</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.darkBackground },
  container: { flex: 1 },
  content: { padding: 24, paddingTop: 52, paddingBottom: 40 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.darkSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textLightPrimary,
    marginBottom: 6,
  },
  sub: {
    fontSize: 14,
    color: Colors.textLightSecondary,
    lineHeight: 20,
    marginBottom: 28,
  },
  btn: { marginTop: 8 },
  resendWrap: { marginTop: 20, alignItems: 'center' },
  resendText: { color: Colors.primary, fontSize: 14, fontWeight: '600' },
});
