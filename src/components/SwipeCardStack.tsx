import React, { useCallback, useState, useEffect, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ViewStyle,
  Image,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing } from '../theme';
import {
  useSwipeEngine,
  SwipeDirection,
  SwipeAction,
} from '../hooks/useSwipeEngine';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SwipeCardItem {
  id: string;
  uri: string;
}

export interface SwipeCardStackProps {
  /** Array of items to display in the stack. */
  items: SwipeCardItem[];
  /** Index to start from (default 0). */
  startIndex?: number;
  /** Called when a card is swiped off-screen. */
  onSwiped?: (action: SwipeAction) => void;
  /** Called when the active card changes. */
  onCardChanged?: (index: number) => void;
  /** Render a custom overlay on the active card. Receives the current item. */
  renderOverlay?: (item: SwipeCardItem, index: number) => React.ReactNode;
  /** Show swipe direction indicator badges (default true). */
  showIndicators?: boolean;
  /** Container style for the stack area. */
  style?: ViewStyle;
  /** Style for the main card. */
  cardStyle?: ViewStyle;
  /** Aspect ratio for cards (default 3/4). */
  cardAspectRatio?: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const { width: SCREEN_W } = Dimensions.get('window');

export default function SwipeCardStack({
  items,
  startIndex = 0,
  onSwiped,
  onCardChanged,
  renderOverlay,
  showIndicators = true,
  style,
  cardStyle,
  cardAspectRatio = 3 / 4,
}: SwipeCardStackProps) {
  const [activeIdx, setActiveIdx] = useState(startIndex);

  const handleCardChanged = useCallback(
    (newIndex: number) => {
      setActiveIdx(newIndex);
      onCardChanged?.(newIndex);
    },
    [onCardChanged],
  );

  const engine = useSwipeEngine(
    {
      totalCards: items.length,
      startIndex,
    },
    {
      onSwiped,
      onCardChanged: handleCardChanged,
    },
  );

  // Build pan gesture using the engine callbacks
  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((e) => {
      engine.onGestureUpdate(e.translationX, e.translationY);
    })
    .onEnd((e) => {
      engine.onGestureEnd(
        e.translationX,
        e.translationY,
        e.velocityX,
        e.velocityY,
      );
    });

  const current = items[activeIdx];
  const next = items[activeIdx + 1];
  const third = items[activeIdx + 2];
  const isDeckEmpty = activeIdx >= items.length;

  // Prefetch upcoming images (3 ahead)
  useEffect(() => {
    for (let i = 1; i <= 4; i++) {
      const upcoming = items[activeIdx + i];
      if (upcoming) {
        Image.prefetch(upcoming.uri).catch(() => {});
      }
    }
  }, [activeIdx, items]);

  if (isDeckEmpty || !current) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.emptyState}>
          <MaterialIcons name="check-circle" size={48} color={colors.primary} />
          <Text style={styles.emptyTitle}>All done!</Text>
          <Text style={styles.emptySubtitle}>You've gone through all the photos</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {/* Third card (deepest in stack) */}
      {third && (
        <Animated.View
          style={[
            styles.stackCard,
            { aspectRatio: cardAspectRatio },
            engine.thirdCardStyle,
          ]}
        >
          <Image source={{ uri: third.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" key={third.id} />
        </Animated.View>
      )}

      {/* Second card (next up) */}
      {next && (
        <Animated.View
          style={[
            styles.stackCard,
            { aspectRatio: cardAspectRatio },
            engine.nextCardStyle,
          ]}
        >
          <Image source={{ uri: next.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" key={next.id} />
        </Animated.View>
      )}

      {/* Active card (swipeable) */}
      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.activeCard,
            { aspectRatio: cardAspectRatio },
            cardStyle,
            engine.activeCardStyle,
          ]}
        >
          <Image
            source={{ uri: current.uri }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            key={current.id}
          />

          {/* Swipe direction indicators */}
          {showIndicators && (
            <>
              {/* Left = Delete (red) */}
              <Animated.View
                style={[styles.indicator, styles.indicatorLeft, engine.leftIndicatorStyle]}
              >
                <View style={[styles.indicatorBadge, styles.indicatorBadgeDelete]}>
                  <MaterialIcons name="delete" size={32} color="#FFFFFF" />
                </View>
              </Animated.View>

              {/* Right = Keep (green) */}
              <Animated.View
                style={[styles.indicator, styles.indicatorRight, engine.rightIndicatorStyle]}
              >
                <View style={[styles.indicatorBadge, styles.indicatorBadgeKeep]}>
                  <MaterialIcons name="check" size={32} color="#FFFFFF" />
                </View>
              </Animated.View>

              {/* Down = Favorite (gold) */}
              <Animated.View
                style={[styles.indicator, styles.indicatorDown, engine.downIndicatorStyle]}
              >
                <View style={[styles.indicatorBadge, styles.indicatorBadgeFavorite]}>
                  <MaterialIcons name="favorite" size={32} color="#FFFFFF" />
                </View>
              </Animated.View>
            </>
          )}

          {/* Swipe direction color tints */}
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(220,53,69,1)' }, engine.leftTintStyle]}
            pointerEvents="none"
          />
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(40,167,69,1)' }, engine.rightTintStyle]}
            pointerEvents="none"
          />
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(201,181,156,1)' }, engine.downTintStyle]}
            pointerEvents="none"
          />

          {/* Gradient for overlay readability */}
          <LinearGradient
            colors={['rgba(0,0,0,0.35)', 'transparent', 'transparent', 'rgba(0,0,0,0.55)']}
            locations={[0, 0.25, 0.55, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          {/* Custom overlay content */}
          {renderOverlay?.(current, activeIdx)}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// Expose the engine's swipe function via a ref-compatible pattern
// Consumers can also use the hook directly for more control.
export { useSwipeEngine } from '../hooks/useSwipeEngine';
export type { SwipeDirection, SwipeAction } from '../hooks/useSwipeEngine';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackCard: {
    position: 'absolute',
    width: '85%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.primaryLight,
  },
  activeCard: {
    width: '92%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 12,
  },
  emptyState: {
    width: '85%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    fontWeight: '700',
    color: colors.primaryText,
    marginTop: 16,
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: colors.secondaryText,
    marginTop: 8,
    textAlign: 'center',
  },

  // Indicators
  indicator: {
    position: 'absolute',
    zIndex: 10,
  },
  indicatorLeft: {
    top: spacing.lg,
    right: spacing.lg,
  },
  indicatorRight: {
    top: spacing.lg,
    left: spacing.lg,
  },
  indicatorDown: {
    top: spacing.lg,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -28,
  },
  indicatorBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  indicatorBadgeDelete: {
    backgroundColor: 'rgba(220, 53, 69, 0.9)',
  },
  indicatorBadgeKeep: {
    backgroundColor: 'rgba(40, 167, 69, 0.9)',
  },
  indicatorBadgeFavorite: {
    backgroundColor: 'rgba(201, 181, 156, 0.95)',
  },
});
