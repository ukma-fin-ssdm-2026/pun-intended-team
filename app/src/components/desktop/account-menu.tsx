// Written with the help of Claude
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { signOut } from '@/api/session';
import { ApiPicture } from '@/components/pictures/picture';
import { SignOutDialog } from '@/components/sign-out-dialog';
import { Icon } from '@/components/ui/icon';
import { useProfile } from '@/hooks/use-profile';
import { colors, shadows } from '@/styles/tokens';

const MENU_ID = 'account-menu';
const MENU_WIDTH = 240;

const itemClass = 'px-4 py-2.5 outline-none hover:bg-surface-background focus-visible:bg-surface-background';

// The avatar of the desktop header and its menu: a menu button that closes on a click outside, on Esc and on Tab, and
// moves between its items with the arrow keys.
export function AccountMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const profile = useProfile();
  // The page the menu was opened on: moving to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const [signOutOpen, setSignOutOpen] = useState(false);
  const container = useRef<View>(null);
  const trigger = useRef<View>(null);
  const items = useRef<(View | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus();
    const root = container.current as unknown as HTMLElement | null;
    const onPointerDown = (event: PointerEvent) => {
      if (!root?.contains(event.target as Node)) setOpenOn(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const list = items.current.filter((item): item is View => item !== null);
      const current = list.indexOf(document.activeElement as unknown as View);
      const move = (index: number) => {
        event.preventDefault();
        list[(index + list.length) % list.length]?.focus();
      };
      if (event.key === 'Escape') {
        setOpenOn(null);
        trigger.current?.focus();
      } else if (event.key === 'Tab') setOpenOn(null);
      else if (event.key === 'ArrowDown') move(current + 1);
      else if (event.key === 'ArrowUp') move(current - 1);
      else if (event.key === 'Home') move(0);
      else if (event.key === 'End') move(list.length - 1);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const choose = (action: () => void) => () => {
    setOpenOn(null);
    action();
  };

  const entries = [
    { label: 'Профіль', onPress: choose(() => router.navigate('/profile')) },
    { label: 'Редагувати профіль', onPress: choose(() => router.navigate('/profile-edit')) },
    { label: 'Вийти', onPress: choose(() => setSignOutOpen(true)), danger: true },
  ];

  const photo = profile.data?.photo;
  const initial = profile.data?.displayName.trim().charAt(0).toUpperCase();

  return (
    <View ref={container}>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel="Акаунт"
        aria-expanded={open}
        aria-controls={MENU_ID}
        // A web-only attribute that React Native's types do not list.
        {...({ 'aria-haspopup': 'menu' } as object)}
        onPress={() => setOpenOn(open ? null : pathname)}
        className="size-11 items-center justify-center overflow-hidden rounded-full bg-brand-coral-soft hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {photo ? (
          <ApiPicture image={photo} />
        ) : initial ? (
          <Text className="font-inter-semibold text-[17px] text-brand-coral">{initial}</Text>
        ) : (
          <Icon name="user" size={20} color={colors.brand.coral} />
        )}
      </Pressable>

      {open && (
        <View
          nativeID={MENU_ID}
          role="menu"
          className="absolute right-0 top-full mt-2 overflow-hidden rounded-2xl border border-border-default bg-surface-card py-1.5"
          style={{ width: MENU_WIDTH, boxShadow: shadows.medium }}
        >
          {entries.map((entry, index) => (
            <View key={entry.label}>
              {entry.danger && <View className="my-1.5 h-px bg-border-default" />}
              <Pressable
                ref={(item) => {
                  items.current[index] = item;
                }}
                role="menuitem"
                onPress={entry.onPress}
                className={itemClass}
              >
                <Text
                  className={`font-inter-medium text-body ${entry.danger ? 'text-brand-coral' : 'text-text-primary'}`}
                >
                  {entry.label}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <SignOutDialog
        visible={signOutOpen}
        icon="user"
        note="Твої метчі, запити й контакти збережуться. Повернутися можна будь-коли."
        onClose={() => setSignOutOpen(false)}
        onSignOut={() => {
          setSignOutOpen(false);
          void signOut();
          // As in the profile tab: signing out starts a new history on the onboarding.
          if (router.canDismiss()) router.dismissAll();
          router.replace('/onboarding');
        }}
      />
    </View>
  );
}
