// Written with the help of Claude
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { colors } from '@/styles/tokens';

// The stars of the matching screens: "Іконка / Метч (орбіта)" of the "Знайти метч" button drawn large, the user's
// interests on an orbit around it, and a sky of specks with a falling star now and then.
//
// Every motion here is a function of the wall clock, not of when a screen opened, so the instant-match check and the
// search screen after it show the same frame at the same moment and the one can dissolve into the other.

const TURN = 2 * Math.PI;
// A whole number of every period below, so nothing jumps when the clock wraps.
const CLOCK_MS = 1_800_000;
const SPIN_MS = 2000;
const TILT_MS = 12000;
const AXIS_MS = 30000;
const CHIPS_MS = 36000;
const FALL_EVERY_MS = 6000;
const FALL_MS = 800;
// On the search screen the stars go round slower, and their orbit wanders: it leans, flattens and widens.
const SLOW_SPIN_MS = 5000;
const WANDER_MS = [20000, 36000, 45000];

// The icon's two stars sit opposite each other on one circle, each leading a tail that thins and fades behind it; its
// stars are 6.4 and 5.2 px on a 24 px icon.
export const STAR_ORBIT = 72;
const STAR_SIZES = [17, 14];
const TAIL_DEG = 150;
const TAIL_SEGMENTS = 30;
const TAIL_WIDTH = 7;
// Room for the icon's circle and for the search screen's two orbits.
export const STARS_BOX = 240;
// Where the first star is at the clock's zero, as on the icon.
const STAR_START = (-50 * Math.PI) / 180;
// The circle leans back and forth and its axis sways, so the two stars pass in front of and behind each other.
const AXIS_BASE = (-30 * Math.PI) / 180;
const AXIS_SWAY = 0.45;

// The interests' orbit: a tall flat ellipse while the check runs, a tilted ring around the stars on the search screen.
const FLAT_ORBIT = { x: 128, y: 150 };
const RING_ORBIT = { x: 128, y: 58 };
export const FLAT_ORBIT_REACH = FLAT_ORBIT.y;
const CHIP_SLOT = 140;
export const CHIP_HEIGHT = 28;
export const MAX_CHIPS = 6;

export const HALO_RADIUS = 160;
// The square the search screen keeps for its stars; the ring of interests reaches past its sides.
export const ORBIT_SLOT = 200;
// How far down the sky goes; a shorter view shows its top part.
const SKY_HEIGHT = 900;
const SPECKS = 22;

const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);

const mix = (from: number, to: number, progress: number) => {
  'worklet';
  return from + (to - from) * progress;
};

// Repeatable "random" numbers in [0, 1), so a speck or a falling star is in the same place on both screens.
const noise = (seed: number) => {
  'worklet';
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

// How far, in radians, a star has gone past `angle`.
const past = (star: number, angle: number) => {
  'worklet';
  return (((star - angle) % TURN) + TURN) % TURN;
};

type Orbit = { spin: number; tilt: number; axis: number; reach: number };

// The same angle in (−π, π].
const shortest = (angle: number) => {
  'worklet';
  const turned = ((angle % TURN) + TURN) % TURN;
  return turned > Math.PI ? turned - TURN : turned;
};

// How far the slow stars have fallen behind the quick ones by `time`.
const lagAt = (time: number) => {
  'worklet';
  return TURN * (time / SLOW_SPIN_MS - time / SPIN_MS);
};

/**
 * The orbit at `time`. `settle` 0 is the icon's, as quick as on the button; 1 is the search screen's, slower and
 * wandering. `settledFrom` is when `settle` left 0: from there the stars slow down without a jump and end up in step
 * with the search screen's, give or take whole turns.
 */
const orbitAt = (time: number, extraSpin: number, settle: number, settledFrom: number): Orbit => {
  'worklet';
  const wander0 = Math.sin((time / WANDER_MS[0]) * TURN);
  const wander1 = Math.sin((time / WANDER_MS[1]) * TURN);
  const wander2 = Math.sin((time / WANDER_MS[2]) * TURN);
  const lag = lagAt(time) - lagAt(settledFrom) + shortest(lagAt(settledFrom));
  return {
    spin: STAR_START + (time / SPIN_MS) * TURN + extraSpin + settle * lag,
    tilt: mix(0.7 + 0.3 * Math.cos((time / TILT_MS) * TURN), 0.65 + 0.18 * wander0 + 0.1 * wander1, settle),
    axis: AXIS_BASE + mix(AXIS_SWAY * Math.sin((time / AXIS_MS) * TURN), 0.55 * wander2 + 0.2 * wander0, settle),
    reach: 1 + settle * 0.08 * wander1,
  };
};

// A star at `angle` on the circle, as seen on the screen: where it is, and how near (1) or far (−1) it is.
const starAt = (orbit: Orbit, angle: number) => {
  'worklet';
  const x = STAR_ORBIT * orbit.reach * Math.cos(angle);
  const y = STAR_ORBIT * orbit.reach * Math.sin(angle) * orbit.tilt;
  return {
    x: x * Math.cos(orbit.axis) - y * Math.sin(orbit.axis),
    y: x * Math.sin(orbit.axis) + y * Math.cos(orbit.axis),
    near: Math.sin(angle) * (1 - orbit.tilt) * 2.5,
  };
};

/**
 * The wall clock in milliseconds, kept on the UI thread. It stands still with reduced motion and while its screen is
 * covered by another, so a screen left under the stack costs nothing.
 */
export function useStarClock() {
  const reduceMotion = useReducedMotion();
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(Date.now() % CLOCK_MS);
  }, [time]);
  const clock = useFrameCallback(() => {
    time.set(Date.now() % CLOCK_MS);
  }, false);
  const { setActive } = clock;
  useFocusEffect(
    useCallback(() => {
      setActive(!reduceMotion);
      return () => setActive(false);
    }, [reduceMotion, setActive]),
  );
  return time;
}

