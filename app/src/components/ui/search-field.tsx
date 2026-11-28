// Written with the help of Claude
// AI Usage: search field from the Figma catalog and map screens; reviewed by Daryna Halytska.
import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { colors } from '@/styles/tokens';

type Props = Omit<TextInputProps, 'style'> & {
  // The map's search icon is #1A1A2E in Figma; elsewhere it is text/primary.
  iconColor?: string;
};

export function SearchField({
  placeholder = 'Пошук подій…',
  iconColor = colors.text.primary,
  onFocus,
  onBlur,
  ...inputProps
}: Props) {
  const [focused, setFocused] = useState(false);
  // Focus shows as the ink border of the text fields; the default border is transparent, so nothing shifts.
  return (
    <View
      className={`h-[50px] flex-row items-center gap-2.5 rounded-2xl border-[1.5px] bg-surface-card px-4 ${
        focused ? 'border-brand-ink' : 'border-transparent'
      }`}
    >
      <Icon name="search" size={20} color={iconColor} />
      <TextInput
        accessibilityRole="search"
        placeholder={placeholder}
        placeholderTextColor={colors.text.secondary}
        className="flex-1 font-inter text-body text-text-primary"
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        {...inputProps}
      />
    </View>
  );
}
