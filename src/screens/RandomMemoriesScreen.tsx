import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Image,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { SwipeCardStack, PermissionGate, SwipeToast } from '../components';
import type { SwipeCardItem } from '../components/SwipeCardStack';
import type { ToastType } from '../components/SwipeToast';
import { SwipeAction } from '../hooks/useSwipeEngine';
import { colors, typography, spacing } from '../theme';
import { useMediaLibrary } from '../hooks/useMediaLibrary';
import { formatDate } from '../services/mediaService';
import { useMediaStore } from '../store/mediaStore';

const { width: SCREEN_W } = Dimensions.get('window');

export default function RandomMemoriesScreen() {
  const navigation = useNavigation();
  const { assets, loading, hasPermission, refresh } = useMediaLibrary('random', 20);
  const [activeIndex, setActiveIndex] = useState(0);
  const [toast, setToast] = useState<ToastType>(null);
  const { toggleFavorite, markForDeletion, isFavorite } = useMediaStore();

  const items: SwipeCardItem[] = assets.map((a) => ({ id: a.id, uri: a.uri }));
  const current = assets[activeIndex];

  const shuffleNew = useCallback(async () => {
    setActiveIndex(0);
    await refresh();
  }, [refresh]);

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

      {/* Blurred background */}
      {current && (
        <Image
          source={{ uri: current.uri }}
          style={styles.bgImage}
          blurRadius={30}
          resizeMode="cover"
        />
      )}
      <LinearGradient
        colors={['rgba(249,248,246,0.2)', 'transparent', 'rgba(249,248,246,1)']}
        locations={[0, 0.3, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.headerButton} onPress={() => navigation.goBack()}>
          <MaterialIcons name="close" size={24} color={colors.primaryText} />
        </Pressable>
        <Pressable style={styles.headerButton} onPress={() => {}}>
          <MaterialIcons name="share" size={24} color={colors.primaryText} />
        </Pressable>
      </View>

      {/* Card stack + metadata */}
      <View style={styles.content}>
        {items.length > 0 ? (
          <SwipeCardStack
            items={items}
            startIndex={0}
            onSwiped={handleSwiped}
            onCardChanged={handleCardChanged}
            showIndicators
            cardAspectRatio={4 / 5}
            style={styles.stackArea}
            cardStyle={styles.randomCard}
          />
        ) : (
          <Text style={typography.body}>No photos found</Text>
        )}

        {/* Text metadata below card */}
        {current && (
          <View style={styles.meta}>
            <Text style={styles.rememberText}>Remember this?</Text>
            <View style={styles.metaRow}>
              <MaterialIcons name="location-on" size={14} color={colors.secondaryText} />
              <Text style={styles.metaDetail}>
                {formatDate(current.creationTime)}
                {current.location
                  ? ` · ${current.location.latitude.toFixed(1)}°, ${current.location.longitude.toFixed(1)}°`
                  : ''}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <Pressable style={styles.exploreCta} onPress={shuffleNew}>
          <Text style={styles.exploreText}>Explore More</Text>
          <MaterialIcons name="auto-awesome" size={20} color={colors.primaryText} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.4,
    transform: [{ scale: 1.1 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xl + spacing.base,
    paddingBottom: spacing.sm,
    zIndex: 10,
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  stackArea: {
    flex: 1,
    width: '100%',
    maxWidth: 380,
  },
  randomCard: {
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  meta: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.base,
  },
  rememberText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 36,
    fontWeight: '700',
    color: colors.primaryText,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaDetail: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    fontWeight: '500',
    color: colors.secondaryText,
  },
  footer: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.xl + spacing.base,
    alignItems: 'center',
  },
  exploreCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 28,
    height: 56,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    minWidth: 200,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  exploreText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryText,
  },
});
