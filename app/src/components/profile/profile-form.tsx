// Written with the help of Claude
// AI Usage: shared parts of the Figma profile forms ("П1 Редагувати профіль", "В7" and "В8 Заповнення профілю");
// reviewed by Daryna Halytska.
import { useRouter, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { components } from '@/api/schema';
import { DesktopAuthFrame } from '@/components/desktop/auth-frame';
import { DesktopContainer } from '@/components/desktop/page-layout';
import { BottomActionFade } from '@/components/ui/bottom-action-fade';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { RadioOption } from '@/components/ui/radio-option';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { useStatusBarStyle } from '@/hooks/use-status-bar-style';
import { colors, shadows } from '@/styles/tokens';

// "01 Навігація": top padding 56 in the iPhone 14 frame (9 px below its status bar). "04 Дія": padding 16 / 20 / 34 / 20
// around the 52 px button; the form keeps 110 px under it.
const NAV_TOP = 56;
const GAP_BELOW_STATUS_BAR = 9;
const ACTION_TOP = 16;
const ACTION_BOTTOM = 34;
const BUTTON_HEIGHT = 52;
const FORM_BOTTOM_GAP = 110 - (ACTION_TOP + BUTTON_HEIGHT + ACTION_BOTTOM) + 34;
// Desktop: a sign-up step keeps 32 px inside its card, as the sign-in card does; DП1 is a 720 px column 40 px under the
// header, with 48 px under it.
const DESKTOP_CARD_TOP = 20;
const DESKTOP_COLUMN = 720;
const DESKTOP_TOP = 40;
const DESKTOP_BOTTOM = 48;

type Interest = components['schemas']['Interest'];
type CommunicationFormat = components['schemas']['CommunicationFormat'];
type Gender = components['schemas']['Gender'];

export const MIN_INTERESTS = 3;

// As the API checks it.
export function isValidUsername(username: string) {
  return /^[A-Za-z0-9][A-Za-z0-9._]{2,29}$/.test(username.trim());
}

type NavProps =
  // П1: a title between the back button and the spacer. On a desktop the back link above the title names where it leads.
  | { title: string; backLabel?: string; step?: never }
  // В7, В8: "Крок 1 з 2", the progress bar and "Чернетку збережено".
  | { step: { current: number; total: number }; title?: never; backLabel?: never };

type FormNavProps = NavProps & {
  // Where back leads when there is no history, e.g. after the page was reloaded on the web.
  backTo: Href;
};

function FormNav({ title, step, backTo }: Readonly<FormNavProps>) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();

  return (
    <View
      className="gap-2 px-5 pb-4"
      style={{ paddingTop: isDesktop ? DESKTOP_CARD_TOP : Math.max(NAV_TOP, insets.top + GAP_BELOW_STATUS_BAR) }}
    >
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Назад"
          onPress={() => (router.canGoBack() ? router.back() : router.replace(backTo))}
          className="size-10 items-center justify-center rounded-[20px] bg-surface-background"
        >
          <Icon name="arrow-left" size={20} />
        </Pressable>
        {step ? (
          <Text className="font-inter-medium text-label text-text-primary">
            Крок {step.current} з {step.total}
          </Text>
        ) : (
          <Text accessibilityRole="header" className="font-inter-semibold text-title text-text-primary">
            {title}
          </Text>
        )}
        <View className="size-10" />
      </View>
      {step && (
        <>
          <View className="flex-row gap-1.5">
            {Array.from({ length: step.total }, (_, index) => (
              <View
                key={index}
                className={`h-1 flex-1 rounded-sm ${index < step.current ? 'bg-brand-coral' : 'bg-border-default'}`}
              />
            ))}
          </View>
          <View className="flex-row justify-end overflow-hidden">
            <Text className="font-inter text-caption text-text-secondary">Чернетку збережено</Text>
          </View>
        </>
      )}
    </View>
  );
}

type FormScreenProps = FormNavProps & {
  children: ReactNode;
  action: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean };
};

