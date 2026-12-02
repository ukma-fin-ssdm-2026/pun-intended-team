// Written with the help of Claude
// AI Usage: date of birth picker for В5; not in Figma, built from the calendar of "Д1.1 Фільтри · Вибір дат".
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { MonthCalendar } from '@/components/ui/month-calendar';
import { Sheet } from '@/components/ui/sheet';
import { kyivDay, monthOf, monthsNominative, type KyivDay } from '@/dates';

export const MIN_AGE = 18;
const OLDEST_AGE = 100;
const YEAR_COLUMNS = 4;
const ROW_HEIGHT = 48;
// Until the six-week month has been measured; the lists then take its height, so the sheet never changes size.
const FALLBACK_HEIGHT = 334;

// The latest date of birth of someone who is `age` today.
export function bornBefore(today: KyivDay, age: number): KyivDay {
  return `${Number(today.slice(0, 4)) - age}${today.slice(4)}`;
}

// One month or year in the lists: plain text, the chosen one on a coral pill like a picked day.
function Choice({
  label,
  selected,
  width,
  onPress,
}: {
  label: string;
  selected: boolean;
  width: `${number}%`;
  onPress: () => void;
}) {
  return (
    <View className="items-center justify-center" style={{ width, height: ROW_HEIGHT }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        className={`h-10 items-center justify-center rounded-[20px] px-4 ${selected ? 'bg-brand-coral' : ''}`}
      >
        <Text className={`font-inter text-body ${selected ? 'text-surface-card' : 'text-text-primary'}`}>{label}</Text>
      </Pressable>
    </View>
  );
}

function ChoiceGrid({
  height,
  scrollToRow = 0,
  children,
}: {
  height: number;
  scrollToRow?: number;
  children: ReactNode;
}) {
  const scroll = useRef<ScrollView>(null);
  return (
    <ScrollView
      ref={scroll}
      style={{ height }}
      onLayout={() => scroll.current?.scrollTo({ y: Math.max(0, (scrollToRow - 2) * ROW_HEIGHT), animated: false })}
    >
      <View className="flex-row flex-wrap">{children}</View>
    </ScrollView>
  );
}

type Props = {
  visible: boolean;
  value?: KyivDay;
  onClose: () => void;
  onPick: (day: KyivDay) => void;
};

// Opens on the month of the picked date, or 18 years back. The month in the title opens the years; a year goes on to
// the months, a month back to the days.
export function BirthDateSheet({ visible, value, onClose, onPick }: Props) {
  const today = kyivDay(new Date());
  const [draft, setDraft] = useState(value);
  const [month, setMonth] = useState(monthOf(value ?? bornBefore(today, MIN_AGE)));
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const [height, setHeight] = useState(FALLBACK_HEIGHT);
  const thisYear = Number(today.slice(0, 4));
  const years = Array.from({ length: OLDEST_AGE + 1 }, (_, index) => thisYear - OLDEST_AGE + index);

  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text accessibilityRole="header" className="font-inter-bold text-h1 text-text-primary">
        Дата народження
      </Text>

      {view === 'years' && (
        <ChoiceGrid height={height} scrollToRow={Math.floor(years.indexOf(month.year) / YEAR_COLUMNS)}>
          {years.map((year) => (
            <Choice
              key={year}
              label={String(year)}
              width="25%"
              selected={year === month.year}
              onPress={() => {
                setMonth((current) => ({ ...current, year }));
                setView('months');
              }}
            />
          ))}
        </ChoiceGrid>
      )}
      {view === 'months' && (
        <ChoiceGrid height={height}>
          {monthsNominative.map((name, index) => (
            <Choice
              key={name}
              label={name}
              width="33.333%"
              selected={index + 1 === month.month}
              onPress={() => {
                setMonth((current) => ({ ...current, month: index + 1 }));
                setView('days');
              }}
            />
          ))}
        </ChoiceGrid>
      )}
      {view === 'days' && (
        <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
          <MonthCalendar
            month={month}
            onMonthChange={setMonth}
            today={today}
            isSelected={(day) => day === draft}
            isDisabled={(day) => day > today}
            onPick={setDraft}
            onMonthPress={() => setView('years')}
            sixWeeks
          />
        </View>
      )}

      <Button
        label="Готово"
        variant="dark"
        disabled={!draft}
        onPress={() => {
          if (draft) onPick(draft);
          onClose();
        }}
      />
    </Sheet>
  );
}
