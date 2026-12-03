// Written with the help of Claude
// AI Usage: development gallery of the base components with mock data; reviewed by Daryna Halytska.
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EventCard } from '@/components/ui/event-card';
import { EventCardSkeleton } from '@/components/ui/event-card-skeleton';
import { FilterChip } from '@/components/ui/filter-chip';
import { Icon, iconNames } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { SearchField } from '@/components/ui/search-field';
import { TabBar, type TabName } from '@/components/ui/tab-bar';
import { TextField } from '@/components/ui/text-field';
import { Toggle } from '@/components/ui/toggle';
import { JoinRequestSheet } from '@/components/announcements/join-request-sheet';
import { MutualMatchHero, mutualTitles } from '@/components/matching/mutual-match';
import { formatEventDate } from '@/dates';
import { mockJoinRequest } from '@/mocks/announcements';
import { findMockEvent, mockCategories, mockDistricts, mockEvents, mockOtherEvents } from '@/mocks/events';
import { mockMutual, mockMutualPerson, mockPeople } from '@/mocks/matching';
import { setAnnouncementsEmpty, setGuest, setSimulateLoading, useSession } from '@/state/session';

// Variant and size pairs that exist in Figma ("Кнопка / Основна").
const buttonColumns: { variant: ButtonVariant; size: ButtonSize }[] = [
  { variant: 'primary', size: 'sm' },
  { variant: 'primary', size: 'lg' },
  { variant: 'pool', size: 'sm' },
  { variant: 'dark', size: 'lg' },
  { variant: 'light', size: 'lg' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text className="font-inter-semibold text-title text-text-primary">{title}</Text>
      {children}
    </View>
  );
}

function SwitchRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="font-inter text-body text-text-primary">{label}</Text>
      <Toggle value={value} onValueChange={onValueChange} accessibilityLabel={label} />
    </View>
  );
}

