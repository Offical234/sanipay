import React, { forwardRef } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { Colors } from '../../theme/colors';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<React.ComponentRef<typeof TextInput>, InputProps>(
  ({ label, error, containerStyle, rightIcon, style, ...props }, ref) => {
    return (
      <View style={[styles.container, containerStyle]}>
        {label && <Text style={styles.label}>{label}</Text>}
        <View style={styles.inputWrapper}>
          <TextInput
            ref={ref}
            style={[styles.input, error ? styles.inputError : undefined, style]}
            placeholderTextColor={Colors.textLightSecondary}
            {...props}
          />
          {rightIcon && (
            <View style={styles.rightIcon}>{rightIcon}</View>
          )}
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    );
  },
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: {
    color: Colors.textLightSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.darkSurface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  input: {
    flex: 1,
    color: Colors.textLightPrimary,
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  inputError: { borderColor: Colors.error },
  rightIcon: { paddingRight: 14 },
  error: { color: Colors.error, fontSize: 12, marginTop: 4 },
});
