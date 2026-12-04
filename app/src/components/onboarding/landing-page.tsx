// Written with the help of Claude
// The desktop onboarding as a landing page. No Figma frame: the В1–В3 content, with the app's colours, type, buttons
// and event cards.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import {
  CARD_GAP,
  CARD_WIDTH,
  CardWall,
  DemoCard,
  useLandingCards,
  WALL_TOP,
  wallCards,
  type LandingCard,
} from '@/components/onboarding/landing-cards';
import { Float, Marquee, Reveal } from '@/components/onboarding/landing-motion';
import { rules, steps, type OnboardingLinks } from '@/components/onboarding/onboarding-content';
import { SearchRadar } from '@/components/matching/search-radar';
import { Button } from '@/components/ui/button';
import { CoralGradient } from '@/components/ui/coral-gradient';
import { Icon, type IconName } from '@/components/ui/icon';
import { SelectChip } from '@/components/ui/select-chip';
import { colors, desktop, shadows } from '@/styles/tokens';

// Section headings; the hero's size follows the window (see `heroType`).
const H1 = { fontSize: 56, lineHeight: 60, letterSpacing: -1.2 };

// 56 px in a 1024 px window, 80 px from 1500 px.
function heroType(width: number) {
  const fontSize = Math.round(Math.min(80, Math.max(56, width * 0.053)));
  return { fontSize, lineHeight: Math.round(fontSize * 1.04), letterSpacing: -fontSize * 0.025 };
}

// The page's side margin: half of what centering the 1200 px desktop content would leave, and at least 48 px.
function usePagePadding() {
  const { width } = useWindowDimensions();
  return Math.max(48, (width - desktop.contentWidth) / 4);
}

function Content({ className = '', children }: { className?: string; children: ReactNode }) {
  const padding = usePagePadding();
  return (
    <View className={`w-full ${className}`} style={{ paddingHorizontal: padding }}>
      {children}
    </View>
  );
}

const GITHUB_URL = 'https://github.com/ukma-fin-ssdm-2026/pun-intended-team';

