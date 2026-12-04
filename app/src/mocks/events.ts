// Written with the help of Claude
// AI Usage: mock events taken from the Figma catalog, event page and filters; reviewed by Daryna Halytska.
import type { ImageSource } from 'expo-image';

import type { components } from '@/api/schema';

type Event = components['schemas']['Event'];

// Same shape as the API's Event, so screens can switch to live data without changing their props.
// The API has no districts, and its organizer is an object; `district` and the organizer's name are mock-only. `cover` is a bundled image for the mocks;
// the API gives imported events an `imageUrl` instead. An event without a cover shows the coral gradient.
// Prices cover every case of the card's tag (`priceLabel`).
// `shortTitle` is the name the matching screens use in their subtitles, e.g. "Джаз-вечір · Сб, 24 жовт".
// Mock events have bundled covers, never an uploaded photo.
type MockEvent = Omit<Event, 'photo' | 'organizer'> & {
  photo?: null;
  cover?: ImageSource;
  district: string;
  organizer: string;
  shortTitle?: string;
};

// Category ids are shared by the events below; the list is the catalog's categories, in the order of the chips.
export const mockCategories: components['schemas']['Category'][] = [
  { id: '6f1c2a3e-0001-4a00-8000-000000000001', name: 'Концерти' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000002', name: 'Виставки' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000003', name: 'Лекції' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000007', name: 'Майстер-класи' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000004', name: 'Кіно' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000005', name: 'Театр' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000006', name: 'Стендап' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000008', name: 'Спорт' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000009', name: 'Фестивалі' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000010', name: 'Вечірки' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000011', name: 'Волонтерство' },
  { id: '6f1c2a3e-0001-4a00-8000-000000000012', name: 'Дні відкритих дверей' },
];

// The district chips of the component gallery.
export const mockDistricts = ['Центр', 'Поділ', 'Печерськ', 'Лівий берег'];

// Dated like the Figma cards (Saturday, Sunday, Tuesday, Friday), in the week of 24 October 2026.
export const mockEvents: MockEvent[] = [
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000001',
    title: 'Джаз-вечір у Мистецькому Арсеналі',
    description:
      'Вечір камерного джазу в залах Мистецького Арсеналу: квартет виконає авторські композиції та імпровізації на теми українських пісень. Після концерту музиканти залишаться поспілкуватися з гостями.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000001', name: 'Концерт' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000001',
      name: 'Мистецький Арсенал',
      address: 'вул. Лаврська, 10–12',
      location: { lat: 50.4381, lng: 30.5576 },
    },
    startsAt: '2026-10-24T16:00:00Z',
    endsAt: '2026-10-24T18:30:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // One price, as the Figma card: "450 ₴".
    priceMin: 450,
    priceMax: null,
    imageUrl: null,
    sourceUrl: null,
    source: 'organization',
    status: 'published',
    cover: require('@/assets/images/events/jazz-evening.png'),
    district: 'Печерськ',
    organizer: 'Мистецький Арсенал',
    shortTitle: 'Джаз-вечір',
  },
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000002',
    title: 'Квартирник: акустика при свічках',
    description:
      'Акустичний вечір у затишній квартирі на Подолі: гітара, віолончель і пісні, які зазвичай не звучать зі сцени. Місць небагато, тож приходь вчасно.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000001', name: 'Музика' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000002',
      name: 'Поділ',
      address: 'вул. Межигірська, 3',
      location: { lat: 50.4655, lng: 30.5155 },
    },
    startsAt: '2026-10-25T18:00:00Z',
    endsAt: '2026-10-25T20:00:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // A range: "300–700 ₴".
    priceMin: 300,
    priceMax: 700,
    imageUrl: null,
    sourceUrl: null,
    source: 'import',
    status: 'published',
    cover: require('@/assets/images/events/kvartyrnyk.png'),
    district: 'Поділ',
    organizer: 'Квартирники Києва',
  },
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000003',
    title: 'Лекція: як читати сучасне мистецтво',
    description:
      'Куратор розповідає, з чого почати знайомство із сучасним мистецтвом: як дивитися на роботи, що читати в експлікаціях і чому «я теж так можу» — нормальна перша реакція.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000003', name: 'Лекції' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000001',
      name: 'Мистецький Арсенал',
      address: 'вул. Лаврська, 10–12',
      location: { lat: 50.4381, lng: 30.5576 },
    },
    startsAt: '2026-10-27T14:00:00Z',
    endsAt: '2026-10-27T15:30:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // Free: "Безкоштовно".
    priceMin: 0,
    priceMax: null,
    imageUrl: null,
    sourceUrl: null,
    source: 'organization',
    status: 'published',
    district: 'Печерськ',
    organizer: 'Мистецький Арсенал',
  },
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000004',
    title: 'Нічний кінопоказ під відкритим небом',
    description:
      'Кіно на траві біля Видубицького монастиря: класика українського кіно на великому екрані під зорями. Візьми плед і теплий одяг, чай буде на місці.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000004', name: 'Кіно' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000003',
      name: 'Видубичі',
      address: 'вул. Видубицька, 40',
      location: { lat: 50.4157, lng: 30.5654 },
    },
    startsAt: '2026-10-30T19:00:00Z',
    endsAt: '2026-10-30T21:30:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // The price is unknown: no tag.
    priceMin: null,
    priceMax: null,
    imageUrl: null,
    sourceUrl: null,
    source: 'import',
    status: 'published',
    // Figma uses the jazz evening cover for this card too.
    cover: require('@/assets/images/events/jazz-evening.png'),
    district: 'Печерськ',
    organizer: 'Кіно під зорями',
  },
];

