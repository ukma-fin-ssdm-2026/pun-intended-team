// Written with the help of Claude
// AI Usage: company search screen from the Figma "04 Пошук компанії" frame, on the user's application; reviewed by
// Daryna Halytska.
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dismissApplication, resumeApplication, withdrawApplication } from '@/api/applications';
import { freshMatchOf } from '@/api/matches';
import { failureSnackbar } from '@/auth/messages';
import { DesktopContainer, DesktopSplit } from '@/components/desktop/page-layout';
import { MatchingNav } from '@/components/matching/matching-nav';
import { RoundPanel } from '@/components/matching/round-panel';
import { RoundsSheet } from '@/components/matching/rounds-sheet';
import { LeavePoolDialog, SearchMenuSheet } from '@/components/matching/search-menu';
import { SearchStars, StarSky, useStarClock } from '@/components/matching/star-orbit';
import { ACTION_FADE_TOP, actionFadeBottom, BottomActionFade } from '@/components/ui/bottom-action-fade';
import { Button } from '@/components/ui/button';
import { CoralGradient, CoralOverscroll } from '@/components/ui/coral-gradient';
import { Icon, type IconName } from '@/components/ui/icon';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { formatShortDay } from '@/dates';
import { useEventApplication } from '@/hooks/use-applications';
import { useEvent } from '@/hooks/use-event';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { useMyMatches } from '@/hooks/use-matches';
import { useProfile } from '@/hooks/use-profile';
import { useStatusBarStyle } from '@/hooks/use-status-bar-style';
import { plural } from '@/plural';
import { openSessions, type Application } from '@/state/applications';
import { matchHref } from '@/state/matches';
import { colors, shadows } from '@/styles/tokens';

// The desktop page: 24 px between the title row and the columns, 48 px below them.
const DESKTOP_GAP = 24;
const DESKTOP_BOTTOM = 48;

// The large button's height (button.tsx).
const BUTTON_HEIGHT = 52;

// "00 Фон / Градієнт". Coming from the instant-match check, which ends full screen with the radar in place, the
// gradient lifts to this height and the rest of the screen rises in behind it.
const GRADIENT_HEIGHT = 472;
const LIFT_DELAY_MS = 200;
const LIFT_MS = 750;
const RISE_DELAY_MS = 450;
const RISE_STEP_MS = 90;
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

// What the screen says instead of the search: the cutoff passed without a match (FR-018), or a proposal went
// unanswered and the search waits for the user's "yes" (matching.md, rule 6).
const stopped: Partial<Record<Application['status'], { icon: IconName; title: string; text: string }>> = {
  no_match: {
    icon: 'empty-matches',
    title: 'Цього разу не склалося',
    text: 'Компанії на цю подію не знайшлося. Спробуй іншу подію або створи оголошення.',
  },
  paused: {
    icon: 'clock',
    title: 'Підбір на паузі',
    text: 'Пропозиція лишилася без відповіді. Продовжиш пошук компанії на цю подію?',
  },
};

function WaitingItem({
  icon,
  title,
  note,
  onPress,
}: {
  icon: IconName;
  title: string;
  note: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center gap-3.5 py-3.5">
      <View className="size-10 items-center justify-center rounded-xl bg-surface-card">
        <Icon name={icon} size={20} color={colors.brand.coral} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-inter-medium text-body text-text-primary">{title}</Text>
        <Text className="font-inter text-caption text-text-secondary">{note}</Text>
      </View>
      <Icon name="arrow-right" size={18} color={colors.text.secondary} />
    </Pressable>
  );
}

