import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { SwipeCardStack, EmptyState, PermissionGate, SwipeToast } from '../components';
import type { SwipeCardItem } from '../components/SwipeCardStack';
import type { ToastType } from '../components/SwipeToast';
import { SwipeAction } from '../hooks/useSwipeEngine';
import { colors, spacing } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { useMediaStore } from '../store/mediaStore';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Favorites'>;

export default function FavoritesScreen() {
  const navigation = useNavigation<Nav>();
  const { assets, loading, hasPermission } = useMediaLibrary('recent', 200);
  const [activeIndex, setActiveIndex] = useState(0);
  const [toast, setToast] = useState<ToastType>(null);
  const { favorites, removeFavorite, markForDeletion } = useMediaStore();

  const favAssets = useMemo(
    () => assets.filter((a) => !!favorites[a.id]),
    [assets, favorites],
  );

  const items: SwipeCardItem[] = favAssets.map((a) => ({ id: a.id, uri: a.uri }));

  const handleSwiped = useCallback((action: SwipeAction) => {
    const asset = favAssets[action.index];
    if (!asset) return;
    if (action.direction === 'left') {
      markForDeletion(asset.id);
      setToast('delete');
    } else if (action.direction === 'down') {
      removeFavorite(asset.id);
      setToast('unfavorite');
    } else if (action.direction === 'right') {
      setToast('keep');
    }
  }, [favAssets, markForDeletion, removeFavorite]);

  const handleCardChanged = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  if (loading && assets.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!hasPermission) {
    return <PermissionGate />;
  }

  return (
    <View style={styles.container}>
      <SwipeToast type={toast} onDismiss={() => setToast(null)} />

      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primaryText} />
        </Pressable>
        <Text style={styles.headerTitle}>Favorites</Text>
        <View style={styles.headerBtn}>
          {favAssets.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{favAssets.length}</Text>
            </View>
          )}
        </View>
      </View>

      {items.length > 0 ? (
        <SwipeCardStack
          items={items}
          startIndex={0}
          onSwiped={handleSwiped}
          onCardChanged={handleCardChanged}
          showIndicators
          style={styles.stackArea}
          cardAspectRatio={3 / 4}
        />
      ) : (
        <EmptyState
          icon="favorite-border"
          title="No Favorites Yet"
          subtitle="Swipe down on photos you love to add them here."
          actionLabel="Browse Photos"
          onAction={() => navigation.navigate('RevisitMemories')}
        />
      )}

      {favAssets.length > 0 && (
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {activeIndex + 1} / {favAssets.length}
          </Text>
          <Text style={styles.hintText}>Swipe down to unfavorite</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xl + spacing.base,
    paddingBottom: spacing.sm,
    zIndex: 20,
  },
  headerBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryText,
    letterSpacing: -0.2,
  },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryText,
  },
  stackArea: { flex: 1, paddingHorizontal: spacing.base, paddingBottom: 60 },
  counter: {
    alignItems: 'center',
    paddingBottom: spacing.xl + spacing.base,
    gap: 4,
  },
  counterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: colors.secondaryText,
  },
  hintText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    fontWeight: '500',
    color: colors.border,
  },
});
