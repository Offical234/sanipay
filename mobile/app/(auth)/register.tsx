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
      !form.password
    ) {
      Alert.alert('Validation', 'Please fill in all required fields.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      Alert.alert('Validation', 'Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      Alert.alert('Validation', 'Password must be at least 8 characters.');
      return;
    }
    const ok = await register({
      fullName: form.fullName,
      email: form.email,
      phone: form.phone,
      password: form.password,
      referralCode: form.referralCode || undefined,
    });
    if (ok) router.replace('/(app)/home');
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
          placeholder="John Doe"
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
          placeholder="08123456789"
          keyboardType="phone-pad"
        />
        <Input
          label="Password *"
          value={form.password}
          onChangeText={(v) => set('password', v)}
          placeholder="Min. 8 characters"
          secureTextEntry={!showPass}
          rightIcon={
            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
              <Ionicons name={showPass ? 'eye-off' : 'eye'} size={20} color={Colors.textLightSecondary} />
            </TouchableOpacity>
          }
        />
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
  btn: { marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32 },
  footerText: { color: Colors.textLightSecondary, fontSize: 14 },
  link: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
});
