// Written with the help of Claude
// AI Usage: the shared frames of the desktop pages: one container width, and a main column with a side column; reviewed
// by Viktoriia Baran.
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { desktop } from '@/styles/tokens';

// The header's own side padding, so the content lines up with the logo on a narrow window.
export const PAGE_GUTTER = 48;
export const ASIDE_WIDTH = 384;
export const COLUMN_GAP = 24;

// Every desktop page's content: at most 1200 px wide, centered, at least the gutter from the window's edges.
export function DesktopContainer({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth: desktop.contentWidth + 2 * PAGE_GUTTER,
          paddingHorizontal: PAGE_GUTTER,
          alignSelf: 'center',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const alignments = { start: 'items-start', center: 'items-center', stretch: 'flex-1 items-stretch' };

// A detail page: the main column takes the room the side column leaves. `stretch` makes both columns as tall as the
// room the page leaves them.
export function DesktopSplit({
  main,
  aside,
  align = 'start',
}: {
  main: ReactNode;
  aside: ReactNode;
  align?: keyof typeof alignments;
}) {
  return (
    <View className={`flex-row ${alignments[align]}`} style={{ gap: COLUMN_GAP }}>
      <View className="min-w-0 flex-1">{main}</View>
      <View style={{ width: ASIDE_WIDTH }}>{aside}</View>
    </View>
  );
}
