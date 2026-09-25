import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

interface ScreenWrapperProps {
  children?: React.ReactNode;
  title?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightElement?: React.ReactNode;
}

export function ScreenWrapper({
  children,
  title,
  showBack = false,
  onBackPress,
  rightElement,
}: ScreenWrapperProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.darkBackground} />
      {(title || showBack || rightElement) && (
        <View style={styles.header}>
          {showBack ? (
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backBtn}
              activeOpacity={0.7}
            >
              <Ionicons
                name="chevron-back"
                size={22}
                color={Colors.textLightPrimary}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.backBtn} />
          )}
          {title && <Text style={styles.title}>{title}</Text>}
          <View style={styles.right}>{rightElement ?? null}</View>
        </View>
      )}
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.darkBackground,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textLightPrimary,
    flex: 1,
    textAlign: 'center',
  },
  right: { width: 36 },
});
