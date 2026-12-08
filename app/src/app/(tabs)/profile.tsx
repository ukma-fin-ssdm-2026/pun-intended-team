// Written with the help of Claude
// AI Usage: Профіль tab from the Figma "Т4 Профіль" frame with the "П5 Вийти з акаунта" dialog, on mock data; reviewed
// by Daryna Halytska.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { signOut } from '@/api/session';
import type { Event } from '@/api/events';
import type { components } from '@/api/schema';
import { CardGrid } from '@/components/desktop/card-grid';
import { DesktopContainer } from '@/components/desktop/page-layout';
import { SafetySheet } from '@/components/matching/safety-sheet';
import { CometBlur } from '@/components/pictures/comet-blur';
import { ApiPicture } from '@/components/pictures/picture';
import { NetworkLink } from '@/components/profile/network-fields';
import { SignOutDialog } from '@/components/sign-out-dialog';
import { Button } from '@/components/ui/button';
import { CoralGradient } from '@/components/ui/coral-gradient';
import { EventCard } from '@/components/ui/event-card';
import { coverOf } from '@/components/ui/event-cover';
import { Icon } from '@/components/ui/icon';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { Spinner } from '@/components/ui/spinner';
import { BAR_HEIGHT, tabBarSafeArea } from '@/components/ui/tab-bar-shape';
import { formatEventDate } from '@/dates';
import { useFavorites } from '@/hooks/use-favorites';
import { useProfile } from '@/hooks/use-profile';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { useStatusBarStyle } from '@/hooks/use-status-bar-style';
import { COVER_BLUR, useStretchyCover } from '@/hooks/use-stretchy-cover';
import { plural } from '@/plural';
import { colors, shadows } from '@/styles/tokens';

// "01.1 Обкладинка": 200 px high with a 56 px top padding (9 px below the iPhone 14 status bar); the avatar overlaps its
// bottom 46 px. The page keeps 120 px under it for the tab bar.
const COVER_HEIGHT = 200;
const COVER_TOP = 56;
const GAP_BELOW_STATUS_BAR = 9;
const AVATAR_OVERLAP = 46;
const LIST_BOTTOM_GAP = 36;
const AVATAR = 92;
// The desktop page: a profile card on the left, whose cover keeps the phone's 390:200 whole, with the avatar half over
// its bottom; the tabs and their content on the right.
const DESKTOP_COVER_RATIO = 390 / 200;
const DESKTOP_CARD_WIDTH = 384;
const DESKTOP_GAP = 24;
const DESKTOP_TOP = 24;
const DESKTOP_AVATAR = 112;
const DESKTOP_BOTTOM = 48;
const DESKTOP_SAVED_COLUMNS = 2;
// Room around the cards inside each scrolling column, so their shadows are not cut off.
const SHADOW_ROOM = 8;
const columnPadding = {
  paddingTop: DESKTOP_TOP,
  paddingBottom: DESKTOP_BOTTOM,
  paddingHorizontal: SHADOW_ROOM,
};

// "Затемнення": black at 35% fading out by 60% of the cover.
function CoverShade() {
  return (
    <Svg width="100%" height={COVER_HEIGHT} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0 }}>
      <Defs>
        <LinearGradient id="profile-cover-shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset={0} stopColor="#000" stopOpacity={0.35} />
          <Stop offset={0.6} stopColor="#000" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#profile-cover-shade)" />
    </Svg>
  );
}

type LinkedAccount = components['schemas']['LinkedAccount'];

// "3 збережені події", "1 збережена подія", "5 збережених подій".
function savedLabel(count: number): string {
  return `${count} ${plural(count, ['збережена подія', 'збережені події', 'збережених подій'])}`;
}

const profileTabs = [
  { key: 'about', label: 'Про мене' },
  { key: 'saved', label: 'Збережені' },
] as const;

type ProfileTab = (typeof profileTabs)[number]['key'];

