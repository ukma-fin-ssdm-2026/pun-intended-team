// Written with the help of Claude
// AI Usage: the desktop catalog's search with the filters button in it. No Figma frame: the D01 search joined with the
// filters button.
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { activeFilterCount, setQuery, useCatalogFilters } from '@/state/catalog-filters';
import { colors, shadows } from '@/styles/tokens';

export function CatalogSearch({ onFiltersPress }: { onFiltersPress: () => void }) {
  const filters = useCatalogFilters();
  const count = activeFilterCount(filters);
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={`h-12 flex-row items-center gap-2.5 rounded-full border-2 bg-surface-card pl-4 pr-1 ${
        focused ? 'border-brand-coral' : 'border-border-default'
      }`}
      style={{ boxShadow: shadows.small }}
    >
      <Icon name="search" size={20} color={colors.text.primary} />
      <TextInput
        accessibilityRole="search"
        value={filters.query}
        onChangeText={setQuery}
        returnKeyType="search"
        placeholder="Пошук подій…"
        placeholderTextColor={colors.text.secondary}
        className="min-w-0 flex-1 font-inter text-body text-text-primary"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {filters.query !== '' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Очистити пошук"
          onPress={() => setQuery('')}
          className="size-8 items-center justify-center rounded-full hover:bg-surface-background"
        >
          <Icon name="close" size={18} color={colors.text.secondary} />
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `Фільтри, обрано ${count}` : 'Фільтри'}
        onPress={onFiltersPress}
        className="h-9 flex-row items-center gap-2 rounded-full bg-brand-coral px-4 hover:bg-brand-coral-dark"
      >
        <Icon name="filter" size={16} color={colors.text['on-dark']} />
        <Text className="font-inter-semibold text-label text-text-on-dark">Фільтри</Text>
        {count > 0 && (
          <View className="size-5 items-center justify-center rounded-full bg-surface-card">
            <Text className="font-inter-bold text-tag text-brand-coral">{count}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}
