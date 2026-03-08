import { useCallback, useRef } from 'react';
import { Dimensions } from 'react-native';
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
  Easing,
  SharedValue,
} from 'react-native-reanimated';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SwipeDirection = 'left' | 'right' | 'down' | 'none';

export interface SwipeAction {
  direction: SwipeDirection;
  index: number;
}

export interface SwipeEngineCallbacks {
  /** Called when a card is swiped off-screen. */
  onSwiped?: (action: SwipeAction) => void;
  /** Called after the advance animation completes and the next card is active. */
  onCardChanged?: (newIndex: number) => void;
}

export interface SwipeEngineConfig {
  /** Total number of items in the deck. */
  totalCards: number;
  /** Starting index (default 0). */
  startIndex?: number;
  /** Horizontal distance to trigger a swipe (default 25% of screen width). */
  horizontalThreshold?: number;
  /** Vertical distance to trigger a downward swipe (default 20% of screen height). */
  verticalThreshold?: number;
  /** Max tilt in degrees while dragging (default 12). */
  maxRotation?: number;
  /** Duration of the exit animation in ms (default 300). */
  exitDuration?: number;
}

export interface SwipeEngine {
  // ---- Shared values for gesture handler ----
  translateX: SharedValue<number>;
  translateY: SharedValue<number>;

  // ---- Animated styles ----
  /** Style for the top (active) card — applies translation + rotation. */
  activeCardStyle: ReturnType<typeof useAnimatedStyle>;
  /** Style for the first background card (peek animation). */
  nextCardStyle: ReturnType<typeof useAnimatedStyle>;
  /** Style for the second background card (deeper in stack). */
  thirdCardStyle: ReturnType<typeof useAnimatedStyle>;
  /** Animated opacity for the "swipe left" indicator overlay. */
  leftIndicatorStyle: ReturnType<typeof useAnimatedStyle>;
  /** Animated opacity for the "swipe right" indicator overlay. */
  rightIndicatorStyle: ReturnType<typeof useAnimatedStyle>;
  /** Animated opacity for the "swipe down" indicator overlay. */
  downIndicatorStyle: ReturnType<typeof useAnimatedStyle>;
  /** Color tint styles for swipe feedback. */
  leftTintStyle: ReturnType<typeof useAnimatedStyle>;
  rightTintStyle: ReturnType<typeof useAnimatedStyle>;
  downTintStyle: ReturnType<typeof useAnimatedStyle>;

  // ---- Imperative API ----
  /** Call from Pan gesture onUpdate. */
  onGestureUpdate: (translationX: number, translationY: number) => void;
  /** Call from Pan gesture onEnd. */
  onGestureEnd: (translationX: number, translationY: number, velocityX: number, velocityY: number) => void;
  /** Programmatically swipe in a direction (for button taps). */
  swipe: (direction: SwipeDirection) => void;

