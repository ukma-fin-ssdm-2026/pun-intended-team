// Written with the help of Claude
// AI Usage: place picker from the Figma "Д2.1 Новий допис · Місце на мапі" frame; reviewed by Daryna Halytska. The
// loading and failed lookups have no Figma frame: a spinner in the card, and the name field of the venue form. The
// search's suggestions have none either: a white list under the field, as the map's venue card.
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PlaceSuggestion } from '@/api/places';
import { DesktopRouteDialog } from '@/components/desktop/route-dialog';
import { MAP_SEARCH_ICON } from '@/components/map-background';
import { KYIV_CENTER, type MapPoint } from '@/components/map/kyiv';
import { PointPickerMap } from '@/components/map/point-picker-map';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { SearchField } from '@/components/ui/search-field';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { TextField } from '@/components/ui/text-field';
import { usePlaceLookup } from '@/hooks/use-place-lookup';
import { usePlaceSearch } from '@/hooks/use-place-search';
import { useStatusBarStyle } from '@/hooks/use-status-bar-style';
import { pickPlace, usePickedPlace } from '@/state/post-place';
import { useSession } from '@/state/session';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { colors } from '@/styles/tokens';

// "01 Пошук": top padding 56 in the iPhone 14 frame (9 px below its status bar). "02 Обране місце" has a 34 px bottom
// padding.
const SEARCH_TOP = 56;
const GAP_BELOW_STATUS_BAR = 9;
const CARD_BOTTOM = 34;
// Figma DROP_SHADOW values (radius as the CSS blur).
const SEARCH_SHADOW = '0px 4px 14px rgba(0, 0, 0, 0.08)';
const DROP_PIN_SHADOW = '0px 6px 12px rgba(0, 0, 0, 0.25)';
// "Мітка / Обране місце": a 48 px pin. It stands over the map's centre, the point that is picked.
const PIN_SIZE = 48;
// The API's limits, after it trims the text.
const NAME_MAX = 100;
const ADDRESS_MAX = 200;
const SEARCH_HEIGHT = 50;
// About five suggestions; more scroll.
const SUGGESTIONS_MAX_HEIGHT = 300;
// A suggestion stays picked while the map rests within about 10 m of it; a drag further names the new point.
const STILL_THERE = 0.0001;
// In the desktop dialog the search and the card keep 20 px from its edges, as the dialog has no status bar or home
// indicator.
const DIALOG_PADDING = 20;

// OpenStreetMap's names and addresses can be longer than the API takes; the picker keeps the start.
function fit(text: string, max: number): string {
  return text.trim().slice(0, max).trim();
}

const near = (a: MapPoint, b: MapPoint) =>
  Math.abs(a.lat - b.lat) < STILL_THERE && Math.abs(a.lng - b.lng) < STILL_THERE;