// Events the other screens link to but the Figma catalog does not list: the open mic on the map (Т1), the moved
// ceramics workshop of Т5 "Подію змінено", the exhibition on the organizer page, and an imported exhibition run
// without opening hours, which starts at a default 12:00 shown as no time (`startTimeKnown` false).
export const mockOtherEvents: MockEvent[] = [
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000005',
    title: 'Поетичний open mic',
    description:
      'Вечір живої поезії в Мистецькому Арсеналі: читають усі охочі, від перших віршів до збірок. Запишись на місці або просто приходь послухати.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000005', name: 'Поезія' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000001',
      name: 'Мистецький Арсенал',
      address: 'вул. Лаврська, 10–12',
      location: { lat: 50.4381, lng: 30.5576 },
    },
    startsAt: '2026-10-25T16:00:00Z',
    endsAt: '2026-10-25T18:00:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // A range from free: "0–500 ₴".
    priceMin: 0,
    priceMax: 500,
    imageUrl: null,
    sourceUrl: null,
    source: 'organization',
    status: 'published',
    // Figma uses this photo for the open mic on the map.
    cover: require('@/assets/images/events/kvartyrnyk.png'),
    district: 'Печерськ',
    organizer: 'Мистецький Арсенал',
  },
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000006',
    title: 'Кераміка для початківців',
    description:
      'Майстер-клас для тих, хто ніколи не працював із глиною: зліпиш чашку чи мисочку й дізнаєшся, як їх випалюють. Матеріали й фартухи дадуть на місці.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000007', name: 'Воркшоп' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000004',
      name: 'Майстерня «Глина»',
      address: 'вул. Сагайдачного, 25',
      location: { lat: 50.4627, lng: 30.5202 },
    },
    // Moved to 18:30, as the notification says.
    startsAt: '2026-10-29T16:30:00Z',
    endsAt: '2026-10-29T18:30:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // Thousands, with a non-breaking space: "1 200–2 500 ₴".
    priceMin: 1200,
    priceMax: 2500,
    imageUrl: null,
    sourceUrl: null,
    source: 'import',
    status: 'published',
    district: 'Поділ',
    organizer: 'Майстерня «Глина»',
  },
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000007',
    title: 'Виставка «Тиша міста»',
    description:
      'Виставка про те, як звучить і мовчить місто: фотографії, інсталяції та звукові записи київських вулиць.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000002', name: 'Виставка' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000001',
      name: 'Мистецький Арсенал',
      address: 'вул. Лаврська, 10–12',
      location: { lat: 50.4381, lng: 30.5576 },
    },
    startsAt: '2026-10-30T10:00:00Z',
    endsAt: '2026-10-30T17:00:00Z',
    startTimeKnown: true,
    endTimeKnown: true,
    // One price written as a range of one, as ArtWizard does: "150 ₴".
    priceMin: 150,
    priceMax: 150,
    imageUrl: null,
    sourceUrl: null,
    source: 'organization',
    status: 'published',
    // Figma uses the jazz evening's photo on the organizer page.
    cover: require('@/assets/images/events/jazz-evening.png'),
    district: 'Печерськ',
    organizer: 'Мистецький Арсенал',
  },
  {
    id: '7a2d4b5c-0002-4b00-8000-000000000008',
    title: 'Виставка «Простір памʼяті»',
    description: 'Живопис і графіка з фондів музею. Відкрита щодня до 29 листопада.',
    category: { id: '6f1c2a3e-0001-4a00-8000-000000000002', name: 'Виставки' },
    venue: {
      id: '8b3e5c6d-0003-4c00-8000-000000000005',
      name: 'Музей Івана Гончара',
      address: 'вул. Лаврська, 19',
      location: { lat: 50.4369, lng: 30.5531 },
    },
    startsAt: '2026-10-24T09:00:00Z',
    startTimeKnown: false,
    endsAt: '2026-11-29T21:59:59.999Z',
    endTimeKnown: false,
    priceMin: null,
    priceMax: null,
    imageUrl: null,
    sourceUrl: null,
    source: 'import',
    status: 'published',
    district: 'Печерськ',
    organizer: 'Музей Івана Гончара',
  },
];

export function findMockEvent(id: string): MockEvent | undefined {
  return [...mockEvents, ...mockOtherEvents].find((event) => event.id === id);
}