// A white form under the navigation, with the screen's main button pinned to the bottom.
export function FormScreen({ action, children, ...nav }: Readonly<FormScreenProps>) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  useStatusBarStyle('dark');
  const actionBottom = Math.max(ACTION_BOTTOM, insets.bottom);

  if (isDesktop) {
    const button = (
      <Button
        label={action.label}
        variant="dark"
        onPress={action.onPress}
        disabled={action.disabled}
        loading={action.loading}
      />
    );
    // DВ7, DВ8: a sign-up step is a card on the gradient, with its navigation inside.
    if (nav.step) {
      return (
        <DesktopAuthFrame>
          <View className="px-3 pt-3">
            <FormNav {...(nav as FormNavProps)} />
            {children}
            <View className="px-5 pb-8 pt-6">{button}</View>
          </View>
        </DesktopAuthFrame>
      );
    }
    // DП1: a column under the desktop header: the title, the form's cards (FormCard), and the button that ends them.
    return (
      <ScrollView className="flex-1 bg-surface-background" keyboardShouldPersistTaps="handled">
        <DesktopContainer style={{ paddingTop: DESKTOP_TOP, paddingBottom: DESKTOP_BOTTOM }}>
          <View className="w-full gap-6 self-center" style={{ maxWidth: DESKTOP_COLUMN }}>
            <View className="items-start gap-1.5">
              <Pressable
                accessibilityRole="link"
                onPress={() => (router.canGoBack() ? router.back() : router.replace(nav.backTo))}
                className="group flex-row items-center gap-1.5"
              >
                <Icon name="arrow-left" size={16} color={colors.text.secondary} />
                <Text className="font-inter-medium text-label text-text-secondary group-hover:text-text-primary">
                  {nav.backLabel ?? 'Назад'}
                </Text>
              </Pressable>
              <Text accessibilityRole="header" className="font-inter-bold text-desktop-h1 text-text-primary">
                {nav.title}
              </Text>
            </View>
            {children}
            <View className="flex-row justify-end">{button}</View>
          </View>
        </DesktopContainer>
      </ScrollView>
    );
  }

  return (
    <View className="flex-1 bg-surface-card">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: ACTION_TOP + BUTTON_HEIGHT + actionBottom + FORM_BOTTOM_GAP - ACTION_BOTTOM,
        }}
      >
        <FormNav {...(nav as FormNavProps)} />
        {children}
      </ScrollView>

      <BottomActionFade id="form-action-fade">
        <Button
          label={action.label}
          variant="dark"
          onPress={action.onPress}
          disabled={action.disabled}
          loading={action.loading}
        />
      </BottomActionFade>
    </View>
  );
}

// A section of the desktop П1 form: a white card in the column. Its content keeps its own 20 px sides.
export function FormCard({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <View className="rounded-[28px] bg-surface-card px-3 py-6" style={{ boxShadow: shadows.small }}>
      {children}
    </View>
  );
}

type InterestPickerProps = {
  options: Interest[];
  // Interest ids.
  selected: string[];
  onToggle: (id: string) => void;
  // The note on the right of "Інтереси *", e.g. "обрано 3".
  note: string;
  // "+ ще" opens the full list (П1.2); without a handler, while the list loads, it is dimmed.
  onMore?: () => void;
  // Set when the full list could not be loaded: "+ ще" becomes a coral "Повторити" with the error mark (REL-07).
  onRetry?: () => void;
};