export default function ComponentsGallery() {
  const router = useRouter();
  const session = useSession();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const toggleFavorite = (id: string) =>
    setFavoriteIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  const [phone, setPhone] = useState('+380 67 123 45 67');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(mockCategories[0].id);
  const [toggle, setToggle] = useState(true);
  const [tab, setTab] = useState<TabName>('events');
  const [joinRequestOpen, setJoinRequestOpen] = useState(false);
  const [district, setDistrict] = useState<string>();

  const matchEvent = findMockEvent(mockPeople.maksym.eventId) ?? mockEvents[0];

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <ScrollView className="flex-1 bg-surface-background" contentContainerClassName="gap-8 p-5 pb-24">
      <Stack.Screen options={{ title: 'Компоненти' }} />

      {/* Switches the mock session; open the catalog from here, since reloading the page resets them. */}
      <Section title="Режим (лише для розробки)">
        <SwitchRow label="Гість" value={session.isGuest} onValueChange={setGuest} />
        <SwitchRow label="Завантаження каталогу" value={session.simulateLoading} onValueChange={setSimulateLoading} />
        <SwitchRow
          label="Оголошення порожні (Т3.1)"
          value={session.announcementsEmpty}
          onValueChange={setAnnouncementsEmpty}
        />
        <Button label="Відкрити каталог" variant="dark" onPress={() => router.navigate('/')} />
      </Section>

      {/* No screen of the prototype links to these yet. */}
      <Section title="Інші екрани">
        <Button label="О1 Організація · Мої події" variant="light" onPress={() => router.push('/organization')} />
        <Button label="С1 Немає з’єднання" variant="light" onPress={() => router.push('/offline')} />
        <Button label="С2 Потрібне оновлення" variant="light" onPress={() => router.push('/update')} />
        <Button label="С3 Забагато спроб" variant="light" onPress={() => router.push('/too-many-attempts')} />
      </Section>

      {/* Т5 opens the sheet for a real request; here it shows mock content. */}
      <Section title="Д4 Запит на оголошення">
        <Button label="Д4 Запит на оголошення (Т5.1)" variant="light" onPress={() => setJoinRequestOpen(true)} />
      </Section>

      {/* Designed, but the API has none yet, so the real screens leave it out (#486). */}
      <Section title="Без API">
        <Text className="font-inter text-caption text-text-secondary">Д1 Фільтри · «Де»: райони</Text>
        <View className="flex-row flex-wrap gap-2">
          {mockDistricts.map((name) => (
            <FilterChip
              key={name}
              label={name}
              selected={district === name}
              onPress={() => setDistrict(district === name ? undefined : name)}
            />
          ))}
        </View>
      </Section>

      <Section title="Іконки · Solar Linear">
        <View className="flex-row flex-wrap gap-4">
          {iconNames.map((name) => (
            <View key={name} className="w-20 items-center gap-1">
              <Icon name={name} />
              <Text className="text-center font-inter text-tag text-text-secondary">{name}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Кнопки">
        <Text className="font-inter text-caption text-text-secondary">
          Наведення працює у вебі; натиснутий стан видно, поки тримаєш кнопку.
        </Text>
        {(['default', 'disabled', 'loading'] as const).map((state) => (
          <View key={state} className="flex-row flex-wrap items-center gap-3">
            {buttonColumns.map(({ variant, size }) => (
              <Button
                key={`${variant}-${size}`}
                label="Знайти компанію"
                variant={variant}
                size={size}
                disabled={state === 'disabled'}
                loading={state === 'loading'}
              />
            ))}
          </View>
        ))}
        <View className="flex-row items-center gap-3 rounded-2xl bg-brand-ink p-3">
          <IconButton icon="filter" accessibilityLabel="Фільтри" />
          <IconButton icon="arrow-right" variant="glass" accessibilityLabel="Усі категорії" />
        </View>
      </Section>

      <Section title="Поля і чіпси">
        <TextField label="Номер телефону" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TextField label="Номер телефону" value="+380 67 123 45" error="Перевір номер, бракує цифр" editable={false} />
        {/* О2 "Місце" in its Figma error state; the screen itself shows the field in its default state. */}
        <TextField
          label="Місце"
          placeholder="Почни вводити адресу…"
          error="Вкажи місце, без нього подію не опублікувати"
          editable={false}
        />
        <SearchField value={search} onChangeText={setSearch} />
        <View className="flex-row flex-wrap gap-2 rounded-2xl bg-brand-ink p-3">
          {mockCategories.map((item) => (
            <Chip
              key={item.id}
              label={item.name}
              selected={item.id === category}
              onPress={() => setCategory(item.id)}
            />
          ))}
        </View>
        <Toggle value={toggle} onValueChange={setToggle} accessibilityLabel="Перемикач" />
        <View className="flex-row flex-wrap gap-2 rounded-2xl bg-surface-card p-3">
          <FilterChip label="Концерти" selected onPress={() => {}} />
          <FilterChip label="Виставки" onPress={() => {}} />
          <FilterChip label="Обрати дати" icon="calendar" />
          <FilterChip label="Поруч зі мною" icon="pin" />
        </View>
      </Section>

      <Section title="Картки">
        <EventCard
          title={mockEvents[0].title}
          category={mockEvents[0].category.name}
          dateLabel={formatEventDate(mockEvents[0].startsAt)}
          place="Поділ"
          cover={mockEvents[0].cover}
          favorite={favoriteIds.includes(mockEvents[0].id)}
          onToggleFavorite={() => toggleFavorite(mockEvents[0].id)}
        />
        {/* More cards, to see the badges on other covers. */}
        {[mockEvents[2], mockEvents[1], mockEvents[3], ...mockOtherEvents.slice(0, 2)].map((event) => (
          <EventCard
            key={event.id}
            title={event.title}
            category={event.category.name}
            dateLabel={formatEventDate(event.startsAt)}
            place={event.venue.name}
            cover={event.cover}
            favorite={favoriteIds.includes(event.id)}
            onToggleFavorite={() => toggleFavorite(event.id)}
          />
        ))}
        <EventCardSkeleton />
      </Section>

      <Section title="Навігація">
        <View className="pt-10">
          <TabBar active={tab} onTabPress={setTab} />
        </View>
        <Text className="font-inter text-caption text-text-secondary">Найвужчий екран, 320 px (FLEX-001):</Text>
        <View className="pt-10" style={{ width: 320 }}>
          <TabBar active={tab} onTabPress={setTab} />
        </View>
      </Section>

      <Section title="07 · варіанти заголовка">
        {mutualTitles.slice(1).map((title) => (
          <View key={title} className="overflow-hidden rounded-[28px]">
            <MutualMatchHero
              title={title}
              person={mockMutualPerson(mockPeople.maksym)}
              ownInitial={mockMutual.ownInitial}
              event={matchEvent}
            />
          </View>
        ))}
      </Section>
      <JoinRequestSheet
        visible={joinRequestOpen}
        request={mockJoinRequest}
        onClose={() => setJoinRequestOpen(false)}
        onAccept={() => setJoinRequestOpen(false)}
        onDecline={() => setJoinRequestOpen(false)}
      />
    </ScrollView>
  );
}
