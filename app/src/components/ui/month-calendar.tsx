// Written with the help of Claude
// AI Usage: the month grid of the Figma "Д1.1 Фільтри · Вибір дат" frame, moved out of the dates sheet to share it.
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { formatMonth, monthWeeks, shiftMonth, type CalendarMonth, type KyivDay } from '@/dates';
import { colors } from '@/styles/tokens';

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

function DayCell({
  day,
  today,
  selected,
  disabled,
  onPress,
}: {
  day: KyivDay;
  today: KyivDay;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const text = selected
    ? 'font-inter text-surface-card'
    : disabled
      ? 'font-inter text-text-secondary opacity-50'
      : day === today
        ? 'font-inter-medium text-brand-coral'
        : 'font-inter text-text-primary';

  return (
    <View className="h-10 flex-1 items-center justify-center">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        className={`size-10 items-center justify-center rounded-[20px] ${selected ? 'bg-brand-coral' : ''}`}
      >
        <Text className={`text-body ${text}`}>{Number(day.slice(8))}</Text>
      </Pressable>
    </View>
  );
}

type Props = {
  month: CalendarMonth;
  onMonthChange: (month: CalendarMonth) => void;
  today: KyivDay;
  isSelected: (day: KyivDay) => boolean;
  isDisabled: (day: KyivDay) => boolean;
  onPick: (day: KyivDay) => void;
  // Makes the month a button that opens a list, to pick the year and the month instead of paging.
  onMonthPress?: () => void;
  // Always six weeks, so the grid keeps its height from month to month.
  sixWeeks?: boolean;
  // The month the calendar cannot go back from; without it, every month.
  firstMonth?: CalendarMonth;
};

// The month as a button that opens its list, with the chevron of a "Список" field.
function MonthButton({
  label,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={6}
      className="flex-row items-center gap-1"
    >
      <Text className="font-inter-semibold text-title text-text-primary">{label}</Text>
      <View style={{ transform: [{ rotate: '90deg' }] }}>
        <Icon name="field-chevron" size={16} color={colors.text.secondary} />
      </View>
    </Pressable>
  );
}

export function MonthCalendar({
  month,
  onMonthChange,
  today,
  isSelected,
  isDisabled,
  onPick,
  onMonthPress,
  sixWeeks = false,
  firstMonth,
}: Props) {
  const atFirst = !!firstMonth && firstMonth.year === month.year && firstMonth.month === month.month;
  const weeks = monthWeeks(month);
  const padding = sixWeeks ? 6 - weeks.length : 0;
  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Попередній місяць"
          accessibilityState={{ disabled: atFirst }}
          disabled={atFirst}
          onPress={() => onMonthChange(shiftMonth(month, -1))}
          hitSlop={10}
          className={atFirst ? 'opacity-30' : ''}
        >
          <Icon name="arrow-left" size={20} />
        </Pressable>
        {onMonthPress ? (
          <MonthButton
            label={formatMonth(month)}
            accessibilityLabel={`${formatMonth(month)}, обрати рік і місяць`}
            onPress={onMonthPress}
          />
        ) : (
          <Text className="font-inter-semibold text-title text-text-primary">{formatMonth(month)}</Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Наступний місяць"
          onPress={() => onMonthChange(shiftMonth(month, 1))}
          hitSlop={10}
        >
          <Icon name="arrow-right" size={20} />
        </Pressable>
      </View>
      <View className="flex-row">
        {weekdays.map((weekday) => (
          <View key={weekday} className="h-7 flex-1 items-center justify-center">
            <Text className="font-inter text-caption text-text-secondary">{weekday}</Text>
          </View>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week.find(Boolean)} className="flex-row">
          {week.map((day, index) =>
            day ? (
              <DayCell
                key={day}
                day={day}
                today={today}
                selected={isSelected(day)}
                disabled={isDisabled(day)}
                onPress={() => onPick(day)}
              />
            ) : (
              <View key={index} className="h-10 flex-1" />
            ),
          )}
        </View>
      ))}
      {Array.from({ length: padding }, (_, index) => (
        <View key={`empty-${index}`} className="h-10" />
      ))}
    </View>
  );
}