  // ---- State ----
  currentIndex: SharedValue<number>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const SPRING_CONFIG = { damping: 20, stiffness: 120, mass: 0.6 };

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useSwipeEngine(
  config: SwipeEngineConfig,
  callbacks: SwipeEngineCallbacks = {},
): SwipeEngine {
  const {
    totalCards,
    startIndex = 0,
    horizontalThreshold = SCREEN_W * 0.25,
    verticalThreshold = SCREEN_H * 0.2,
    maxRotation = 12,
    exitDuration = 350,
  } = config;

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const currentIndex = useSharedValue(startIndex);

  // Guard against double-firing during exit animation
  const animatingRef = useRef(false);

  // ---- Helpers (JS thread) ----

  const handleSwiped = useCallback(
    (direction: SwipeDirection) => {
      const idx = currentIndex.value;
      callbacks.onSwiped?.({ direction, index: idx });
      const nextIdx = idx + 1;
      currentIndex.value = nextIdx;
      callbacks.onCardChanged?.(nextIdx);
      animatingRef.current = false;
    },
    [callbacks, currentIndex],
  );

  const resetPosition = useCallback(() => {
    animatingRef.current = false;
  }, []);

  // ---- Animated styles ----

  const activeCardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-SCREEN_W, 0, SCREEN_W],
      [-maxRotation, 0, maxRotation],
      Extrapolation.CLAMP,
    );
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
      ],
    };
  });

  const nextCardStyle = useAnimatedStyle(() => {
    const drag = Math.sqrt(
      translateX.value * translateX.value + translateY.value * translateY.value,
    );
    const progress = interpolate(
      drag,
      [0, horizontalThreshold * 1.5],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      transform: [
        { scale: interpolate(progress, [0, 1], [0.92, 1], Extrapolation.CLAMP) },
        { translateY: interpolate(progress, [0, 1], [14, 0], Extrapolation.CLAMP) },
        { rotate: '2deg' },
      ],
      opacity: interpolate(progress, [0, 1], [0.6, 1], Extrapolation.CLAMP),
    };
  });

  const thirdCardStyle = useAnimatedStyle(() => {
    const drag = Math.sqrt(
      translateX.value * translateX.value + translateY.value * translateY.value,
    );
    const progress = interpolate(
      drag,
      [0, horizontalThreshold * 1.5],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      transform: [
        { scale: interpolate(progress, [0, 1], [0.85, 0.92], Extrapolation.CLAMP) },
        { translateY: interpolate(progress, [0, 1], [28, 14], Extrapolation.CLAMP) },
        { rotate: '-3deg' },
      ],
      opacity: interpolate(progress, [0, 1], [0.35, 0.6], Extrapolation.CLAMP),
    };
  });

  // Color tint overlays on the active card during drag
  const leftTintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-horizontalThreshold, -horizontalThreshold * 0.3, 0],
      [0.25, 0, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const rightTintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, horizontalThreshold * 0.3, horizontalThreshold],
      [0, 0, 0.25],
      Extrapolation.CLAMP,
    ),
  }));

  const downTintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, verticalThreshold * 0.3, verticalThreshold],
      [0, 0, 0.25],
      Extrapolation.CLAMP,
    ),
  }));

  // Direction indicator overlays
  const leftIndicatorStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-horizontalThreshold, -horizontalThreshold * 0.4, 0],
      [1, 0, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const rightIndicatorStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, horizontalThreshold * 0.4, horizontalThreshold],
      [0, 0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const downIndicatorStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, verticalThreshold * 0.4, verticalThreshold],
      [0, 0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  // ---- Gesture callbacks (worklet-safe via runOnJS) ----

  const onGestureUpdate = useCallback(
    (tx: number, ty: number) => {
      if (animatingRef.current) return;
      translateX.value = tx;
      translateY.value = ty;
    },
    [translateX, translateY],
  );

  const animateExit = useCallback(
    (direction: SwipeDirection) => {
      if (animatingRef.current) return;
      animatingRef.current = true;

      const timingCfg = { duration: exitDuration, easing: Easing.out(Easing.cubic) };

      if (direction === 'left') {
        translateX.value = withTiming(-SCREEN_W * 1.5, timingCfg, () => {
          runOnJS(handleSwiped)('left');
          translateX.value = 0;
          translateY.value = 0;
        });
      } else if (direction === 'right') {
        translateX.value = withTiming(SCREEN_W * 1.5, timingCfg, () => {
          runOnJS(handleSwiped)('right');
          translateX.value = 0;
          translateY.value = 0;
        });
      } else if (direction === 'down') {
        translateY.value = withTiming(SCREEN_H, timingCfg, () => {
          runOnJS(handleSwiped)('down');
          translateX.value = 0;
          translateY.value = 0;
        });
      }
    },
    [translateX, translateY, exitDuration, handleSwiped],
  );

  const onGestureEnd = useCallback(
    (tx: number, ty: number, vx: number, vy: number) => {
      if (animatingRef.current) return;
      // Determine dominant axis
      const absX = Math.abs(tx);
      const absY = Math.abs(ty);

      // Downward swipe takes priority when vertical displacement is dominant
      if (ty > verticalThreshold && absY > absX * 0.6) {
        animateExit('down');
        return;
      }
      if (tx < -horizontalThreshold || (vx < -800 && absX > 40)) {
        animateExit('left');
        return;
      }
      if (tx > horizontalThreshold || (vx > 800 && absX > 40)) {
        animateExit('right');
        return;
      }

      // Snap back
      translateX.value = withSpring(0, SPRING_CONFIG, () => {
        runOnJS(resetPosition)();
      });
      translateY.value = withSpring(0, SPRING_CONFIG);
    },
    [translateX, translateY, horizontalThreshold, verticalThreshold, animateExit, resetPosition],
  );

  const swipe = useCallback(
    (direction: SwipeDirection) => {
      if (direction === 'none') return;
      animateExit(direction);
    },
    [animateExit],
  );

  return {
    translateX,
    translateY,
    activeCardStyle,
    nextCardStyle,
    thirdCardStyle,
    leftIndicatorStyle,
    rightIndicatorStyle,
    downIndicatorStyle,
    leftTintStyle,
    rightTintStyle,
    downTintStyle,
    onGestureUpdate,
    onGestureEnd,
    swipe,
    currentIndex,
  };
}