export default function CompanySearchScreen() {
  const { id, entry } = useLocalSearchParams<{ id: string; entry?: string }>();
  const router = useRouter();
  const isDesktop = useIsDesktop();
  // "Ще" opens the 04.1 menu, whose "Вийти з підбору" opens the 04.2 dialog.
  const [overlay, setOverlay] = useState<'menu' | 'leave' | 'explain' | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [resuming, setResuming] = useState(false);
  const { snackbar, show } = useSnackbar();
  const insets = useSafeAreaInsets();
  useStatusBarStyle('light');
  const reduceMotion = useReducedMotion();
  const { height: windowHeight } = useWindowDimensions();
  const lifting = entry === 'pool' && !isDesktop && !reduceMotion;
  const gradientHeight = useSharedValue(lifting ? windowHeight : GRADIENT_HEIGHT);
  useEffect(() => {
    if (lifting)
      gradientHeight.set(
        withDelay(LIFT_DELAY_MS, withTiming(GRADIENT_HEIGHT, { duration: LIFT_MS, easing: EASE_OUT })),
      );
    // Only the first render decides; the screen keeps its gradient after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const gradientStyle = useAnimatedStyle(() => ({ height: gradientHeight.value }));
  const rise = (step: number) =>
    lifting
      ? FadeInDown.delay(RISE_DELAY_MS + step * RISE_STEP_MS)
          .duration(500)
          .easing(EASE_OUT)
      : undefined;
  const profile = useProfile().data;
  const time = useStarClock();

  const { application, loaded, reload } = useEventApplication(id);
  const hero = application && stopped[application.status];
  const noMatch = application?.status === 'no_match';
  const paused = application?.status === 'paused';
  const { matches } = useMyMatches();
  const pending = matches.filter(({ status }) => status === 'proposed' || status === 'accepted').length;
  const { data: event } = useEvent(id);
  const picked = application ? openSessions(application) : [];
  const day = picked[0]?.startsAt ?? event?.startsAt;
  const days =
    picked.length > 1
      ? `${picked.length} ${plural(picked.length, ['день', 'дні', 'днів'])}`
      : day && formatShortDay(day);
  const subtitle = event && days ? `${event.title} · ${days}` : undefined;
  const backToEvent = () => router.dismissTo({ pathname: '/events/[id]', params: { id } });

  // Without an application for the event, e.g. after leaving the pool on another device, there is nothing to wait for.
  useEffect(() => {
    if (loaded && !application && !leaving && !dismissing) router.replace({ pathname: '/events/[id]', params: { id } });
  }, [loaded, application, leaving, dismissing, router, id]);

  // A paired application has a proposal or a mutual match to show instead, e.g. after an instant match or a round.
  const pairedId = application?.status === 'paired' ? application.id : undefined;
  useEffect(() => {
    if (!pairedId) return;
    let left = false;
    void freshMatchOf(pairedId).then((match) => {
      if (match && !left) router.replace(matchHref(match));
    });
    return () => {
      left = true;
    };
  }, [pairedId, router]);

  const leave = async () => {
    if (!application) return;
    setLeaving(true);
    const result = await withdrawApplication(application.id);
    if (result.ok) {
      setOverlay(null);
      backToEvent();
    } else {
      setLeaving(false);
      setOverlay(null);
      show(failureSnackbar(result));
    }
  };

  const dismiss = async () => {
    if (!application) return;
    setDismissing(true);
    const result = await dismissApplication(application.id);
    if (result.ok) {
      if (router.canGoBack()) router.back();
      else router.replace('/matches');
    } else {
      setDismissing(false);
      show(failureSnackbar(result));
    }
  };

  const resume = async () => {
    if (!application) return;
    setResuming(true);
    const result = await resumeApplication(application.id);
    setResuming(false);
    if (!result.ok) show(failureSnackbar(result));
  };

  const nav = (
    <MatchingNav
      title="Пошук компанії"
      subtitle={subtitle}
      onBack={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/events/[id]', params: { id } }))}
      onMore={noMatch ? undefined : () => setOverlay('menu')}
    />
  );

  const status = (
    <View className="items-center gap-5">
      {hero ? (
        <View className="size-[120px] items-center justify-center rounded-full border border-white/[0.14] bg-white/10">
          <Icon name={hero.icon} size={48} color={colors.text['on-dark']} />
        </View>
      ) : (
        <SearchStars time={time} interests={profile?.interests ?? []} chipsInPlace={entry === 'pool'} />
      )}
      <View className="items-center gap-2">
        <Text
          accessibilityRole="header"
          className={`font-inter-bold text-text-on-dark ${isDesktop ? 'text-desktop-h1' : 'text-h1'}`}
        >
          {hero?.title ?? 'Ти в грі!'}
        </Text>
        <Text
          className={`max-w-[480px] text-center font-inter text-text-on-dark-muted ${isDesktop ? 'text-body' : 'text-caption leading-5'}`}
        >
          {hero?.text ?? 'Ми штурхнемо тебе, щойно знайдемо людину зі схожими інтересами.'}
        </Text>
      </View>
    </View>
  );

  const roundPanel = application && !hero && <RoundPanel application={application} onRoundDue={reload} />;

  const waiting = (
    <>
      <Text className="font-inter-semibold text-title text-text-primary">{noMatch ? 'Що далі' : 'Поки чекаєш'}</Text>
      <View className="rounded-[20px] bg-surface-background px-4 py-1">
        {noMatch && pending > 0 && (
          <>
            <WaitingItem
              icon="matches"
              title="Переглянути свої інші метчі"
              note={`${pending} ${plural(pending, ['пропозиція чекає', 'пропозиції чекають', 'пропозицій чекають'])} на відповідь`}
              onPress={() => router.navigate('/matches')}
            />
            <View className="h-px bg-border-default" />
          </>
        )}
        <WaitingItem
          icon="calendar"
          title="Обрати іншу подію"
          note="Ти точно ще багато де не був(-ла)"
          onPress={() => router.dismissTo('/')}
        />
        <View className="h-px bg-border-default" />
        <WaitingItem
          icon="list"
          title="Створити оголошення"
          note="Запропонуй свою ідею для зустрічі"
          onPress={() => router.navigate({ pathname: '/announcements', params: { compose: '1' } })}
        />
      </View>
    </>
  );

  const action = noMatch ? (
    <Button label="Прибрати з метчів" variant="dark" loading={dismissing} onPress={() => void dismiss()} />
  ) : paused ? (
    <Button label="Продовжити пошук" variant="dark" loading={resuming} onPress={() => void resume()} />
  ) : null;

  const overlays = (
    <>
      <SearchMenuSheet
        visible={overlay === 'menu'}
        onClose={() => setOverlay(null)}
        onChangeRequest={() => {
          setOverlay(null);
          router.dismissTo({ pathname: '/events/[id]', params: { id, request: '1' } });
        }}
        onExplain={() => setOverlay('explain')}
        onLeave={() => setOverlay('leave')}
      />
      <RoundsSheet visible={overlay === 'explain'} onClose={() => setOverlay('menu')} />
      <LeavePoolDialog
        visible={overlay === 'leave'}
        onClose={() => setOverlay('menu')}
        leaving={leaving}
        onLeave={() => void leave()}
      />

      {snackbar && <Snackbar {...snackbar} />}
    </>
  );

  // A desktop page: the search on the gradient on the left, the rounds and what to do meanwhile on the right.
  if (isDesktop) {
    return (
      <View className="flex-1 bg-brand-ink">
        <Stack.Screen options={{ headerShown: false }} />
        <View className="absolute inset-0">
          <CoralGradient preset="screen" />
          <StarSky time={time} sparse />
        </View>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: DESKTOP_BOTTOM }}>
          <DesktopContainer style={{ gap: DESKTOP_GAP }}>
            {nav}
            <DesktopSplit
              align="center"
              main={status}
              aside={
                <View className="gap-5 rounded-[28px] bg-surface-card p-6" style={{ boxShadow: shadows.medium }}>
                  {roundPanel && (
                    <>
                      {roundPanel}
                      <View className="h-px bg-border-default" />
                    </>
                  )}
                  <View className="gap-3">{waiting}</View>
                  {action && <View className="items-center">{action}</View>}
                </View>
              }
            />
          </DesktopContainer>
        </ScrollView>
        {overlays}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface-card">
      <ScrollView className="flex-1">
        <Stack.Screen options={{ headerShown: false }} />
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              overflow: 'hidden',
              borderBottomLeftRadius: 28,
              borderBottomRightRadius: 28,
            },
            gradientStyle,
          ]}
        >
          <CoralGradient preset="search" />
          <StarSky time={time} sparse />
        </Animated.View>
        {/* Outside the gradient, whose rounded corners clip. */}
        <View className="absolute left-0 right-0 top-0 h-[472px]">
          <CoralOverscroll preset="search" />
        </View>
        {nav}
        <View className="px-5 pb-2 pt-9">{status}</View>

        {roundPanel && (
          <Animated.View entering={rise(0)}>
            <View className="px-5 pt-14">{roundPanel}</View>
          </Animated.View>
        )}

        <Animated.View entering={rise(1)}>
          <View
            className="gap-3 px-5 pt-6"
            style={{
              paddingBottom: hero ? ACTION_FADE_TOP + BUTTON_HEIGHT + actionFadeBottom(insets.bottom) : 32,
            }}
          >
            {waiting}
          </View>
        </Animated.View>
      </ScrollView>

      {action && (
        <BottomActionFade id={noMatch ? 'dismiss-action-fade' : 'resume-action-fade'}>{action}</BottomActionFade>
      )}

      {overlays}
    </View>
  );
}
