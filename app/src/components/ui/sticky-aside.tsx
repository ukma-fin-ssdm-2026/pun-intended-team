// Written with the help of Claude
import { useState, type ReactNode } from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { desktop } from '@/styles/tokens';

// The aside's distance from the top of the page while it sticks, and the room it keeps under itself.
const STICKY_TOP = 24;

// position: sticky is web-only CSS, which React Native's types do not list.
const sticky = { position: 'sticky', top: STICKY_TOP } as unknown as ViewStyle;

// The side column of a desktop detail page: it stays in view while the main column scrolls. One taller than the window
// scrolls with the page, so its bottom is never out of reach. Its parent must be as tall as the main column
// (DesktopSplit with align="stretch").
export function StickyAside({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { height } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState(0);
  const fits = contentHeight <= height - desktop.headerHeight - 2 * STICKY_TOP;

  return (
    <View onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)} style={[fits && sticky, style]}>
      {children}
    </View>
  );
}
