import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { SwipeCardStack, SwipeToast } from '../components';
import type { ToastType } from '../components/SwipeToast';
import { useSwipeEngine, SwipeAction } from '../hooks/useSwipeEngine';
import { colors, spacing } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { formatDate, getTimeAgo } from '../services/mediaService';
import type { SwipeCardItem } from '../components/SwipeCardStack';
import { useMediaStore } from '../store/mediaStore';

type Route = RouteProp<RootStackParamList, 'ImmersiveMemories'>;

export default function ImmersiveMemoriesScreen() {
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const { assets, startIndex } = route.params;
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [toast, setToast] = useState<ToastType>(null);
  const { toggleFavorite, markForDeletion, isFavorite } = useMediaStore();

  const items: SwipeCardItem[] = assets.map((a) => ({ id: a.id, uri: a.uri }));

  const handleSwiped = useCallback((action: SwipeAction) => {
    const asset = assets[action.index];
    if (!asset) return;
    if (action.direction === 'left') {
      markForDeletion(asset.id);
      setToast('delete');
    } else if (action.direction === 'down') {
      const wasFav = isFavorite(asset.id);
      toggleFavorite(asset.id);
      setToast(wasFav ? 'unfavorite' : 'favorite');
    } else if (action.direction === 'right') {
      setToast('keep');
    }
  }, [assets, markForDeletion, toggleFavorite, isFavorite]);

  const handleCardChanged = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  // Engine for programmatic swipes from action buttons
  const engine = useSwipeEngine(
    { totalCards: items.length, startIndex },
    { onSwiped: handleSwiped, onCardChanged: handleCardChanged },
  );

  const renderOverlay = useCallback(
    (_item: SwipeCardItem, index: number) => {
      const asset = assets[index];
      if (!asset) return null;
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.cardTopLabel}>
            <Text style={styles.timeAgoText}>{getTimeAgo(asset.creationTime)}</Text>
          </View>
          <View style={styles.cardBottomMeta}>
            <Text style={styles.metaDate}>{formatDate(asset.creationTime)}</Text>
            <Text style={styles.metaTitle} numberOfLines={2}>
              {asset.filename.replace(/\.[^/.]+$/, '')}
            </Text>
            {asset.location && (
              <View style={styles.metaLocation}>
                <MaterialIcons name="location-on" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.metaLocationText}>
                  {asset.location.latitude.toFixed(2)}, {asset.location.longitude.toFixed(2)}
                </Text>
              </View>
            )}
          </View>
        </View>
      );
    },
    [assets],
  );

  return (
    <View style={styles.container}>
      <SwipeToast type={toast} onDismiss={() => setToast(null)} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primaryText} />
        </Pressable>
        <Text style={styles.headerTitle}>Memories</Text>
        <Pressable style={styles.headerBtn} onPress={() => {}}>
          <MaterialIcons name="more-vert" size={24} color={colors.primaryText} />
        </Pressable>
      </View>

      {/* Card Stack */}
      <SwipeCardStack
        items={items}
        startIndex={startIndex}
        onSwiped={handleSwiped}
        onCardChanged={handleCardChanged}
        renderOverlay={renderOverlay}
        showIndicators
        style={styles.stackArea}
        cardAspectRatio={3 / 4}
      />

      {/* Floating Action Bar */}
      <View style={styles.actionBar}>
        <Pressable style={styles.actionButton} onPress={() => engine.swipe('left')}>
          <View style={styles.actionCircle}>
            <MaterialIcons name="delete" size={24} color={colors.secondaryText} />
          </View>
          <Text style={styles.actionLabel}>Delete</Text>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={() => engine.swipe('down')}>
          <View style={styles.actionCirclePrimary}>
            <MaterialIcons name="favorite" size={32} color={colors.primaryText} />
          </View>
          <Text style={[styles.actionLabel, { color: colors.primary }]}>Favorite</Text>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={() => engine.swipe('right')}>
          <View style={styles.actionCircle}>
            <MaterialIcons name="archive" size={24} color={colors.secondaryText} />
          </View>
          <Text style={styles.actionLabel}>Keep</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  stackArea: { flex: 1, paddingHorizontal: spacing.base, paddingBottom: 110 },

  // Card overlay
  cardTopLabel: { position: 'absolute', top: spacing.lg, left: spacing.lg },
  timeAgoText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  cardBottomMeta: { position: 'absolute', bottom: spacing.xl, left: spacing.xl, right: spacing.xl },
  metaDate: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: spacing.xs,
  },
  metaTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    fontWeight: '700',
    color: colors.white,
    lineHeight: 34,
  },
  metaLocation: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.xs },
  metaLocationText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
  },

  // Action bar
  actionBar: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 40,
    zIndex: 30,
  },
  actionButton: { alignItems: 'center', gap: 4 },
  actionCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(249,248,246,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  actionCirclePrimary: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  actionLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: -0.3,
  },
});
