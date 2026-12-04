// Written with the help of Claude
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

// Becomes true once the view has scrolled into the window, and stays true. Without IntersectionObserver (the phone
// apps, tests) the view counts as shown from the start.
export function useInView() {
  const ref = useRef<View>(null);
  const [inView, setInView] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    // On the web a View's ref is its DOM element.
    const node = ref.current as unknown as Element | null;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

// Slides up and fades in the first time it is scrolled into view.
export function Reveal({
  delay = 0,
  style,
  children,
}: {
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [ref, inView] = useInView();
  const reduceMotion = useReducedMotion();
  const shown = inView || reduceMotion;
  return (
    <View ref={ref} style={style}>
      <Animated.View
        style={{
          flexGrow: 1,
          opacity: shown ? 1 : 0,
          transform: [{ translateY: shown ? 0 : 32 }],
          transitionProperty: ['opacity', 'transform'],
          transitionDuration: 700,
          transitionDelay: delay,
          transitionTimingFunction: 'ease-out',
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}

type LoopProps = {
  // One full loop, in seconds.
  seconds: number;
  reverse?: boolean;
  children: ReactNode;
};

// An endless row or column: the content is drawn twice and moved by one copy, so the loop has no seam. Each copy must
// end with the gap that separates it from the next.
function Loop({ seconds, reverse, axis, children }: LoopProps & { axis: 'x' | 'y' }) {
  const reduceMotion = useReducedMotion();
  const move = (value: 0 | '-50%') => (axis === 'x' ? { translateX: value } : { translateY: value });
  const [from, to] = reverse ? [move('-50%'), move(0)] : [move(0), move('-50%')];
  return (
    <Animated.View
      style={{
        flexDirection: axis === 'x' ? 'row' : 'column',
        // A row is as wide as its content; a column as wide as its parent.
        alignSelf: axis === 'x' ? 'flex-start' : 'stretch',
        animationName: { from: { transform: [from] }, to: { transform: [to] } },
        animationDuration: `${seconds}s`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'linear',
        animationPlayState: reduceMotion ? 'paused' : 'running',
      }}
    >
      {children}
      {children}
    </Animated.View>
  );
}

export const Marquee = (props: LoopProps) => <Loop axis="x" {...props} />;
export const Conveyor = (props: LoopProps) => <Loop axis="y" {...props} />;

// Bobs up and down by `distance` px, e.g. a speech bubble over the hero.
export function Float({
  seconds = 4,
  delay = 0,
  distance = 10,
  children,
}: {
  seconds?: number;
  delay?: number;
  distance?: number;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View
      style={{
        animationName: {
          '0%': { transform: [{ translateY: 0 }] },
          '50%': { transform: [{ translateY: -distance }] },
          '100%': { transform: [{ translateY: 0 }] },
        },
        animationDuration: `${seconds}s`,
        animationDelay: `${delay}s`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'ease-in-out',
        animationPlayState: reduceMotion ? 'paused' : 'running',
      }}
    >
      {children}
    </Animated.View>
  );
}