type CenteredProps = {
  // The point the child is centred on, in its parent.
  cx: number;
  cy: number;
  size: number;
  style?: ComponentProps<typeof Animated.View>['style'];
  children?: ReactNode;
};

/** Centres a square child on a point, so it turns and scales around that point. */
export function Centered({ cx, cy, size, style, children }: CenteredProps) {
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: cx - size / 2,
          top: cy - size / 2,
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          transformOrigin: 'center',
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const tailSegments = [0, Math.PI].flatMap((head) =>
  Array.from({ length: TAIL_SEGMENTS }, (_, index) => {
    const step = ((TAIL_DEG / TAIL_SEGMENTS) * Math.PI) / 180;
    const point = (angle: number) =>
      `${STARS_BOX / 2 + STAR_ORBIT * Math.cos(angle)} ${STARS_BOX / 2 + STAR_ORBIT * Math.sin(angle)}`;
    const left = 1 - index / TAIL_SEGMENTS;
    return {
      key: `${head}-${index}`,
      d: `M ${point(head - (index + 1) * step)} A ${STAR_ORBIT} ${STAR_ORBIT} 0 0 1 ${point(head - index * step)}`,
      width: TAIL_WIDTH * left ** 0.8,
      opacity: 0.85 * left ** 1.4,
    };
  }),
);

type HeadProps = {
  index: number;
  time: SharedValue<number>;
  extraSpin: SharedValue<number>;
  settle: SharedValue<number>;
  settledFrom: SharedValue<number>;
};

function Head({ index, time, extraSpin, settle, settledFrom }: HeadProps) {
  const size = STAR_SIZES[index];
  const style = useAnimatedStyle(() => {
    const orbit = orbitAt(time.value, extraSpin.value, settle.value, settledFrom.value);
    const star = starAt(orbit, orbit.spin + index * Math.PI);
    return {
      opacity: 0.8 + 0.2 * star.near,
      transform: [{ translateX: star.x }, { translateY: star.y }, { scale: 1 + 0.22 * star.near }],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: STARS_BOX / 2 - size / 2,
          top: STARS_BOX / 2 - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.text['on-dark'],
          boxShadow: '0px 0px 14px rgba(255, 255, 255, 0.9), 0px 0px 32px rgba(255, 200, 190, 0.6)',
        },
        style,
      ]}
    />
  );
}

type StarOrbitProps = {
  time: SharedValue<number>;
  // Added to the turn, e.g. for the spiral of the instant match.
  extraSpin?: SharedValue<number>;
  // 0: as quick as on the icon; 1: slower, on a wandering orbit, as on the search screen.
  settle?: SharedValue<number>;
};