function SuggestionRow({ suggestion, onPress }: { suggestion: PlaceSuggestion; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="flex-row items-center gap-3 py-2.5">
      <View className="size-9 items-center justify-center rounded-xl bg-brand-coral-soft">
        <Icon name={suggestion.venueId ? 'building' : 'pin'} size={18} color={colors.brand.coral} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-inter-medium text-body text-text-primary">
          {suggestion.name}
        </Text>
        {suggestion.address ? (
          <Text numberOfLines={1} className="font-inter text-caption text-text-secondary">
            {suggestion.address}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function PostPlaceScreenContent() {
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isGuest } = useSession();
  const picked = usePickedPlace();
  const [query, setQuery] = useState('');
  const [point, setPoint] = useState<MapPoint>(picked?.location ?? KYIV_CENTER);
  const [typedName, setTypedName] = useState('');
  // A suggestion picked in the search names the place until the map is dragged away from it.
  const [chosen, setChosen] = useState<PlaceSuggestion>();
  const [target, setTarget] = useState<MapPoint>();
  const [listOpen, setListOpen] = useState(false);
  const search = usePlaceSearch(listOpen ? query : '');
  const { snackbar, show } = useSnackbar();
  const [shownFailure, setShownFailure] = useState(false);
  if (search.status === 'failed' && !shownFailure) {
    setShownFailure(true);
    show({ tone: 'error', title: 'Пошук місця не вдався', note: 'Спробуй ще раз або посунь мапу' });
  } else if (search.status !== 'failed' && shownFailure) {
    setShownFailure(false);
  }
  const lookup = usePlaceLookup(chosen ? undefined : point);
  const loading = !chosen && (lookup.status === 'idle' || lookup.status === 'loading');
  // Nothing found there, or OpenStreetMap cannot be reached: the user names the place.
  const failed = lookup.status === 'not-found' || lookup.status === 'unavailable';
  useStatusBarStyle('dark');

  // The post editor is for signed-in users only, and so is the lookup.
  if (isGuest) return <Redirect href="/announcements" />;

  // Opened straight from a link, the screen has no history; it goes to the post editor on Т3, where Д2.1 comes from.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/announcements'));

  const found = chosen ?? lookup.place;
  // A typed name keeps to NAME_MAX through the field's maxLength.
  const name = found ? fit(found.name, NAME_MAX) : typedName.trim();
  const address = found ? fit(found.address, ADDRESS_MAX) : '';
  const canPick = !loading && name.length > 0;
  const searchTop = isDesktop ? DIALOG_PADDING : Math.max(SEARCH_TOP, insets.top + GAP_BELOW_STATUS_BAR);

  const moveTo = (suggestion: PlaceSuggestion) => {
    Keyboard.dismiss();
    setListOpen(false);
    setQuery(suggestion.name);
    setChosen(suggestion);
    setPoint(suggestion.location);
    setTarget({ ...suggestion.location });
  };

  const onMove = (center: MapPoint) => {
    if (chosen && !near(center, chosen.location)) setChosen(undefined);
    setPoint(center);
  };

  const choose = () => {
    pickPlace({ name, address, location: point });
    goBack();
  };

  return (
    <View className="flex-1 bg-[#ECECE7]">
      {/* "Перетягни мапу, щоб уточнити точку": the map moves under the pin, which stays where it is. */}
      <PointPickerMap initial={point} onMove={onMove} target={target} />
      <View
        className="absolute items-center justify-center rounded-3xl border-[3px] border-surface-card bg-brand-coral"
        pointerEvents="none"
        style={{
          width: PIN_SIZE,
          height: PIN_SIZE,
          left: '50%',
          top: '50%',
          marginLeft: -PIN_SIZE / 2,
          marginTop: -PIN_SIZE / 2,
          boxShadow: DROP_PIN_SHADOW,
        }}
      >
        <Icon name="pin" size={22} color={colors.text['on-dark']} />
      </View>

      <View className="flex-row items-start gap-2.5 px-5" style={{ paddingTop: searchTop }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Назад"
          onPress={goBack}
          className="size-[50px] items-center justify-center rounded-[25px] bg-surface-card"
        >
          <Icon name="arrow-left" size={20} />
        </Pressable>
        <View className="flex-1 rounded-2xl bg-surface-card" style={{ boxShadow: SEARCH_SHADOW }}>
          <SearchField
            placeholder="Пошук адреси"
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setListOpen(true);
            }}
            iconColor={MAP_SEARCH_ICON}
            autoCorrect={false}
          />
        </View>
      </View>

      <View
        className={`absolute bottom-0 left-0 right-0 items-center gap-4 rounded-t-[28px] bg-surface-card px-5 ${isDesktop ? 'pt-5' : 'pt-3'}`}
        style={{ paddingBottom: isDesktop ? DIALOG_PADDING : Math.max(CARD_BOTTOM, insets.bottom) }}
      >
        {!isDesktop && <View className="h-1 w-10 rounded-sm bg-border-default" />}
        <View className="flex-row items-center gap-3.5 self-stretch">
          <View className="size-11 items-center justify-center rounded-[14px] bg-brand-coral">
            <Icon name="pin" size={22} color={colors.text['on-dark']} />
          </View>
          <View className="flex-1 gap-0.5">
            {loading ? (
              <ActivityIndicator
                accessibilityLabel="Шукаємо місце"
                size="small"
                color={colors.brand.coral}
                className="self-start"
              />
            ) : found ? (
              <>
                <Text numberOfLines={1} className="font-inter-medium text-body text-text-primary">
                  {found.name}
                </Text>
                {found.address ? (
                  <Text numberOfLines={1} className="font-inter text-caption text-text-secondary">
                    {found.address}
                  </Text>
                ) : null}
              </>
            ) : (
              <Text className="font-inter text-caption text-text-secondary">
                Не вдалося визначити місце. Назви його сам.
              </Text>
            )}
          </View>
        </View>
        {failed && !chosen && (
          <View className="self-stretch">
            <TextField label="Назва місця" value={typedName} onChangeText={setTypedName} maxLength={NAME_MAX} />
          </View>
        )}
        <Text className="self-stretch font-inter text-caption text-text-secondary">
          Перетягни мапу, щоб уточнити точку
        </Text>
        {/* "Обрати місце" returns to the post editor (Д2) with the place. */}
        <View className="self-stretch">
          <Button label="Обрати місце" disabled={!canPick} onPress={choose} />
        </View>
      </View>

      {/* Over the map and the card, under the search field. */}
      {listOpen && search.status !== 'idle' && search.status !== 'failed' && (
        <View
          className="absolute left-5 right-5 rounded-[20px] bg-surface-card px-4 py-1"
          style={{
            top: searchTop + SEARCH_HEIGHT + 8,
            boxShadow: SEARCH_SHADOW,
          }}
        >
          {search.status === 'loading' ? (
            <ActivityIndicator
              accessibilityLabel="Шукаємо"
              size="small"
              color={colors.brand.coral}
              className="self-start py-3"
            />
          ) : search.status === 'done' && search.items.length === 0 ? (
            <Text className="py-3 font-inter text-caption text-text-secondary">
              Нічого не знайшли в Києві. Спробуй іншу назву або посунь мапу.
            </Text>
          ) : (
            <ScrollView style={{ maxHeight: SUGGESTIONS_MAX_HEIGHT }} keyboardShouldPersistTaps="handled">
              {(search.items ?? []).map((suggestion, index) => (
                <View key={`${suggestion.venueId ?? 'map'}-${suggestion.location.lat}-${suggestion.location.lng}`}>
                  {index > 0 && <View className="h-px bg-border-default" />}
                  <SuggestionRow suggestion={suggestion} onPress={() => moveTo(suggestion)} />
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {snackbar && <Snackbar {...snackbar} />}
    </View>
  );
}

// DД2.1 on a desktop: a dialog over the page it was opened from.
export default function PostPlaceScreen() {
  return (
    <DesktopRouteDialog fallback="/announcements">
      <PostPlaceScreenContent />
    </DesktopRouteDialog>
  );
}
