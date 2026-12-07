// Written with the help of Claude
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { MATCHING_NAV_HEIGHT, useMatchingNavTop } from '@/components/matching/matching-nav';
import { PersonAvatar } from '@/components/matching/person-avatar';
import {
  Centered,
  CHIP_HEIGHT,
  FLAT_ORBIT_REACH,
  Halo,
  HALO_RADIUS,
  MAX_CHIPS,
  ORBIT_SLOT,
  OrbitChip,
  StarOrbit,
  STARS_BOX,
  StarSky,
  useStarClock,
} from '@/components/matching/star-orbit';
import { CoralGradient } from '@/components/ui/coral-gradient';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { useProfile } from '@/hooks/use-profile';
import type { Match } from '@/state/matches';

export type MatchCheck =
  { stage: 'searching' } | { stage: 'found'; match: Match } | { stage: 'pool' } | { stage: 'failed' };

// How long each ending plays before onFinished; with reduced motion only long enough to read it.
const BEAT_MS = { found: 2300, pool: 1000, failed: 250 };
const REDUCED_BEAT_MS = { found: 1200, pool: 300, failed: 0 };
const LINE_MS = 1100;
const FADE_MS = 250;
// On a match the stars spiral into each other this long; the avatars come out of their flash.
const SPIRAL_MS = 650;

// The search screen's stars sit in their slot 36 px (pt-9) under the nav, and its title 20 px (gap-5) under the slot.
// The pool ending moves everything there, puts the stars on the search screen's orbits and turns the interests' orbit
// into its ring, so that screen starts on the frame the overlay ends on.
const SLOT_BELOW_NAV = 36;
const TEXT_BELOW_SLOT = 20;
// The found ending puts the two avatars side by side, overlapping as on 07 Взаємний метч.
const AVATAR_SIZE = 88;
const PAIR_OFFSET = 34;
const BOX = 2 * (FLAT_ORBIT_REACH + CHIP_HEIGHT);
const RAYS = 12;

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);
const SPRING = { damping: 14, stiffness: 120, mass: 0.9 };

const searchingLines = ['Дивимося, хто вже чекає на цю подію', 'Звіряємо інтереси й побажання', 'Ще мить…'];

const mix = (from: number, to: number, progress: number) => {
  'worklet';
  return from + (to - from) * progress;
};

// The burst where the two stars meet.
function Ray({ index, cx, burst }: { index: number; cx: number; burst: SharedValue<number> }) {
  const angle = (index * 360) / RAYS + 15;
  const style = useAnimatedStyle(() => ({
    opacity: burst.value < 0.15 ? burst.value / 0.15 : 1 - (burst.value - 0.15) / 0.85,
    transform: [
      { rotate: `${angle}deg` },
      { translateX: mix(40, 150, burst.value) },
      { scaleX: mix(1, 0.35, burst.value) },
    ],
  }));
  return (
    <Centered cx={cx} cy={BOX / 2} size={16} style={style}>
      <View
        className={`h-[3px] w-4 rounded-full ${index % 2 === 0 ? 'bg-white' : 'bg-brand-coral-soft'}`}
        style={{ boxShadow: '0px 0px 8px rgba(255, 255, 255, 0.6)' }}
      />
    </Centered>
  );
}

type Props = {
  check: MatchCheck | null;
  // Called once the ending of `found`, `pool` or `failed` has played: the caller opens what comes next.
  onFinished: () => void;
};

/**
 * Covers the event page while a new application is checked for an instant match: the two stars of the "Знайти метч"
 * icon chase each other, with the user's interests on an orbit around them. On a match the stars spiral into one flash
 * and the two avatars come out of it; otherwise everything settles where the search screen has its stars.
 */
export function MatchCheckOverlay({ check, onFinished }: Props) {
  if (!check) return null;
  return <Overlay check={check} onFinished={onFinished} />;
}

