import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { SwipeCardStack, PermissionGate, EmptyState, SwipeToast } from '../components';
import type { SwipeCardItem } from '../components/SwipeCardStack';
import type { ToastType } from '../components/SwipeToast';
import { SwipeAction } from '../hooks/useSwipeEngine';
import { colors, spacing } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { formatDate, getTimeAgo } from '../services/mediaService';
import { useMediaStore } from '../store/mediaStore';

type Route = RouteProp<RootStackParamList, 'FolderDetail'>;

export default function FolderDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const { albumName, albumId } = route.params;
  const { assets, loading, hasPermission, hasMore, loadMore, trimAround, trimmedFront } = useMediaLibrary({
    mode: 'album',
    albumName,
    pageSize: 50,
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const [toast, setToast] = useState<ToastType>(null);
  const { toggleFavorite, markForDeletion, isFavorite } = useMediaStore();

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
      if (index >= assets.length - 5 && hasMore) {
        loadMore();
      }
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
        <Text style={styles.headerTitle} numberOfLines={1}>{albumName}</Text>
        <Pressable style={styles.headerBtn} onPress={() => {}}>
          <MaterialIcons name="more-vert" size={24} color={colors.primaryText} />
        </Pressable>
      </View>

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
          icon="folder-open"
          title="Empty Folder"
          subtitle="This folder doesn't have any photos yet."
        />
      )}

      {/* Counter */}
      {assets.length > 0 && (
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {activeIndex + 1} / {assets.length}
          </Text>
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
    flex: 1,
    textAlign: 'center',
  },
  stackArea: { flex: 1, paddingHorizontal: spacing.base, paddingBottom: 60 },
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
});