// "03 Вкладки профілю" of Т4 and П6.
function ProfileTabs({ active, onSelect }: { active: ProfileTab; onSelect: (tab: ProfileTab) => void }) {
  const isDesktop = useIsDesktop();
  return (
    <View
      accessibilityRole="tablist"
      className={`h-11 flex-row items-end border-b border-border-default ${isDesktop ? 'gap-8' : ''}`}
    >
      {profileTabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onSelect(tab.key)}
            className={`items-center gap-2 ${isDesktop ? '' : 'flex-1'}`}
          >
            <Text className={`font-inter-medium text-label ${selected ? 'text-text-primary' : 'text-text-secondary'}`}>
              {tab.label}
            </Text>
            <View
              className={`h-[3px] rounded-sm ${isDesktop ? 'self-stretch' : 'w-14'} ${selected ? 'bg-brand-coral' : ''}`}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

function SavedEvents({
  favorites,
  onOpen,
}: Readonly<{ favorites: ReturnType<typeof useFavorites>; onOpen: (id: string) => void }>) {
  const isDesktop = useIsDesktop();
  const { events } = favorites;
  if (favorites.loading) {
    return (
      <View className="items-center py-6">
        <Spinner size="lg" color={colors.brand.coral} />
      </View>
    );
  }
  if (favorites.error) {
    return (
      <View className="items-center gap-2 px-5 py-6">
        <Text className="text-center font-inter text-body text-text-secondary">
          Не вдалося завантажити збережені події
        </Text>
        <Pressable accessibilityRole="button" onPress={favorites.reload} hitSlop={8}>
          <Text className="font-inter-medium text-body text-brand-coral">Спробувати ще раз</Text>
        </Pressable>
      </View>
    );
  }
  const card = (event: Event) => (
    <EventCard
      key={event.id}
      title={event.title}
      category={event.category.name}
      dateLabel={formatEventDate(event.startsAt, event.startTimeKnown)}
      place={event.venue.name}
      cover={coverOf(event.imageUrl)}
      photo={event.photo}
      favorite
      onToggleFavorite={() => void favorites.toggle(event)}
      // The button opens the event page too, as on the catalog cards.
      onPress={() => onOpen(event.id)}
    />
  );
  return (
    <View className={isDesktop ? 'gap-4' : 'gap-4 px-5 pt-4'}>
      <Text className="font-inter text-caption text-text-secondary">{savedLabel(events.length)}</Text>
      {/* On a desktop, the catalog's cards in its grid. */}
      {isDesktop ? (
        <CardGrid items={events} keyOf={(event) => event.id} render={card} columns={DESKTOP_SAVED_COLUMNS} />
      ) : (
        events.map(card)
      )}
    </View>
  );
}

function MatchContacts({ linkedAccounts }: Readonly<{ linkedAccounts: LinkedAccount[] }>) {
  return (
    <View className="gap-2">
      <Text className="font-inter-medium text-label text-text-secondary">Контакти для метчів</Text>
      <View className="gap-1.5">
        {linkedAccounts.map((linked) => (
          <NetworkLink key={linked.network} {...linked} onOpen={(url) => void Linking.openURL(url)} />
        ))}
      </View>
    </View>
  );
}

// On a desktop the contacts are on the profile card, so this card leaves them out.
function AboutCard({ profile }: Readonly<{ profile: ReturnType<typeof useProfile> }>) {
  const desktop = useIsDesktop();
  if (profile.loading) {
    return (
      <View className="items-center py-6">
        <Spinner size="lg" color={colors.brand.coral} />
      </View>
    );
  }
  if (!profile.data) {
    return (
      <View className="items-center gap-2 py-6">
        <Text className="text-center font-inter text-body text-text-secondary">Не вдалося завантажити профіль</Text>
        <Pressable accessibilityRole="button" onPress={profile.reload} hitSlop={8}>
          <Text className="font-inter-semibold text-label text-brand-coral">Ще раз</Text>
        </Pressable>
      </View>
    );
  }
  const { description, interests, linkedAccounts } = profile.data;

  return (
    <View
      className={`overflow-hidden bg-surface-card ${desktop ? 'gap-4 rounded-[28px] p-6' : 'gap-2.5 rounded-[20px] px-4 py-3.5'}`}
      style={desktop ? { boxShadow: shadows.small } : undefined}
    >
      {description ? (
        <>
          <View className="gap-2">
            <Text className="font-inter-medium text-label text-text-secondary">Про себе</Text>
            <Text className="font-inter text-body text-text-primary">{description}</Text>
          </View>
          <View className="h-px bg-border-default" />
        </>
      ) : null}
      <View className="gap-2">
        <Text className="font-inter-medium text-label text-text-secondary">Інтереси</Text>
        <View className="flex-row flex-wrap gap-1.5">
          {interests.map((interest) => (
            <View key={interest.id} className="rounded-[14px] bg-brand-ink px-3 py-1.5">
              <Text className="font-inter-semibold text-tag text-text-on-dark">{interest.name}</Text>
            </View>
          ))}
        </View>
      </View>
      {!desktop && linkedAccounts.length > 0 && (
        <>
          <View className="h-px bg-border-default" />
          <MatchContacts linkedAccounts={linkedAccounts} />
        </>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  // Т4 shows "Про мене", П6 "Збережені"; С1 opens П6 with `saved`.
  const { saved } = useLocalSearchParams<{ saved?: string }>();
  const [chosenTab, setChosenTab] = useState<ProfileTab>('about');
  const tab = saved === '1' ? 'saved' : chosenTab;
  const selectTab = (next: ProfileTab) => {
    setChosenTab(next);
    if (saved) router.setParams({ saved: undefined });
  };
  const { snackbar, show } = useSnackbar();
  const favorites = useFavorites(show);
  useStatusBarStyle('light');
  const profile = useProfile();
  const isDesktop = useIsDesktop();
  const cover = useStretchyCover(COVER_HEIGHT, 'bottom');
  const nameBlock = profile.data && (
    <View className="gap-0.5">
      <Text className="font-inter-bold text-h1 text-text-primary">
        {profile.data.displayName}, {profile.data.age}
      </Text>
      {/* Figma shows the occupation here; without one, the username. */}
      <Text className="font-inter text-caption text-text-secondary">
        {profile.data.occupation || `@${profile.data.username}`}
      </Text>
    </View>
  );

  // The border is the colour behind the avatar: the page on a phone, the profile card on a desktop.
  const avatar = (size: number) => (
    <View
      className={`items-center justify-center overflow-hidden rounded-full border-4 ${isDesktop ? 'border-surface-card bg-surface-background' : 'border-surface-background bg-surface-card'}`}
      style={{ width: size, height: size }}
    >
      {profile.data?.photo ? (
        <ApiPicture image={profile.data.photo} />
      ) : (
        <Text className="font-inter-semibold text-title text-text-secondary">
          {profile.data?.displayName.charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );

  // The user's cover, or the default gradient once the profile shows there is none; light grey until then.
  const coverPicture = (
    <View className="absolute inset-0 bg-border-default">
      {profile.data?.cover ? (
        <ApiPicture image={profile.data.cover} />
      ) : (
        profile.data && <CoralGradient preset="cover" />
      )}
    </View>
  );

  const safetyLink = (
    <Pressable accessibilityRole="button" onPress={() => setSafetyOpen(true)} hitSlop={8}>
      <Text className="font-inter-medium text-label text-text-primary">Безпека</Text>
    </Pressable>
  );
  const signOutLink = (
    <Pressable accessibilityRole="button" onPress={() => setSignOutOpen(true)} hitSlop={8}>
      <Text className="font-inter-medium text-label text-brand-coral">Вийти з акаунта</Text>
    </Pressable>
  );
  const openEvent = (id: string) => router.push({ pathname: '/events/[id]', params: { id } });

  // DТ4: the profile card on the left (cover, avatar, name, the contacts for matches and the account's actions) and the
  // tabs on the right stay put; only what is under the tabs scrolls. The scrolling parts keep room for the shadows.
  const desktopPage = (
    <DesktopContainer style={{ flex: 1 }}>
      <View className="flex-1 flex-row" style={{ gap: DESKTOP_GAP - 2 * SHADOW_ROOM }}>
        <ScrollView
          style={{ width: DESKTOP_CARD_WIDTH + 2 * SHADOW_ROOM, flexGrow: 0, marginLeft: -SHADOW_ROOM }}
          contentContainerStyle={columnPadding}
          showsVerticalScrollIndicator={false}
        >
          <View className="overflow-hidden rounded-[28px] bg-surface-card" style={{ boxShadow: shadows.small }}>
            <View style={{ aspectRatio: DESKTOP_COVER_RATIO }}>{coverPicture}</View>
            <View className="gap-5 px-6 pb-6" style={{ marginTop: -DESKTOP_AVATAR / 2 }}>
              <View className="gap-3">
                {avatar(DESKTOP_AVATAR)}
                {nameBlock}
              </View>
              {profile.data && profile.data.linkedAccounts.length > 0 && (
                <MatchContacts linkedAccounts={profile.data.linkedAccounts} />
              )}
              <Button label="Редагувати профіль" variant="dark" onPress={() => router.push('/profile-edit')} />
              <View className="flex-row items-center justify-center gap-6">
                {safetyLink}
                {signOutLink}
              </View>
            </View>
          </View>
        </ScrollView>
        <View className="min-w-0 flex-1" style={{ marginRight: -SHADOW_ROOM, paddingTop: DESKTOP_TOP }}>
          <View style={{ paddingHorizontal: SHADOW_ROOM }}>
            <ProfileTabs active={tab} onSelect={selectTab} />
          </View>
          <ScrollView contentContainerStyle={[columnPadding, { paddingTop: 16 }]}>
            {tab === 'about' ? (
              <AboutCard profile={profile} />
            ) : (
              <SavedEvents favorites={favorites} onOpen={openEvent} />
            )}
          </ScrollView>
        </View>
      </View>
    </DesktopContainer>
  );

  const phonePage = (
    <Animated.ScrollView
      onScroll={cover.onScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: BAR_HEIGHT + tabBarSafeArea(insets.bottom) + LIST_BOTTOM_GAP,
      }}
    >
      <View
        className="flex-row items-start justify-between px-5"
        style={{
          height: COVER_HEIGHT,
          paddingTop: Math.max(COVER_TOP, insets.top + GAP_BELOW_STATUS_BAR),
          marginBottom: -AVATAR_OVERLAP,
        }}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, cover.style]}>
          {coverPicture}
          {cover.blurs && profile.data?.cover && (
            <CometBlur pull={cover.pull}>
              <ApiPicture image={profile.data.cover} blur={COVER_BLUR} />
            </CometBlur>
          )}
          <CoverShade />
        </Animated.View>
        <Text accessibilityRole="header" className="font-inter-semibold text-title text-text-on-dark">
          Мій профіль
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Редагувати"
          onPress={() => router.push('/profile-edit')}
          className="size-10 items-center justify-center rounded-[20px] bg-white/[0.16]"
        >
          <Icon name="gallery-edit" size={20} color={colors.text['on-dark']} />
        </Pressable>
      </View>

      {/* The row overlaps the cover's bottom, so its empty part lets the cover's edit button be pressed. */}
      <View className="pl-5" pointerEvents="box-none">
        {avatar(AVATAR)}
      </View>

      <View className="gap-3 px-5 pt-3.5">
        {nameBlock}
        <ProfileTabs active={tab} onSelect={selectTab} />
        {tab === 'about' && <AboutCard profile={profile} />}
      </View>

      {tab === 'about' ? (
        // Pinned above the tab bar; a long profile pushes it down and it scrolls with the page.
        <View className="flex-1 flex-row items-end justify-center gap-6 px-5 pt-2.5">
          {safetyLink}
          {signOutLink}
        </View>
      ) : (
        <SavedEvents favorites={favorites} onOpen={openEvent} />
      )}
    </Animated.ScrollView>
  );

  return (
    <View className="flex-1 bg-surface-background">
      {isDesktop ? desktopPage : phonePage}

      <SafetySheet visible={safetyOpen} onClose={() => setSafetyOpen(false)} onConfirm={() => setSafetyOpen(false)} />
      <SignOutDialog
        visible={signOutOpen}
        icon="user"
        note="Твої метчі, запити й контакти збережуться. Повернутися можна будь-коли."
        onClose={() => setSignOutOpen(false)}
        onSignOut={() => {
          setSignOutOpen(false);
          void signOut();
          // Signing out starts a new history on the onboarding, so back cannot return to the account.
          if (router.canDismiss()) router.dismissAll();
          router.replace('/onboarding');
        }}
      />
      {snackbar && <Snackbar {...snackbar} />}
    </View>
  );
}