// "Інтереси": selected chips are dark with a check; "+ ще" ends the list.
export function InterestPicker({ options, selected, onToggle, note, onMore, onRetry }: Readonly<InterestPickerProps>) {
  return (
    <View className="gap-2.5">
      <View className="flex-row items-start justify-between">
        {/* Both texts keep one line, as in Figma, so the note never wraps under the title. */}
        <Text numberOfLines={1} className="shrink-0 font-inter-semibold text-title text-text-primary">
          Інтереси <Text className="text-brand-coral">*</Text>
        </Text>
        <Text numberOfLines={1} className="shrink-0 font-inter text-caption text-text-secondary">
          {note}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {options.map((interest) => {
          const isSelected = selected.includes(interest.id);
          return (
            <Pressable
              key={interest.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected }}
              onPress={() => onToggle(interest.id)}
              className={`flex-row items-center gap-1.5 rounded-[18px] py-2 pr-3.5 ${
                isSelected ? 'bg-brand-ink pl-2.5' : 'bg-surface-background pl-3.5'
              }`}
            >
              {isSelected && <Icon name="chip-check" size={14} color={colors.text['on-dark']} />}
              <Text
                className={`font-inter-medium text-label ${isSelected ? 'text-text-on-dark' : 'text-text-primary'}`}
              >
                {interest.name}
              </Text>
            </Pressable>
          );
        })}
        {onRetry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Не вдалося завантажити інтереси. Повторити"
            onPress={onRetry}
            className="flex-row items-center gap-1.5 rounded-[18px] bg-brand-coral-soft py-2 pl-2 pr-3.5"
          >
            {/* The error mark of the snackbar, at chip size. */}
            <View className="size-5 items-center justify-center rounded-full bg-brand-coral">
              <Icon name="danger" size={12} color={colors.text['on-dark']} />
            </View>
            <Text className="font-inter-medium text-label text-brand-coral">Повторити</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={!onMore}
            onPress={onMore}
            className={`rounded-[18px] bg-surface-background px-3.5 py-2 ${onMore ? '' : 'opacity-45'}`}
          >
            <Text className="font-inter-medium text-label text-text-primary">+ ще</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// As many chips as Figma shows before "+ ще".
const INTEREST_CHIPS = 7;

// A number in [0, 1) for an id, fixed for a seed, so a shuffle stays the same across renders.
function rank(id: string, seed: number): number {
  let hash = Math.floor(seed * 2 ** 31);
  for (const char of id) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 2654435761);
  return (hash >>> 0) / 2 ** 32;
}

// The chips before "+ ще": what was chosen when the screen opened, then random others up to INTEREST_CHIPS. The set is
// fixed for the visit, so a chip does not move or vanish when tapped; one chosen later on П1.2 is added at the end.
export function useInterestChips(all: Interest[], selected: string[]): Interest[] {
  const [seed] = useState(Math.random);
  const [chosenAtStart] = useState(selected);
  const chosen = all.filter((interest) => chosenAtStart.includes(interest.id));
  const others = all
    .filter((interest) => !chosenAtStart.includes(interest.id))
    .sort((a, b) => rank(a.id, seed) - rank(b.id, seed));
  const shown = [...chosen, ...others.slice(0, Math.max(0, INTEREST_CHIPS - chosen.length))];
  const shownIds = new Set(shown.map((interest) => interest.id));
  return [...shown, ...all.filter((interest) => selected.includes(interest.id) && !shownIds.has(interest.id))];
}

const formats: { value: CommunicationFormat; title: string; icon: IconName }[] = [
  { value: 'friends', title: 'Нові друзі', icon: 'user' },
  { value: 'dating', title: 'Побачення', icon: 'heart' },
  { value: 'company', title: 'Компанія на подію', icon: 'ticket' },
];

export function FormatPicker({
  value,
  onChange,
}: Readonly<{
  value: CommunicationFormat | null;
  onChange: (value: CommunicationFormat) => void;
}>) {
  return (
    <View className="gap-2.5">
      <Text className="font-inter-semibold text-title text-text-primary">
        Кого шукаєш? <Text className="text-brand-coral">*</Text>
      </Text>
      <View accessibilityRole="radiogroup" className="gap-2.5">
        {formats.map((format) => (
          <RadioOption
            key={format.value}
            icon={format.icon}
            title={format.title}
            selected={value === format.value}
            onPress={() => onChange(format.value)}
          />
        ))}
      </View>
    </View>
  );
}

export function toggleInList(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

// The user's gender and, for "Інше", their own words for it.
export type GenderAnswer = { gender: Gender | null; description: string };

// As the API caps it.
const GENDER_DESCRIPTION_MAX = 50;

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'female', label: 'Жінка' },
  { value: 'male', label: 'Чоловік' },
  { value: 'other', label: 'Інше' },
];

// A gender is picked, and "Інше" has words for it.
export function isGenderComplete({ gender, description }: GenderAnswer) {
  return gender !== null && (gender !== 'other' || description.trim().length > 0);
}

// What PATCH /me/profile takes: the description goes only with "other", which needs it.
export function genderFields({ gender, description }: GenderAnswer) {
  if (!gender) return {};
  return gender === 'other' ? { gender, genderDescription: description.trim() } : { gender };
}

// "Поле / Гендер": Жінка / Чоловік / Інше; the picked segment is dark with a check. "Інше" opens a field for the
// user's own words under the segments.
export function GenderField({
  value,
  onChange,
}: Readonly<{ value: GenderAnswer; onChange: (value: GenderAnswer) => void }>) {
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const missing = value.gender === 'other' && !value.description.trim();
  const error = touched && missing ? 'Впиши, як ти себе визначаєш' : undefined;
  const border = error ? 'border-brand-coral' : focused ? 'border-brand-ink' : 'border-transparent';

  return (
    <View className="gap-1.5">
      <Text className="font-inter text-caption text-text-secondary">
        Гендер<Text className="text-brand-coral"> *</Text>
      </Text>
      <View accessibilityRole="radiogroup" className="h-[52px] flex-row gap-1 rounded-2xl bg-surface-background p-1">
        {genderOptions.map((option) => {
          const selected = value.gender === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange({ ...value, gender: option.value })}
              className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl ${selected ? 'bg-brand-ink' : ''}`}
              style={selected ? { boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.12)' } : undefined}
            >
              {selected && <Icon name="chip-check" size={14} color={colors.text['on-dark']} />}
              <Text className={`font-inter-medium text-label ${selected ? 'text-text-on-dark' : 'text-text-primary'}`}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {value.gender === 'other' && (
        <>
          <View className={`h-[52px] justify-center rounded-2xl border-[1.5px] bg-surface-background px-4 ${border}`}>
            <TextInput
              accessibilityLabel="Свій гендер"
              placeholder="Як ти себе визначаєш?"
              placeholderTextColor={colors.text.secondary}
              value={value.description}
              onChangeText={(description) => onChange({ ...value, description })}
              maxLength={GENDER_DESCRIPTION_MAX}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                setTouched(true);
              }}
              className="font-inter text-body text-text-primary"
            />
          </View>
          {error && <Text className="font-inter text-caption text-brand-coral">{error}</Text>}
        </>
      )}
    </View>
  );
}