/** The two stars with their tails, STARS_BOX square. */
export function StarOrbit({ time, extraSpin, settle }: StarOrbitProps) {
  const zero = useSharedValue(0);
  const settledFrom = useSharedValue(0);
  const extra = extraSpin ?? zero;
  const slow = settle ?? zero;
  useAnimatedReaction(
    () => slow.value > 0,
    (moving, was) => {
      if (moving && was === false) settledFrom.set(time.value);
    },
  );
  // Android draws a view's transform as one scale, one rotation and a shift, and drops any slant, so the flattened
  // circle leans in one view and turns in another.
  const plane = useAnimatedStyle(() => {
    const orbit = orbitAt(time.value, extra.value, slow.value, settledFrom.value);
    return {
      transform: [{ rotate: `${orbit.axis}rad` }, { scaleX: orbit.reach }, { scaleY: orbit.tilt * orbit.reach }],
    };
  });
  const turn = useAnimatedStyle(() => {
    const orbit = orbitAt(time.value, extra.value, slow.value, settledFrom.value);
    return { transform: [{ rotate: `${orbit.spin}rad` }] };
  });
  return (
    <View style={{ width: STARS_BOX, height: STARS_BOX }}>
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'center' }, plane]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: 'center' }, turn]}>
          <Svg width={STARS_BOX} height={STARS_BOX}>
            {tailSegments.map(({ key, d, width, opacity }) => (
              <Path key={key} d={d} stroke="#FFFFFF" strokeOpacity={opacity} strokeWidth={width} fill="none" />
            ))}
          </Svg>
        </Animated.View>
      </Animated.View>
      <Head index={0} time={time} extraSpin={extra} settle={slow} settledFrom={settledFrom} />
      <Head index={1} time={time} extraSpin={extra} settle={slow} settledFrom={settledFrom} />
    </View>
  );
}

/** A soft glow behind the stars, 2 × HALO_RADIUS square. */
export function Halo() {
  const size = 2 * HALO_RADIUS;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="star-halo" cx="50%" cy="50%" r="50%">
          <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0.5} />
          <Stop offset={0.45} stopColor={colors.brand.coral} stopOpacity={0.25} />
          <Stop offset={1} stopColor={colors.brand.coral} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={HALO_RADIUS} cy={HALO_RADIUS} r={HALO_RADIUS} fill="url(#star-halo)" />
    </Svg>
  );
}

type OrbitChipProps = {
  name: string;
  index: number;
  count: number;
  cx: number;
  cy: number;
  time: SharedValue<number>;
  // 0: the check's flat orbit; 1: the search screen's tilted ring, where chips pass behind the stars.
  ring: SharedValue<number>;
  // Whether the chip brightens as a star passes it.
  glowing: SharedValue<number>;
  // A clock time to stop the orbit at, or −1 to keep it turning.
  stoppedAt?: SharedValue<number>;
  extraSpin?: SharedValue<number>;
  // On an instant match: a shared interest turns white, the others fade.
  found?: boolean;
  shared?: boolean;
  enterDelay?: number;
};

/** One of the user's interests on the orbit around the stars. */
export function OrbitChip({
  name,
  index,
  count,
  cx,
  cy,
  time,
  ring,
  glowing,
  stoppedAt,
  extraSpin,
  found = false,
  shared = false,
  enterDelay,
}: OrbitChipProps) {
  const reduceMotion = useReducedMotion();
  const keep = useSharedValue(1);
  const lit = useSharedValue(0);
  const noStop = useSharedValue(-1);
  const noExtra = useSharedValue(0);
  const stop = stoppedAt ?? noStop;
  const extra = extraSpin ?? noExtra;
  const base = -Math.PI / 2 + (index * TURN) / count + (index % 2) * 0.25;

  useEffect(() => {
    if (!found) return;
    const timing = { duration: reduceMotion ? 0 : 450, easing: EASE_IN_OUT };
    if (shared) lit.set(withDelay(reduceMotion ? 0 : 350, withTiming(1, timing)));
    else keep.set(withTiming(0, timing));
  }, [found, shared, reduceMotion, keep, lit]);

  const placed = useAnimatedStyle(() => {
    const clock = stop.value >= 0 ? stop.value : time.value;
    const angle = base + (clock / CHIPS_MS) * TURN;
    const reach = 1 - lit.value * 0.1;
    const x = Math.cos(angle) * mix(FLAT_ORBIT.x, RING_ORBIT.x, ring.value) * reach;
    const y = Math.sin(angle) * mix(FLAT_ORBIT.y, RING_ORBIT.y, ring.value) * reach;
    const near = Math.sin(angle) * ring.value;

    const orbit = orbitAt(time.value, extra.value, 0, 0);
    const heading = Math.atan2(y, x);
    const first = starAt(orbit, orbit.spin);
    const second = starAt(orbit, orbit.spin + Math.PI);
    const behind = Math.min(past(Math.atan2(first.y, first.x), heading), past(Math.atan2(second.y, second.x), heading));
    const glow = (behind < 1 ? 1 - behind : 0) * glowing.value;

    return {
      opacity: (0.55 + 0.45 * Math.max(glow, lit.value)) * keep.value * (1 - 0.35 * Math.max(0, -near)),
      transform: [
        { translateX: x },
        { translateY: y },
        { scale: (1 + 0.08 * glow + 0.12 * lit.value) * (1 + 0.12 * near) },
      ],
    };
  });
  const chip = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(lit.value, [0, 1], ['rgba(255,255,255,0.14)', '#FFFFFF']),
  }));
  const label = useAnimatedStyle(() => ({
    color: interpolateColor(lit.value, [0, 1], [colors.text['on-dark'], colors.brand.ink]),
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: cx - CHIP_SLOT / 2,
          top: cy - CHIP_HEIGHT / 2,
          width: CHIP_SLOT,
          height: CHIP_HEIGHT,
          alignItems: 'center',
          justifyContent: 'center',
        },
        placed,
      ]}
    >
      <Animated.View
        entering={reduceMotion || enterDelay === undefined ? undefined : ZoomIn.delay(enterDelay).springify()}
      >
        <Animated.View
          style={[{ borderRadius: 14, paddingHorizontal: 12, height: CHIP_HEIGHT, justifyContent: 'center' }, chip]}
        >
          <Animated.Text numberOfLines={1} className="font-inter-semibold text-tag" style={label}>
            {name}
          </Animated.Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function Speck({ index, width, time }: { index: number; width: number; time: SharedValue<number> }) {
  const size = 1.5 + noise(index + 3) * 1.5;
  const top = noise(index + 7) * SKY_HEIGHT;
  const start = noise(index + 11) * width;
  // Pixels a second; the nearer (bigger) a speck, the faster it drifts.
  const speed = 2 + size * 3;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: ((start + (time.value / 1000) * speed) % (width + 10)) - 5 }],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          top,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#FFFFFF',
          opacity: 0.2 + noise(index + 13) * 0.4,
        },
        style,
      ]}
    />
  );
}

