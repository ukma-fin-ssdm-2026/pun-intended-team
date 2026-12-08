// Written with the help of Claude
import MaskedView from '@react-native-masked-view/masked-view';
import type { ReactNode } from 'react';
import { StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedProps, useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { cometBlurPath } from '@/pictures/comet-blur';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// An empty path: the mask hides everything.
const NOTHING = 'M0 0';

/**
 * Shows `children`, a blurred copy of a cover, only where the comets of `cometBlurPath` have flown for the current
 * `pull`, the distance the page is pulled past its top. Fills its parent; iOS only, as the pull is.
 */
export function CometBlur({ pull, children }: { pull: SharedValue<number>; children: ReactNode }) {
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const onLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    width.value = nativeEvent.layout.width;
    height.value = nativeEvent.layout.height;
  };
  const d = useDerivedValue(() => (pull.value < 1 ? NOTHING : cometBlurPath(pull.value, width.value, height.value)));
  // The shape, then two wider strokes of its outline, fainter, so the blur fades out over its edge instead of ending
  // in a hard line.
  const fill = useAnimatedProps(() => ({ d: d.value }));
  const innerEdge = useAnimatedProps(() => ({ d: d.value }));
  const outerEdge = useAnimatedProps(() => ({ d: d.value }));

  return (
    <MaskedView
      style={StyleSheet.absoluteFill}
      onLayout={onLayout}
      maskElement={
        <Svg style={StyleSheet.absoluteFill}>
          <AnimatedPath animatedProps={outerEdge} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={16} />
          <AnimatedPath animatedProps={innerEdge} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={8} />
          <AnimatedPath animatedProps={fill} fill="#000" fillRule="nonzero" />
        </Svg>
      }
    >
      {children}
    </MaskedView>
  );
}
