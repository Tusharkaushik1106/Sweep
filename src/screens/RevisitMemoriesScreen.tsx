import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';
import { SwipeCardStack, PermissionGate, SwipeToast, EmptyState } from '../components';
import type { SwipeCardItem } from '../components/SwipeCardStack';
import type { ToastType } from '../components/SwipeToast';
import { SwipeAction } from '../hooks/useSwipeEngine';
import { colors, typography, spacing } from '../theme';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { formatDate, getTimeAgo } from '../services/mediaService';
import { useMediaStore } from '../store/mediaStore';

type Nav = NativeStackNavigationProp<RootStackParamList, 'RevisitMemories'>;

export default function RevisitMemoriesScreen() {
  const navigation = useNavigation<Nav>();
  const { assets, loading, hasPermission, hasMore, loadMore, trimAround, trimmedFront } = useMediaLibrary('recent', 50);
  const [activeIndex, setActiveIndex] = useState(0);
  const [toast, setToast] = useState<ToastType>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const { toggleFavorite, markForDeletion, isFavorite, getDeletionQueue } = useMediaStore();

  const items: SwipeCardItem[] = assets.map((a) => ({ id: a.id, uri: a.uri }));
  const current = assets[activeIndex];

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

  const handleCardChanged = useCallback(
    (index: number) => {
      setActiveIndex(index);
      // Load more when nearing the end
      if (index >= assets.length - 5 && hasMore) {
        loadMore();
      }
      // Trim old assets to cap memory
      trimAround(index + trimmedFront);
    },
    [assets.length, hasMore, loadMore, trimAround, trimmedFront],
  );

  const renderOverlay = useCallback(
    (_item: SwipeCardItem, index: number) => {
      const asset = assets[index];
      if (!asset) return null;
      return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.overlayTop}>
            <Text style={styles.timeAgoText}>{getTimeAgo(asset.creationTime)}</Text>
          </View>
          <View style={styles.overlayBottom}>
            <Text style={styles.overlayDate}>{formatDate(asset.creationTime)}</Text>
            <Text style={styles.overlayTitle} numberOfLines={2}>
              {asset.filename.replace(/\.[^/.]+$/, '')}
            </Text>
            {asset.location && (
              <View style={styles.overlayLocation}>
                <MaterialIcons name="location-on" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.overlayLocationText}>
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

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primaryText} />
        </Pressable>
        <Text style={styles.headerTitle}>Revisit Memories</Text>
        <Pressable style={styles.headerBtn} onPress={() => setMenuVisible(true)}>
          <MaterialIcons name="more-vert" size={24} color={colors.primaryText} />
        </Pressable>
      </View>

      {/* Menu modal */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <Pressable style={styles.menuOverlay} onPress={() => setMenuVisible(false)}>
          <View style={styles.menuBox}>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                navigation.navigate('DeletionReview');
              }}
            >
              <MaterialIcons name="delete-sweep" size={22} color={colors.primaryText} />
              <Text style={styles.menuItemText}>
                Review Deletions ({getDeletionQueue().length})
              </Text>
            </Pressable>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                navigation.navigate('Favorites');
              }}
            >
              <MaterialIcons name="favorite" size={22} color={colors.primaryText} />
              <Text style={styles.menuItemText}>Favorites</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Date label */}
      {current && (
        <View style={styles.dateLabel}>
          <Text style={styles.dateLabelText}>{formatDate(current.creationTime)}</Text>
        </View>
      )}

      {/* Card Stack */}
      {items.length > 0 ? (
        <SwipeCardStack
          items={items}
          startIndex={0}
          onSwiped={handleSwiped}
          onCardChanged={handleCardChanged}
          renderOverlay={renderOverlay}
          showIndicators
          style={styles.stackArea}
          cardAspectRatio={3 / 4}
        />
      ) : (
        <EmptyState
          icon="photo-library"
          title="No Photos Yet"
          subtitle="Your photo library is empty. Take some photos to get started!"
        />
      )}

      {/* Counter */}
      {assets.length > 0 && (
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {activeIndex + 1} / {assets.length}{hasMore ? '+' : ''}
          </Text>
          {loading && assets.length > 0 && (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 4 }} />
          )}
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
  dateLabel: {
    alignItems: 'center',
    paddingBottom: spacing.sm,
  },
  dateLabelText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: colors.secondaryText,
  },
  stackArea: { flex: 1, paddingHorizontal: spacing.base, paddingBottom: 60 },

  // Card overlay
  overlayTop: { position: 'absolute', top: spacing.lg, left: spacing.lg },
  timeAgoText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  overlayBottom: { position: 'absolute', bottom: spacing.xl, left: spacing.xl, right: spacing.xl },
  overlayDate: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: spacing.xs,
  },
  overlayTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    fontWeight: '700',
    color: colors.white,
    lineHeight: 34,
  },
  overlayLocation: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.xs },
  overlayLocationText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
  },

  // Counter
  counter: {
    alignItems: 'center',
    paddingBottom: spacing.xl + spacing.base,
  },
  counterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: colors.secondaryText,
  },

  // Menu
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 90,
    paddingRight: spacing.base,
  },
  menuBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.primaryText,
  },
});