const FALL_LENGTH = 90;
const FALL_TRAVEL = { x: 240, y: 100 };

function FallingStar({ width, time, sparse }: { width: number; time: SharedValue<number>; sparse: boolean }) {
  const style = useAnimatedStyle(() => {
    const round = Math.floor(time.value / FALL_EVERY_MS);
    // Every other one when sparse, so the two skies still agree on the ones they both show.
    const skipped = sparse && round % 2 === 1;
    const progress = skipped ? 1 : (time.value - round * FALL_EVERY_MS) / FALL_MS;
    const startX = -60 + noise(round + 101) * width * 0.7;
    const startY = 30 + noise(round + 202) * 220;
    return {
      opacity: progress < 1 ? Math.sin(Math.PI * progress) : 0,
      transform: [
        { translateX: startX + FALL_TRAVEL.x * progress },
        { translateY: startY + FALL_TRAVEL.y * progress },
        { rotate: `${Math.atan2(FALL_TRAVEL.y, FALL_TRAVEL.x)}rad` },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: FALL_LENGTH, height: 2 }, style]}>
      <Svg width={FALL_LENGTH} height={2}>
        <Defs>
          <LinearGradient id="falling-star" x1="0" y1="0" x2="1" y2="0">
            <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0.9} />
          </LinearGradient>
        </Defs>
        <Path d={`M 0 1 L ${FALL_LENGTH} 1`} stroke="url(#falling-star)" strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/**
 * Specks drifting across the gradient and a falling star every few seconds, or half as often when `sparse`; fills its
 * parent from the top.
 */
export function StarSky({ time, sparse = false }: { time: SharedValue<number>; sparse?: boolean }) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {width > 0 &&
        Array.from({ length: SPECKS }, (_, index) => <Speck key={index} index={index} width={width} time={time} />)}
      {width > 0 && !reduceMotion && <FallingStar width={width} time={time} sparse={sparse} />}
    </View>
  );
}

type SearchStarsProps = {
  time: SharedValue<number>;
  interests: { id: string; name: string }[];
  // Coming from the instant-match check, the chips are already in place; otherwise they pop in one by one.
  chipsInPlace: boolean;
};

/** The search screen's stars: the two stars, the user's interests on a ring around them, and the halo behind. */
export function SearchStars({ time, interests, chipsInPlace }: SearchStarsProps) {
  const one = useSharedValue(1);
  const zero = useSharedValue(0);
  const shown = interests.slice(0, MAX_CHIPS);
  const middle = ORBIT_SLOT / 2;
  return (
    <View
      style={{ width: ORBIT_SLOT, height: ORBIT_SLOT }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Centered cx={middle} cy={middle} size={2 * HALO_RADIUS} style={{ opacity: 0.3, transform: [{ scale: 0.7 }] }}>
        <Halo />
      </Centered>
      {shown.map((interest, index) => (
        <OrbitChip
          key={interest.id}
          name={interest.name}
          index={index}
          count={shown.length}
          cx={middle}
          cy={middle}
          time={time}
          ring={one}
          glowing={zero}
          enterDelay={chipsInPlace ? undefined : 150 + index * 90}
        />
      ))}
      <Centered cx={middle} cy={middle} size={STARS_BOX}>
        <StarOrbit time={time} settle={one} />
      </Centered>
    </View>
  );
}
