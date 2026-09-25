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
import { useAuthStore } from '../../src/stores/authStore';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { Colors } from '../../src/theme/colors';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuthStore();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    transactionPin: '',
    referralCode: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const set = (field: string, value: string) =>
    setForm((f) => ({ ...f, [field]: value }));

  const handleRegister = async () => {
    clearError();
    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.password ||
      !form.transactionPin.trim()
    ) {
      Alert.alert('Validation Error', 'Please fill in all required fields marked with *.');
      return;
    }

    const cleanPhone = form.phone.trim();
    if (!/^(0)(7|8|9)(0|1)\d{8}$/.test(cleanPhone)) {
      Alert.alert(
        'Invalid Phone',
        'Please enter a valid 11-digit Nigerian mobile number starting with 070, 080, 081, 090, 091, etc.',
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      Alert.alert('Validation Error', 'Passwords do not match.');
      return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&_#^])[A-Za-z\d@$!%*?&_#^]{8,}$/;
    if (!passwordRegex.test(form.password)) {
      Alert.alert(
        'Weak Password',
        'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (e.g. @$!%*?&_#^).',
      );
      return;
    }

    if (!/^\d{4}$/.test(form.transactionPin.trim())) {
      Alert.alert('Invalid PIN', 'Transaction PIN must be exactly 4 numeric digits.');
      return;
    }

    const ok = await register({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: cleanPhone,
      password: form.password,
      transactionPin: form.transactionPin.trim(),
      referralCode: form.referralCode.trim() || undefined,
    });

    if (ok) {
      const isAuth = useAuthStore.getState().isAuthenticated;
      if (isAuth) {
        router.replace('/(app)/home');
      } else {
        router.push({
          pathname: '/(auth)/verify-otp',
          params: { phone: cleanPhone },
        });
      }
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
        <TouchableOpacity onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={Colors.textLightPrimary} />
        </TouchableOpacity>

        <Text style={styles.heading}>Create Account</Text>
        <Text style={styles.sub}>Join SaniPay and start paying smarter</Text>

        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Input
          label="Full Name *"
          value={form.fullName}
          onChangeText={(v) => set('fullName', v)}
          placeholder="Musa Sani"
          autoCapitalize="words"
        />
        <Input
          label="Email Address *"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Input
          label="Phone Number *"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          placeholder="08123226854"
          keyboardType="phone-pad"
        />
        <Input
          label="Password *"
          value={form.password}
          onChangeText={(v) => set('password', v)}
          placeholder="Min 8 chars, e.g. Pass123!"
          secureTextEntry={!showPass}
          rightIcon={
            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
              <Ionicons name={showPass ? 'eye-off' : 'eye'} size={20} color={Colors.textLightSecondary} />
            </TouchableOpacity>
          }
        />
        <Text style={styles.hint}>
          Must include uppercase, lowercase, number, and special character (@$!%*?&_#^)
        </Text>
        <Input
          label="Confirm Password *"
          value={form.confirmPassword}
          onChangeText={(v) => set('confirmPassword', v)}
          placeholder="Repeat password"
          secureTextEntry={!showConfirm}
          rightIcon={
            <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
              <Ionicons name={showConfirm ? 'eye-off' : 'eye'} size={20} color={Colors.textLightSecondary} />
            </TouchableOpacity>
          }
        />
        <Input
          label="Transaction PIN (4 digits) *"
          value={form.transactionPin}
          onChangeText={(v) => set('transactionPin', v.replace(/[^0-9]/g, '').slice(0, 4))}
          placeholder="e.g. 1234"
          keyboardType="numeric"
          maxLength={4}
          secureTextEntry
        />
        <Input
          label="Referral Code (optional)"
          value={form.referralCode}
          onChangeText={(v) => set('referralCode', v)}
          placeholder="e.g. SANIPAY-XXXX"
          autoCapitalize="characters"
        />

        <Button
          title="Create Account"
          onPress={handleRegister}
          loading={isLoading}
          fullWidth
          size="lg"
          style={styles.btn}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.link}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.darkBackground },
  container: { flex: 1 },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  back: { marginBottom: 24 },
  heading: { fontSize: 26, fontWeight: '800', color: Colors.textLightPrimary, marginBottom: 6 },
  sub: { fontSize: 14, color: Colors.textLightSecondary, marginBottom: 32 },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#7f1d1d30',
    borderRadius: 10, padding: 12, marginBottom: 16, gap: 8,
  },
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },
  hint: { fontSize: 11, color: Colors.textLightSecondary, marginTop: -8, marginBottom: 12 },
  btn: { marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32 },
  footerText: { color: Colors.textLightSecondary, fontSize: 14 },
  link: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
});
