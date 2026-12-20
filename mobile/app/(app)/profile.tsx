import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card, Badge } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/stores/authStore';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, refreshProfile } = useAuthStore();

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [refreshProfile]),
  );

  // Edit Profile Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [stateName, setStateName] = useState('');
  const [lga, setLga] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const openEditProfile = () => {
    setFullName(user?.fullName || '');
    setAddress(user?.address || '');
    setStateName(user?.state || '');
    setLga(user?.lga || '');
    setShowEditModal(true);
  };

  const handleSaveProfile = async () => {
    const payload: Record<string, string> = {};
    if (fullName.trim().length >= 2) payload.fullName = fullName.trim();
    if (address.trim()) payload.address = address.trim();
    if (stateName.trim()) payload.state = stateName.trim();
    if (lga.trim()) payload.lga = lga.trim();

    if (Object.keys(payload).length === 0) {
      Alert.alert('Validation', 'Please enter at least your full name (min 2 characters).');
      return;
    }

    setSavingProfile(true);
    try {
      await api.put(Endpoints.userProfile, payload);
      await refreshProfile();
      setShowEditModal(false);
      Alert.alert('Profile Updated', 'Your profile details have been saved.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Required', 'Please enter your current and new password.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Weak Password', 'New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.patch(Endpoints.changePassword, {
        currentPassword,
        newPassword,
      });

      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', 'Password changed successfully. Please log in again.', [
        {
          text: 'OK',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out of your SaniPay account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <ScreenWrapper title="My Profile">
      <ScrollView contentContainerStyle={styles.container}>
        {/* User Info Header Card */}
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.fullName || 'SaniPay User'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'user@example.com'}</Text>
          <Text style={styles.userPhone}>{user?.phone || '0800 000 0000'}</Text>

          <View style={styles.badgeRow}>
            <Badge
              label={user?.role || 'CUSTOMER'}
              variant="info"
            />
            {user?.hasTransactionPin ? (
              <Badge label="PIN Active" variant="success" />
            ) : (
              <Badge label="PIN Not Set" variant="warning" />
            )}
          </View>
        </Card>

        {/* Security Section */}
        <Text style={styles.sectionHeader}>Security & Account</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={openEditProfile}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="person-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Edit Profile</Text>
              <Text style={styles.menuSubtitle}>Update your name, address, and location</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/(auth)/setup-pin')}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="keypad-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>
                {user?.hasTransactionPin ? 'Change Transaction PIN' : 'Set Transaction PIN'}
              </Text>
              <Text style={styles.menuSubtitle}>Manage your 4-digit financial PIN</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowPasswordModal(true)}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Change Password</Text>
              <Text style={styles.menuSubtitle}>Update login password</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Quick Links Section */}
        <Text style={styles.sectionHeader}>Features & Help</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/(app)/referral')}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="gift-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Refer & Earn</Text>
              <Text style={styles.menuSubtitle}>Invite friends and earn bonuses</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/(app)/support')}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="help-buoy-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Support & Help Center</Text>
              <Text style={styles.menuSubtitle}>Submit a ticket or chat with support</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/(app)/notifications')}
          >
            <View style={styles.menuIconBox}>
              <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Notifications</Text>
              <Text style={styles.menuSubtitle}>View transaction alerts & system updates</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLightSecondary} />
          </TouchableOpacity>
        </Card>

        {/* Log Out */}
        <Button
          title="Log Out"
          variant="outline"
          onPress={handleLogout}
          style={styles.logoutBtn}
        />

        <Text style={styles.versionText}>SaniPay Mobile v1.0.0 • Secure & Encrypted</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textLightSecondary} />
              </TouchableOpacity>
            </View>

            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={fullName}
              onChangeText={setFullName}
            />

            <Input
              label="Address"
              placeholder="Street address"
              value={address}
              onChangeText={setAddress}
            />

            <Input
              label="State"
              placeholder="e.g. Lagos"
              value={stateName}
              onChangeText={setStateName}
            />

            <Input
              label="LGA"
              placeholder="e.g. Ikeja"
              value={lga}
              onChangeText={setLga}
            />

            <Button
              title={savingProfile ? 'Saving...' : 'Save Changes'}
              onPress={handleSaveProfile}
              loading={savingProfile}
              disabled={savingProfile}
              style={{ marginTop: 8 }}
            />
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showPasswordModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textLightSecondary} />
              </TouchableOpacity>
            </View>

            <Input
              label="Current Password"
              placeholder="Enter current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
            />

            <Input
              label="New Password"
              placeholder="Min 8 characters (letter + number)"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />

            <Input
              label="Confirm New Password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            <Button
              title={savingPassword ? 'Updating Password...' : 'Save New Password'}
              onPress={handleChangePassword}
              loading={savingPassword}
              disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
              style={{ marginTop: 8 }}
            />
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.black,
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textLightPrimary,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    marginBottom: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLightSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  menuCard: {
    padding: 8,
    borderRadius: 18,
    marginBottom: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.primary + '18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLightPrimary,
  },
  menuSubtitle: {
    fontSize: 12,
    color: Colors.textLightSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.darkBorder,
    marginHorizontal: 12,
  },
  logoutBtn: {
    marginTop: 10,
    borderColor: Colors.error,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textLightSecondary + '80',
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.darkSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textLightPrimary,
  },
});
