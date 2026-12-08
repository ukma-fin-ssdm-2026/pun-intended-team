// Written with the help of Claude
// AI Usage: "Desktop / Шапка" from the Figma desktop frames, with the guest's "Увійти" of the "Гість" catalog frame;
// reviewed by Daryna Halytska.
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { loadNotifications } from '@/api/notifications';
import { AccountMenu } from '@/components/desktop/account-menu';
import { DesktopContainer } from '@/components/desktop/page-layout';
import { Icon } from '@/components/ui/icon';
import { signedInTabs, tabs, type TabName } from '@/components/ui/tab-bar';
import { unreadCount, useNotificationsState } from '@/state/notifications';
import { openGuestDialog, useSession } from '@/state/session';
import { colors, desktop, shadows } from '@/styles/tokens';

export type DesktopSection = TabName | 'none';

const tabHrefs: Record<TabName, Href> = {
  events: '/',
  map: '/map',
  matches: '/matches',
  announcements: '/announcements',
  profile: '/profile',
};

// The header has no Профіль item: the avatar's menu opens the profile.
const navigation = tabs.filter((tab) => tab.name !== 'profile');

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

type Props = {
  active: DesktopSection;
  // Without fill the header lies over the gradient of the page under it.
  filled: boolean;
};

export function DesktopHeader({ active, filled }: Props) {
  const router = useRouter();
  const { isGuest, signedIn } = useSession();
  const inbox = useNotificationsState();
  const hasUnread = inbox.status === 'loaded' && unreadCount(inbox.notifications) > 0;

  useEffect(() => {
    if (signedIn) void loadNotifications();
  }, [signedIn]);

  // The same rules as the tab bar: a guest is asked to sign in before the tabs that need an account.
  const open = (tab: TabName) => {
    if (isGuest && signedInTabs.includes(tab)) {
      openGuestDialog();
      return;
    }
    router.navigate(tabHrefs[tab]);
  };

  return (
    <View
      accessibilityRole="header"
      className={`transition-[background-color,box-shadow] duration-200 ${filled ? 'bg-brand-ink' : ''}`}
      style={{ boxShadow: filled ? shadows.medium : 'none' }}
    >
      <DesktopContainer style={{ height: desktop.headerHeight, flexDirection: 'row', alignItems: 'center', gap: 40 }}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Події"
          onPress={() => open('events')}
          className={`rounded-lg ${focusRing}`}
        >
          <Text className="font-logo text-logo text-text-on-dark">Nearby</Text>
        </Pressable>

        <View accessibilityRole="tablist" className="flex-1 flex-row gap-1">
          {navigation.map((tab) => {
            const selected = tab.name === active;
            return (
              <Pressable
                key={tab.name}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => open(tab.name)}
                className={`group flex-row items-center gap-2 rounded-full px-[18px] py-2.5 ${
                  selected ? 'bg-brand-coral' : 'hover:bg-white/10'
                }`}
              >
                <Icon
                  name={tab.icon}
                  size={20}
                  color={selected ? colors.text['on-dark'] : colors.text['on-dark-muted']}
                />
                <Text
                  className={`font-inter-medium text-body ${
                    selected ? 'text-text-on-dark' : 'text-text-on-dark-muted group-hover:text-text-on-dark'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {signedIn ? (
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={hasUnread ? 'Сповіщення, є нові' : 'Сповіщення'}
              onPress={() => router.navigate('/notifications')}
              className={`size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 ${focusRing}`}
            >
              <Icon name="bell" size={20} color={colors.text['on-dark']} />
              {hasUnread && <View className="absolute right-3 top-2.5 size-2 rounded-full bg-brand-coral" />}
            </Pressable>
            <AccountMenu />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={openGuestDialog}
            className={`h-11 items-center justify-center rounded-full bg-surface-card px-6 hover:bg-border-default ${focusRing}`}
          >
            <Text className="font-inter-semibold text-button-sm text-text-primary">Увійти</Text>
          </Pressable>
        )}
      </DesktopContainer>
    </View>
  );
}