function Overlay({ check, onFinished }: { check: MatchCheck; onFinished: () => void }) {
  const reduceMotion = useReducedMotion();
  const isDesktop = useIsDesktop();
  const navTop = useMatchingNavTop();
  const window = useWindowDimensions();
  const [size, setSize] = useState({ width: window.width, height: window.height });
  const [line, setLine] = useState(0);
  const profile = useProfile().data;
  const finished = useRef(onFinished);
  useEffect(() => {
    finished.current = onFinished;
  });

  const { stage } = check;
  const match = check.stage === 'found' ? check.match : undefined;
  const ownInterests = (profile?.interests ?? []).slice(0, MAX_CHIPS);
  const partnerInterests = new Set(match?.partner.interests.map(({ id }) => id));

  const time = useStarClock();
  const shown = useSharedValue(0);
  const glowing = useSharedValue(1);
  const stoppedAt = useSharedValue(-1);
  const extraSpin = useSharedValue(0);
  const starScale = useSharedValue(1);
  const starsShown = useSharedValue(1);
  const dock = useSharedValue(0);
  const burst = useSharedValue(0);
  const toPool = useSharedValue(0);

  const ms = (value: number) => (reduceMotion ? 0 : value);

  useEffect(() => {
    shown.set(withTiming(1, { duration: ms(FADE_MS) }));
    // Once per check; the stages below take over from here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== 'searching') return;
    const timer = setInterval(() => setLine((current) => Math.min(current + 1, searchingLines.length - 1)), LINE_MS);
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    if (stage === 'found') {
      glowing.set(withTiming(0, { duration: ms(300) }));
      stoppedAt.set(time.get());
      if (reduceMotion) {
        starsShown.set(0);
        dock.set(1);
      } else {
        // Faster and closer until they meet.
        extraSpin.set(withTiming(3 * Math.PI, { duration: SPIRAL_MS, easing: Easing.in(Easing.quad) }));
        starScale.set(withTiming(0.05, { duration: SPIRAL_MS, easing: Easing.in(Easing.cubic) }));
        starsShown.set(withDelay(SPIRAL_MS - 120, withTiming(0, { duration: 160 })));
        burst.set(withDelay(SPIRAL_MS - 60, withTiming(1, { duration: 800, easing: EASE_OUT })));
        dock.set(withDelay(SPIRAL_MS - 60, withSpring(1, SPRING)));
      }
    } else if (stage === 'pool') {
      // The stars leave the icon's circle for the search screen's two orbits, which are calmer, so the chips stop
      // lighting up too.
      toPool.set(withTiming(1, { duration: ms(700), easing: EASE_IN_OUT }));
      glowing.set(withTiming(0, { duration: ms(700) }));
    } else if (stage === 'failed') {
      shown.set(withTiming(0, { duration: ms(FADE_MS) }));
    } else {
      return;
    }
    const timer = setTimeout(() => finished.current(), (reduceMotion ? REDUCED_BEAT_MS : BEAT_MS)[stage]);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Desktop has no single place to settle in, so there the pool ending stays in the middle.
  const searchCenter = Math.round(size.height * 0.4);
  const poolCenter = isDesktop ? searchCenter : navTop + MATCHING_NAV_HEIGHT + SLOT_BELOW_NAV + ORBIT_SLOT / 2;
  const searchText = searchCenter + FLAT_ORBIT_REACH + CHIP_HEIGHT + 12;
  const poolText = isDesktop ? searchText : poolCenter + ORBIT_SLOT / 2 + TEXT_BELOW_SLOT;

  const rootStyle = useAnimatedStyle(() => ({ opacity: shown.value }));
  const bandStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: mix(searchCenter, poolCenter, toPool.value) - BOX / 2 }],
  }));
  const textStyle = useAnimatedStyle(() => ({ transform: [{ translateY: mix(searchText, poolText, toPool.value) }] }));
  const starsStyle = useAnimatedStyle(() => ({
    opacity: starsShown.value,
    transform: [{ scale: starScale.value }],
  }));
  // At rest this is the search screen's halo: 0.3 opaque at 0.7 of its size.
  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + 0.6 * Math.sin(Math.PI * burst.value) + 0.3 * dock.value,
    transform: [{ scale: mix(0.7, 1.15, dock.value) }],
  }));
  const ownStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, 2 * dock.value),
    transform: [{ translateX: -PAIR_OFFSET * dock.value }, { scale: mix(0.2, 1, dock.value) }],
  }));
  const partnerStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, 2 * dock.value),
    transform: [{ translateX: PAIR_OFFSET * dock.value }, { scale: mix(0.2, 1, dock.value) }],
  }));
  const ringBurstStyle = useAnimatedStyle(() => ({
    opacity: burst.value === 0 ? 0 : 0.7 * (1 - burst.value),
    transform: [{ scale: mix(0.5, 2.6, burst.value) }],
  }));

  const cx = size.width / 2;
  const cy = BOX / 2;
  const text =
    stage === 'found' && match
      ? { title: 'Є метч!', note: `${match.partner.displayName} шукає компанію на цю ж подію`, big: true }
      : stage === 'pool'
        ? { title: 'Ти в грі!', note: 'Ми штурхнемо тебе, щойно знайдемо людину зі схожими інтересами.', big: false }
        : { title: 'Шукаємо компанію…', note: searchingLines[line], big: false };

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, rootStyle]}
      onLayout={({ nativeEvent }) => setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}
      accessibilityViewIsModal
    >
      <CoralGradient preset="screen" />
      <StarSky time={time} />

      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: BOX }, bandStyle]}
      >
        <Centered cx={cx} cy={cy} size={2 * HALO_RADIUS} style={haloStyle}>
          <Halo />
        </Centered>

        {ownInterests.map((interest, index) => (
          <OrbitChip
            key={interest.id}
            name={interest.name}
            index={index}
            count={ownInterests.length}
            cx={cx}
            cy={cy}
            time={time}
            ring={toPool}
            glowing={glowing}
            stoppedAt={stoppedAt}
            extraSpin={extraSpin}
            found={stage === 'found'}
            shared={partnerInterests.has(interest.id)}
            enterDelay={150 + index * 90}
          />
        ))}

        <Centered cx={cx} cy={cy} size={STARS_BOX} style={starsStyle}>
          <StarOrbit time={time} extraSpin={extraSpin} settle={toPool} />
        </Centered>

        {match && (
          <>
            <Centered cx={cx} cy={cy} size={64} style={ringBurstStyle}>
              <View className="size-16 rounded-full border-2 border-white/70" />
            </Centered>
            <Centered cx={cx} cy={cy} size={AVATAR_SIZE} style={ownStyle}>
              <PersonAvatar
                initial={profile?.displayName.charAt(0).toUpperCase() ?? ''}
                photo={profile?.photo}
                size={AVATAR_SIZE}
              />
            </Centered>
            <Centered cx={cx} cy={cy} size={AVATAR_SIZE} style={partnerStyle}>
              <PersonAvatar
                initial={match.partner.displayName.charAt(0).toUpperCase()}
                photo={match.partner.photo}
                size={AVATAR_SIZE}
              />
            </Centered>
            {Array.from({ length: RAYS }, (_, index) => (
              <Ray key={index} index={index} cx={cx} burst={burst} />
            ))}
          </>
        )}
      </Animated.View>

      <Animated.View
        accessibilityLiveRegion="polite"
        style={[{ position: 'absolute', left: 20, right: 20, top: 0 }, textStyle]}
      >
        <Animated.View
          key={stage}
          entering={
            reduceMotion
              ? undefined
              : FadeInDown.delay(stage === 'found' ? SPIRAL_MS - 60 : 0)
                  .duration(320)
                  .easing(EASE_OUT)
          }
          exiting={reduceMotion ? undefined : FadeOutUp.duration(200)}
          className="absolute left-0 right-0 top-0 items-center gap-2"
        >
          <Text
            accessibilityRole="header"
            className={`text-center font-inter-bold text-text-on-dark ${text.big ? 'text-display' : 'text-h1'}`}
          >
            {text.title}
          </Text>
          <Animated.View
            key={stage === 'searching' ? line : stage}
            entering={reduceMotion || line === 0 ? undefined : FadeInDown.duration(280).easing(EASE_OUT)}
          >
            <Text className="text-center font-inter text-caption leading-5 text-text-on-dark-muted">{text.note}</Text>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
