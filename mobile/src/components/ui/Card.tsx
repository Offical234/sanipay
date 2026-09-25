import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  TouchableOpacity,
} from 'react-native';
import { Colors } from '../../theme/colors';

interface CardProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export function Card({ children, style, onPress }: CardProps) {
  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.card, style]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'default';
export type BadgeColor = 'green' | 'red' | 'yellow' | 'blue' | 'gray';

interface BadgeProps {
  label: string;
  color?: BadgeColor;
  variant?: BadgeVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const BADGE_PALETTES: Record<string, { bg: string; text: string }> = {
  green: { bg: '#052e1640', text: Colors.primary },
  success: { bg: '#052e1640', text: Colors.primary },
  red: { bg: '#7f1d1d40', text: Colors.error },
  danger: { bg: '#7f1d1d40', text: Colors.error },
  yellow: { bg: '#78350f40', text: Colors.warning },
  warning: { bg: '#78350f40', text: Colors.warning },
  blue: { bg: '#0c4a6e40', text: Colors.secondary },
  info: { bg: '#0c4a6e40', text: Colors.secondary },
  gray: { bg: Colors.darkBorder, text: Colors.textLightSecondary },
  default: { bg: Colors.darkBorder, text: Colors.textLightSecondary },
};

export function Badge({ label, color, variant, style, textStyle }: BadgeProps) {
  const key = variant || color || 'default';
  const palette = BADGE_PALETTES[key] ?? BADGE_PALETTES.default;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg },
        style as ViewStyle,
      ]}
    >
      <Text style={[styles.badgeText, { color: palette.text }, textStyle]}>
        {label}
      </Text>
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.7}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.darkSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    padding: 16,
  },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textLightPrimary,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
});
