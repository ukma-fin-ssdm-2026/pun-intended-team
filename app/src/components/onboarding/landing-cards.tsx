// Written with the help of Claude
import type { ImageSource } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { ApiEventPhoto } from '@/api/images';
import { Conveyor } from '@/components/onboarding/landing-motion';
import { EventCard } from '@/components/ui/event-card';
import { coverOf } from '@/components/ui/event-cover';
import { Icon } from '@/components/ui/icon';
import { formatEventDate } from '@/dates';
import { useEvents } from '@/hooks/use-events';
import { colors, shadows } from '@/styles/tokens';

const jazz: ImageSource = require('@/assets/images/events/jazz-evening.png');
const kvartyrnyk: ImageSource = require('@/assets/images/events/kvartyrnyk.png');

export type LandingCard = {
  key: string;
  title: string;
  category: string;
  dateLabel: string;
  place: string;
  cover?: ImageSource;
  photo?: ApiEventPhoto | null;
};

// Only while the catalog loads or when it cannot be reached.
const samples: LandingCard[] = [
  { key: 'jazz', title: 'Джазовий вечір', category: 'Концерти', dateLabel: 'Пт · 19:30', place: 'Поділ', cover: jazz },
  {
    key: 'lecture',
    title: 'Лекція про сучасне мистецтво',
    category: 'Лекції',
    dateLabel: 'Нд · 16:00',
    place: 'Поділ',
  },
  {
    key: 'kvartyrnyk',
    title: 'Квартирник',
    category: 'Концерти',
    dateLabel: 'Сб · 20:00',
    place: 'Печерськ',
    cover: kvartyrnyk,
  },
  { key: 'standup', title: 'Стендап-вечір', category: 'Стендап', dateLabel: 'Чт · 19:00', place: 'Центр' },
  {
    key: 'cinema',
    title: 'Кіноніч просто неба',
    category: 'Кіно',
    dateLabel: 'Сб · 21:30',
    place: 'Труханів острів',
    cover: jazz,
  },
  {
    key: 'exhibition',
    title: 'Виставка молодих художників',
    category: 'Виставки',
    dateLabel: 'Ср · 12:00',
    place: 'Печерськ',
    cover: kvartyrnyk,
  },
];

// The catalog's events, those with a cover first, `count` in all; a short catalog repeats.
export function useLandingCards(count: number): LandingCard[] {
  const { data } = useEvents();
  const events = [...(data ?? [])].sort((a, b) => Number(!(a.imageUrl || a.photo)) - Number(!(b.imageUrl || b.photo)));
  const cards: LandingCard[] = events.length
    ? events.map((event) => ({
        key: event.id,
        title: event.title,
        category: event.category.name,
        dateLabel: formatEventDate(event.startsAt, event.startTimeKnown),
        place: event.venue.name,
        cover: coverOf(event.imageUrl),
        photo: event.photo,
      }))
    : samples;
  return Array.from({ length: count }, (_, index) => cards[index % cards.length]);
}

// An event card that takes and drops the heart on its own while `picking`, to show what picking an event looks like.
// It starts with the heart taken.
export function DemoCard({ card, picking = false }: { card: LandingCard; picking?: boolean }) {
  const reduceMotion = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!picking || reduceMotion) return;
    const timer = setInterval(() => setTick((value) => value + 1), 1200);
    return () => clearInterval(timer);
  }, [picking, reduceMotion]);
  const favorite = picking && tick % 2 === 0;
  return (
    <EventCard
      title={card.title}
      category={card.category}
      dateLabel={card.dateLabel}
      place={card.place}
      cover={card.cover}
      photo={card.photo}
      favorite={favorite}
      onToggleFavorite={() => setTick((value) => value + 1)}
    />
  );
}

function Avatar({ initial, tone }: { initial: string; tone: 'coral' | 'ink' }) {
  return (
    <View
      className={`size-9 items-center justify-center rounded-full ${tone === 'coral' ? 'bg-brand-coral' : 'bg-brand-ink'}`}
    >
      <Text className="font-inter-semibold text-label text-text-on-dark">{initial}</Text>
    </View>
  );
}

function Bubble({ initial, tone, text }: { initial: string; tone: 'coral' | 'ink'; text: string }) {
  return (
    <View
      className="flex-row items-center gap-2.5 rounded-[24px] bg-surface-card py-2 pl-2 pr-5"
      style={{ maxWidth: CARD_WIDTH, boxShadow: shadows.medium }}
    >
      <Avatar initial={initial} tone={tone} />
      <Text className="shrink font-inter-semibold text-body text-text-primary">{text}</Text>
    </View>
  );
}

function MatchPill() {
  return (
    <View
      className="flex-row items-center gap-2 rounded-full bg-brand-coral py-2 pl-2 pr-5"
      style={{ boxShadow: shadows.matchButton }}
    >
      <View className="flex-row">
        <View className="rounded-full border-2 border-brand-coral">
          <Avatar initial="О" tone="ink" />
        </View>
        <View className="-ml-3 rounded-full border-2 border-brand-coral">
          <View className="size-9 items-center justify-center rounded-full bg-surface-card">
            <Icon name="check-bold" size={18} color={colors.brand.coral} />
          </View>
        </View>
      </View>
      <Text className="font-inter-semibold text-body text-text-on-dark">Метч! Йдемо разом</Text>
    </View>
  );
}

const COLUMNS = 3;
export const CARD_WIDTH = 264;
export const CARD_GAP = 20;
// A card with the gap under it, about.
const CARD_STEP = 290;
// How far the wall starts above the hero, and how much more of it the tilt and the middle column's offset need.
export const WALL_TOP = -320;
const WALL_SLACK = 700;

// One column's cards fill the hero and the slack, so a column never runs out before the loop starts again.
export const wallCards = (heroHeight: number) => COLUMNS * Math.ceil((heroHeight + WALL_SLACK) / CARD_STEP);

// Each column carries one of the people looking for company, between its second and third card.
const columnExtras: { align: 'flex-start' | 'flex-end' | 'center'; extra: ReactNode }[] = [
  { align: 'flex-start', extra: <Bubble initial="О" tone="coral" text="Хто зі мною на концерт?" /> },
  { align: 'flex-end', extra: <Bubble initial="М" tone="ink" text="Є зайвий квиток на виставку" /> },
  { align: 'center', extra: <MatchPill /> },
];

// The hero's moving wall of event cards: three columns, the middle one going the other way. It only decorates, so
// screen readers skip it and it takes no clicks.
export function CardWall({ cards }: { cards: LandingCard[] }) {
  const perColumn = Math.floor(cards.length / COLUMNS);
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row"
      style={{ gap: CARD_GAP }}
    >
      {columnExtras.map(({ align, extra }, column) => (
        <View key={column} style={{ width: CARD_WIDTH, marginTop: column === 1 ? -160 : 0 }}>
          <Conveyor seconds={[110, 130, 100][column]} reverse={column === 1}>
            {cards.slice(column * perColumn, (column + 1) * perColumn).map((card, index) => (
              <View key={`${card.key}-${index}`}>
                <View style={{ paddingBottom: CARD_GAP }}>
                  <DemoCard card={card} />
                </View>
                {index === 1 && <View style={{ alignSelf: align, paddingBottom: CARD_GAP }}>{extra}</View>}
              </View>
            ))}
          </Conveyor>
        </View>
      ))}
    </View>
  );
}
