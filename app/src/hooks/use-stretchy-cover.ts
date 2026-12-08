// Written with the help of Claude
import { Platform } from 'react-native';
import { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

// The blurred copy's radius on screen, in px: strong enough to leave only blobs of colour.
export const COVER_BLUR = 40;

/**
 * Enlarges a page's cover by the distance an iOS scroll view is pulled past its top, so the bounce shows more of the
 * cover instead of the background. `anchor` is the edge that stays put: `bottom` for a cover inside the scroll view,
 * which grows up to the top of the screen; `top` for a fixed cover behind it, which grows down to meet the content.
 * Put `onScroll` on an Animated.ScrollView, `style` on the cover's view, `height` high, and `pull` on the `CometBlur`
 * over it, drawn only when `blurs` is set.
 */
export function useStretchyCover(height: number, anchor: 'top' | 'bottom') {
  const pull = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    pull.value = Math.max(-event.contentOffset.y, 0);
  });
  // A scale rather than a taller view, so the picture zooms without a layout on every frame.
  const style = useAnimatedStyle(() => ({
    transformOrigin: anchor,
    transform: [{ scale: 1 + pull.value / height }],
  }));
  // Android stretches the content itself and the web does not bounce, so the cover never grows there.
  return { onScroll, style, pull, blurs: Platform.OS === 'ios' };
}