function TextLink({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} className="group">
      <Text
        className={`font-inter-medium text-body group-hover:text-text-on-dark ${strong ? 'text-text-on-dark underline' : 'text-text-on-dark-muted'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Header({ onSignUp, onSignIn, onOrganizations }: OnboardingLinks) {
  return (
    <View style={{ backgroundColor: 'rgba(18, 18, 18, 0.78)', backdropFilter: 'blur(16px)' } as ViewStyle}>
      <Content className="flex-row items-center justify-between">
        <View style={{ height: desktop.headerHeight }} className="justify-center">
          <Text className="font-logo text-logo text-text-on-dark">Nearby</Text>
        </View>
        <View className="flex-row items-center gap-3">
          <Pressable accessibilityRole="link" onPress={onOrganizations} className="group rounded-full px-4 py-2.5">
            <Text className="font-inter-medium text-body text-text-on-dark-muted group-hover:text-text-on-dark">
              Для організацій
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={onSignIn}
            className="h-11 items-center justify-center rounded-full bg-white/10 px-6 hover:bg-white/20"
          >
            <Text className="font-inter-semibold text-button-sm text-text-on-dark">Увійти</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onSignUp}
            className="h-11 items-center justify-center rounded-full bg-brand-coral px-6 hover:bg-brand-coral-dark"
          >
            <Text className="font-inter-semibold text-button-sm text-text-on-dark">Зареєструватися</Text>
          </Pressable>
        </View>
      </Content>
    </View>
  );
}

// A hand-drawn line that draws itself under the hero's "компанію".
function Squiggle({ width }: { width: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        bottom: -14,
        height: 22,
        overflow: 'hidden',
        width: reduceMotion ? width : 0,
        animationName: reduceMotion ? 'none' : { from: { width: 0 }, to: { width } },
        animationDuration: '900ms',
        animationDelay: '500ms',
        animationTimingFunction: 'ease-out',
        animationFillMode: 'forwards',
      }}
    >
      <Svg width={width} height={22} viewBox="0 0 300 22" preserveAspectRatio="none">
        <Path
          d="M4 15 C 40 5, 72 5, 104 13 S 168 21, 204 11 S 262 3, 296 12"
          stroke={colors.brand.coral}
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

// The ink over the card wall's edges: solid up to `solid` px from the start, then fading out over `fade` px.
function EdgeFade({ edge, solid = 0, fade }: { edge: 'left' | 'top' | 'bottom'; solid?: number; fade: number }) {
  const id = `landing-fade-${edge}`;
  const size = solid + fade;
  const box =
    edge === 'left' ? { top: 0, bottom: 0, left: 0, width: size } : { left: 0, right: 0, height: size, [edge]: 0 };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', ...box }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient
            id={id}
            x1="0"
            y1={edge === 'bottom' ? '1' : '0'}
            x2={edge === 'left' ? '1' : '0'}
            y2={edge === 'top' ? '1' : '0'}
          >
            <Stop offset={0} stopColor={colors.brand.ink} stopOpacity={1} />
            <Stop offset={solid / size} stopColor={colors.brand.ink} stopOpacity={1} />
            <Stop offset={1} stopColor={colors.brand.ink} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Points down to the rest of the page and scrolls to it.
function ScrollHint({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Гортати вниз"
      onPress={onPress}
      className="size-[52px] items-center justify-center rounded-full border border-white/20 hover:bg-white/10"
    >
      <View style={{ transform: [{ rotate: '90deg' }] }}>
        <Icon name="arrow-long" size={22} color={colors.text['on-dark']} />
      </View>
    </Pressable>
  );
}

type HeroProps = OnboardingLinks & { cards: LandingCard[]; height: number; onScrollDown: () => void };

function Hero({ onSignUp, onSignIn, onGuest, cards, height: heroHeight, onScrollDown }: HeroProps) {
  const { width } = useWindowDimensions();
  const padding = usePagePadding();
  const type = heroType(width);
  const wallLeft = Math.round(width * 0.55);
  const [wordWidth, setWordWidth] = useState(0);

  return (
    <View className="overflow-hidden bg-brand-ink" style={{ height: heroHeight }}>
      {/* Tilted around the middle of the hero, so the wall stays in place however long its columns are. */}
      <View
        style={{
          position: 'absolute',
          left: wallLeft,
          top: WALL_TOP,
          transform: [{ rotate: '-8deg' }],
          transformOrigin: `50% ${heroHeight / 2 - WALL_TOP}px`,
        }}
        pointerEvents="none"
      >
        <CardWall cards={cards} />
      </View>
      <EdgeFade edge="left" solid={wallLeft - 240} fade={260} />
      <EdgeFade edge="top" fade={120} />
      <EdgeFade edge="bottom" fade={160} />

      <Content className="flex-1 justify-center">
        <View className="gap-8" style={{ maxWidth: wallLeft - padding - 48 }}>
          <View accessible accessibilityRole="header" accessibilityLabel="Обери подію, а ми знайдемо компанію">
            <Text className="font-inter-bold text-text-on-dark" style={type}>
              {'Обери подію,\nа ми знайдемо'}
            </Text>
            <View className="self-start" onLayout={(event) => setWordWidth(event.nativeEvent.layout.width)}>
              <Text className="font-inter-bold text-brand-coral" style={type}>
                компанію
              </Text>
              {wordWidth > 0 && <Squiggle width={wordWidth} />}
            </View>
          </View>
          <Text className="max-w-[460px] font-inter text-text-on-dark-muted" style={{ fontSize: 20, lineHeight: 30 }}>
            Концерти, виставки, лекції й вечірки у твоєму місті. І люди, які теж хочуть піти.
          </Text>
          <View className="gap-5">
            <View className="flex-row gap-3">
              <Button label="Зареєструватися" onPress={onSignUp} />
              <Button label="Продовжити як гість" variant="light" onPress={onGuest} />
            </View>
            <View className="flex-row items-center gap-2">
              <Text className="font-inter text-body text-text-on-dark-muted">Вже є акаунт?</Text>
              <TextLink label="Увійти" onPress={onSignIn} strong />
            </View>
          </View>
        </View>
      </Content>
      <View className="absolute bottom-8" style={{ left: padding }}>
        <Float seconds={2.4} distance={8}>
          <ScrollHint onPress={onScrollDown} />
        </Float>
      </View>
    </View>
  );
}

const categories: { label: string; icon: IconName }[] = [
  { label: 'Концерти', icon: 'category-music' },
  { label: 'Виставки', icon: 'category-art' },
  { label: 'Лекції', icon: 'category-lecture' },
  { label: 'Кіно', icon: 'category-cinema' },
  { label: 'Вечірки', icon: 'category-music' },
  { label: 'Стендап', icon: 'category-lecture' },
  { label: 'Театр', icon: 'category-art' },
  { label: 'Фестивалі', icon: 'category-all' },
];

// Two crossing ribbons between the hero and the steps: the categories one way, "разом цікавіше" the other.
function Ribbons() {
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-[300px] overflow-hidden"
    >
      <View className="absolute left-0 right-0 top-0 h-1/2 bg-brand-ink" />
      <View className="absolute bottom-0 left-0 right-0 h-1/2 bg-surface-background" />
      <View
        className="absolute overflow-hidden bg-surface-card py-4"
        style={{ left: -100, right: -100, top: 112, transform: [{ rotate: '5deg' }], boxShadow: shadows.medium }}
      >
        <Marquee seconds={360} reverse>
          {Array.from({ length: 12 }, (_, index) => (
            <View key={index} className="flex-row items-center gap-8 pr-8">
              <Text className="font-inter-bold text-text-primary" style={{ fontSize: 30, lineHeight: 38 }}>
                разом цікавіше
              </Text>
              <View className="size-3 rounded-full bg-brand-coral" />
            </View>
          ))}
        </Marquee>
      </View>
      <View
        className="absolute overflow-hidden bg-brand-coral py-5"
        style={{ left: -100, right: -100, top: 100, transform: [{ rotate: '-3deg' }], boxShadow: shadows.medium }}
      >
        <Marquee seconds={320}>
          {[...categories, ...categories].map((category, index) => (
            <View key={index} className="flex-row items-center gap-5 pr-10">
              <Text className="font-inter-bold text-text-on-dark" style={{ fontSize: 44, lineHeight: 52 }}>
                {category.label}
              </Text>
              <View className="size-12 items-center justify-center rounded-full bg-surface-card">
                <Icon name={category.icon} size={24} color={colors.brand.coral} />
              </View>
            </View>
          ))}
        </Marquee>
      </View>
    </View>
  );
}

// В2's answers to "Що ти шукаєш?", as the company request sheet names them.
const companyTypes = ['Компанія на вечір', 'Нові друзі', 'Побачення'];

// While `active`, the chips take turns, until one is picked by hand.
function CompanyChips({ active }: { active: boolean }) {
  const reduceMotion = useReducedMotion();
  const [picked, setPicked] = useState(0);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!active || reduceMotion || touched) return;
    const next = () => setPicked((index) => (index + 1) % companyTypes.length);
    next();
    const timer = setInterval(next, 1200);
    return () => clearInterval(timer);
  }, [active, reduceMotion, touched]);
  return (
    <View className="items-center gap-3" style={{ transform: [{ scale: 1.35 }] }}>
      {companyTypes.map((label, index) => (
        <View key={label} style={{ transform: [{ rotate: `${[-4, 3, -2][index]}deg` }] }}>
          <SelectChip
            label={label}
            selected={picked === index}
            onPress={() => {
              setTouched(true);
              setPicked(index);
            }}
          />
        </View>
      ))}
    </View>
  );
}

// "Метч!" pops up over the radar while `shown`.
function MatchFlash({ shown }: { shown: boolean }) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        bottom: 36,
        opacity: shown ? 1 : 0,
        transform: [{ translateY: shown ? 0 : 12 }, { scale: shown ? 1 : 0.9 }],
        transitionProperty: ['opacity', 'transform'],
        transitionDuration: 250,
        transitionTimingFunction: 'ease-out',
      }}
    >
      <View
        className="flex-row items-center gap-2 rounded-full bg-surface-card px-4 py-2"
        style={{ boxShadow: shadows.medium }}
      >
        <Icon name="check-bold" size={16} color={colors.brand.coral} />
        <Text className="font-inter-semibold text-label text-text-primary">Метч!</Text>
      </View>
    </Animated.View>
  );
}

// The illustration moves only while the panel is hovered, except the radar, which is always on.
function StepPanel({ index, illustration }: { index: number; illustration: (active: boolean) => ReactNode }) {
  const step = steps[index];
  const accent = !!step.accent;
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      accessible={false}
      focusable={false}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      className="flex-1"
      style={{ cursor: 'auto' }}
    >
      <Animated.View
        style={{
          flex: 1,
          transform: [{ translateY: hovered ? -6 : 0 }],
          transitionProperty: ['transform'],
          transitionDuration: 250,
          transitionTimingFunction: 'ease-out',
        }}
      >
        <View
          className={`flex-1 overflow-hidden rounded-[32px] p-2 ${accent ? '' : 'bg-surface-card'}`}
          style={{ boxShadow: accent || hovered ? shadows.medium : shadows.small }}
        >
          {accent && <CoralGradient preset="screen" />}
          <View
            aria-hidden
            className={`h-[340px] items-center justify-center overflow-hidden rounded-[26px] ${accent ? '' : 'bg-brand-coral-soft'}`}
          >
            {illustration(hovered)}
          </View>
          <View className="flex-1 gap-2 px-6 pb-7 pt-5">
            <Text
              className={`font-inter-bold ${accent ? 'text-text-on-dark' : 'text-brand-coral'}`}
              style={{ fontSize: 44, lineHeight: 48, letterSpacing: -1 }}
            >
              {`0${index + 1}`}
            </Text>
            <Text
              className={`font-inter-bold ${accent ? 'text-text-on-dark' : 'text-text-primary'}`}
              style={{ fontSize: 26, lineHeight: 32 }}
            >
              {step.title}
            </Text>
            <Text className={`font-inter text-body ${accent ? 'text-text-on-dark-muted' : 'text-text-secondary'}`}>
              {step.note}
            </Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

function HowItWorks({ cards }: { cards: LandingCard[] }) {
  const illustrations = [
    (active: boolean) => (
      <View style={{ width: CARD_WIDTH - 24 }}>
        <View
          className="absolute inset-0"
          style={{ transform: [{ translateX: 34 }, { translateY: 10 }, { rotate: '7deg' }], opacity: 0.85 }}
        >
          <DemoCard card={cards[1]} />
        </View>
        <View style={{ transform: [{ rotate: '-4deg' }] }}>
          {/* A new hover starts again with the heart taken. */}
          <DemoCard key={String(active)} card={cards[0]} picking={active} />
        </View>
      </View>
    ),
    (active: boolean) => <CompanyChips active={active} />,
    (active: boolean) => (
      <View className="h-full w-full items-center justify-center">
        <SearchRadar />
        <MatchFlash shown={active} />
      </View>
    ),
  ];
  return (
    <View className="bg-surface-background pb-28 pt-12">
      <Content className="gap-14">
        <Reveal>
          <View className="gap-3">
            <Text accessibilityRole="header" className="font-inter-bold text-text-primary" style={H1}>
              Як це працює
            </Text>
            <Text className="font-inter text-text-secondary" style={{ fontSize: 20, lineHeight: 30 }}>
              Всього три кроки, і на кожну подію в тебе буде компанія.
            </Text>
          </View>
        </Reveal>
        <View className="flex-row" style={{ gap: CARD_GAP + 4 }}>
          {illustrations.map((illustration, index) => (
            <Reveal key={index} delay={index * 140} style={{ flex: 1 }}>
              <StepPanel index={index} illustration={illustration} />
            </Reveal>
          ))}
        </View>
      </Content>
    </View>
  );
}

function PulseRing({ delay }: { delay: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: 112,
        height: 112,
        borderRadius: 56,
        borderWidth: 2,
        borderColor: colors.brand.coral,
        opacity: 0,
        animationName: reduceMotion
          ? 'none'
          : { from: { opacity: 0.7, transform: [{ scale: 1 }] }, to: { opacity: 0, transform: [{ scale: 2.2 }] } },
        animationDuration: '3s',
        animationDelay: `${delay}s`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'ease-out',
      }}
    />
  );
}

function SafeSpace() {
  return (
    <View className="overflow-hidden bg-brand-ink py-28">
      <CoralGradient preset="desktopHero" />
      <Content className="flex-row items-center gap-20">
        <Reveal style={{ flex: 1 }}>
          <View className="items-center gap-4">
            {/* Room for the rings at their widest. */}
            <View className="size-[260px] items-center justify-center">
              {[0, 1, 2].map((ring) => (
                <PulseRing key={ring} delay={ring} />
              ))}
              <View
                className="size-[112px] items-center justify-center rounded-full bg-brand-coral"
                style={{ boxShadow: '0px 0px 40px rgba(223, 84, 74, 0.6)' }}
              >
                <Icon name="shield" size={48} color={colors.text['on-dark']} />
              </View>
            </View>
            <Text accessibilityRole="header" className="text-center font-inter-bold text-text-on-dark" style={H1}>
              Безпечний простір
            </Text>
          </View>
        </Reveal>
        <View className="flex-1 gap-4">
          {rules.map((rule, index) => (
            <Reveal key={rule.text} delay={index * 140}>
              <View className="flex-row items-center gap-5 rounded-[28px] border border-white/[0.14] bg-white/[0.08] p-5 pr-8">
                <View className="size-14 items-center justify-center rounded-full bg-white/[0.12]">
                  <Icon name={rule.icon} size={26} color={colors.text['on-dark']} />
                </View>
                <Text className="flex-1 font-inter-semibold text-text-on-dark" style={{ fontSize: 20, lineHeight: 28 }}>
                  {rule.text}
                </Text>
              </View>
            </Reveal>
          ))}
        </View>
      </Content>
    </View>
  );
}

function Finale({ onSignUp }: OnboardingLinks) {
  const { width } = useWindowDimensions();
  return (
    <View className="overflow-hidden bg-brand-coral py-32">
      <Text
        aria-hidden
        className="absolute self-center font-logo text-text-on-dark opacity-[0.12]"
        style={{ fontSize: Math.round(width * 0.24), lineHeight: Math.round(width * 0.3), bottom: -width * 0.09 }}
      >
        Nearby
      </Text>
      <Content className="items-center gap-10">
        <Reveal>
          <Text
            accessibilityRole="header"
            className="text-center font-inter-bold text-text-on-dark"
            style={heroType(width)}
          >
            {'Твоя компанія\nвже поруч'}
          </Text>
        </Reveal>
        <Reveal delay={150}>
          <Button
            label="Доєднатись"
            variant="dark"
            onPress={onSignUp}
            style={{ height: 68, paddingHorizontal: 64, borderRadius: 34 }}
          />
        </Reveal>
      </Content>
    </View>
  );
}

function Footer({ onSignIn, onGuest, onOrganizations }: OnboardingLinks) {
  return (
    <View className="bg-brand-ink pb-8 pt-14">
      <Content className="gap-12">
        <View className="flex-row items-start justify-between">
          <View className="gap-2">
            <Text className="font-logo text-logo text-text-on-dark">Nearby</Text>
            <Text className="font-inter text-body text-text-on-dark-muted">Події й люди, з якими на них піти</Text>
          </View>
          <View className="flex-row gap-8 pt-3">
            <TextLink label="Для організацій" onPress={onOrganizations} />
            <TextLink label="Продовжити як гість" onPress={onGuest} />
            <TextLink label="Увійти" onPress={onSignIn} />
          </View>
        </View>
        <View className="flex-row items-center justify-between border-t border-white/10 pt-6">
          <Text className="font-inter text-caption text-text-on-dark-muted">© {new Date().getFullYear()} Nearby</Text>
          <View className="flex-row items-center gap-6">
            <Text className="font-inter text-caption text-text-on-dark-muted">Команда Pun Intended</Text>
            <TextLink label="GitHub" onPress={() => void Linking.openURL(GITHUB_URL)} />
          </View>
        </View>
      </Content>
    </View>
  );
}

// DВ1–DВ3 as one page a browser scrolls: the header stays on top, В1 is the hero, В2 and В3 the sections under it.
export function LandingPage(links: OnboardingLinks) {
  const { height } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  // A little shorter than the window, so the ribbons under it peek in and show that the page goes on.
  const heroHeight = Math.max(620, height - desktop.headerHeight - 110);
  const cards = useLandingCards(wallCards(heroHeight));
  return (
    <ScrollView ref={scroll} className="flex-1 bg-brand-ink" stickyHeaderIndices={[0]}>
      <Header {...links} />
      <Hero
        {...links}
        cards={cards}
        height={heroHeight}
        onScrollDown={() => scroll.current?.scrollTo({ y: heroHeight + 220, animated: true })}
      />
      <Ribbons />
      <HowItWorks cards={cards} />
      <SafeSpace />
      <Finale {...links} />
      <Footer {...links} />
    </ScrollView>
  );
}
