import React, { useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';

export type ToastType = 'favorite' | 'unfavorite' | 'delete' | 'keep' | null;

interface SwipeToastProps {
  type: ToastType;
  onDismiss: () => void;
}

const CONFIG: Record<NonNullable<ToastType>, {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  bg: string;
  color: string;
}> = {
  favorite: { icon: 'favorite', label: 'Added to favorites', bg: '#C9B59C', color: '#000' },
  unfavorite: { icon: 'favorite-border', label: 'Removed from favorites', bg: '#E6E0DA', color: '#000' },
  delete: { icon: 'delete', label: 'Marked for deletion', bg: 'rgba(220, 53, 69, 0.9)', color: '#FFF' },
  keep: { icon: 'check-circle', label: 'Kept', bg: 'rgba(40, 167, 69, 0.9)', color: '#FFF' },
};

export default function SwipeToast({ type, onDismiss }: SwipeToastProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    if (!type) return;

    opacity.value = withSequence(
      withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) }),
      withDelay(1200, withTiming(0, { duration: 300 }, () => {
        runOnJS(onDismiss)();
      })),
    );
    translateY.value = withSequence(
      withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) }),
      withDelay(1200, withTiming(-10, { duration: 300 })),
    );
  }, [type]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!type) return null;

  const cfg = CONFIG[type];

  return (
    <Animated.View style={[styles.container, { backgroundColor: cfg.bg }, animStyle]}>
      <MaterialIcons name={cfg.icon} size={18} color={cfg.color} />
      <Text style={[styles.label, { color: cfg.color }]}>{cfg.label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 24,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 100,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
  },
});
