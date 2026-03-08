import React from 'react';
import { View, Text, StyleSheet, Linking, Platform, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';

interface PermissionGateProps {
  onRetry?: () => void;
}

export default function PermissionGate({ onRetry }: PermissionGateProps) {
  const openSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <MaterialIcons name="photo-library" size={40} color={colors.primary} />
      </View>
      <Text style={styles.title}>Photo Access Required</Text>
      <Text style={styles.subtitle}>
        Sweep needs access to your photo library to help you revisit and organize your memories.
      </Text>
      <Pressable style={styles.primaryBtn} onPress={openSettings}>
        <MaterialIcons name="settings" size={18} color={colors.primaryText} />
        <Text style={styles.primaryBtnText}>Open Settings</Text>
      </Pressable>
      {onRetry && (
        <Pressable style={styles.secondaryBtn} onPress={onRetry}>
          <Text style={styles.secondaryBtnText}>Try Again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    fontWeight: '700',
    color: colors.primaryText,
    textAlign: 'center',
    marginBottom: spacing.sm,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    fontWeight: '500',
    color: colors.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
    marginBottom: spacing.xl,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: colors.primaryText,
  },
  secondaryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  secondaryBtnText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: colors.secondaryText,
  },
});
