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

export default function LoginScreen() {
  const router = useRouter();
  const { login, isLoading, error, clearError } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async () => {
    clearError();
    if (!identifier.trim() || !password.trim()) {
      Alert.alert('Validation', 'Please enter your email/phone and password.');
      return;
    }
    const ok = await login(identifier, password);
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
        {/* Logo */}
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoLetter}>S</Text>
          </View>
          <Text style={styles.appName}>SaniPay</Text>
        </View>

        <Text style={styles.heading}>Welcome back 👋</Text>
        <Text style={styles.sub}>Sign in to your account to continue</Text>

        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={Colors.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorText}>{error}</Text>
              {error.toLowerCase().includes('phone') && error.toLowerCase().includes('verif') && (
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: '/(auth)/verify-otp',
                      params: { phone: identifier.trim() },
                    })
                  }
                  style={{ marginTop: 6 }}
                >
                  <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 13 }}>
                    Verify Phone Number →
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        <Input
          label="Email or Phone"
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="you@example.com or 0812..."
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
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

        <TouchableOpacity
          onPress={() => router.push('/(auth)/forgot-password')}
          style={styles.forgotWrap}
        >
          <Text style={styles.forgotText}>Forgot Password?</Text>
        </TouchableOpacity>

        <Button
          title="Sign In"
          onPress={handleLogin}
          loading={isLoading}
          fullWidth
          size="lg"
          style={styles.btn}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.link}>Create one</Text>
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
  logoWrap: { alignItems: 'center', marginBottom: 40, gap: 12 },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  logoLetter: { fontSize: 36, fontWeight: '900', color: Colors.black },
  appName: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textLightPrimary,
    letterSpacing: -0.5,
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
    marginBottom: 32,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7f1d1d30',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },
  btn: { marginTop: 8 },
  forgotWrap: { alignSelf: 'flex-end', marginBottom: 12, marginTop: -4 },
  forgotText: { color: Colors.primary, fontSize: 13, fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  footerText: { color: Colors.textLightSecondary, fontSize: 14 },
  link: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
});
