// Written with the help of Claude
// AI Usage: sign-up screen from the Figma "В5 Реєстрація" frame, connected to the auth API; reviewed by Daryna
// Halytska.
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { call, publicClient } from '@/api/public-client';
import { codesUnavailableSnackbar, failureSnackbar, messages } from '@/auth/messages';
import { formatPhoneInput, PHONE_PREFIX, toApiPhone } from '@/auth/phone';
import { AuthFooter, AuthLayout } from '@/components/auth/auth-layout';
import { BirthDateSheet, bornBefore, MIN_AGE } from '@/components/auth/birth-date-sheet';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { TextField } from '@/components/ui/text-field';
import { kyivDay, type KyivDay } from '@/dates';
import { startAuthFlow } from '@/state/auth-flow';
import { colors } from '@/styles/tokens';

// "2000-05-17" → "17.05.2000".
function formatBirthDate(day: KyivDay) {
  return day.split('-').reverse().join('.');
}

// The date of birth is checked by the API only after the code, on В6.
export default function SignUpScreen() {
  const router = useRouter();
  // "Для організацій" opens it with `account=organization`; В4 passes it on.
  const { account } = useLocalSearchParams<{ account?: string }>();
  const forOrganization = account === 'organization';
  const [phone, setPhone] = useState(PHONE_PREFIX);
  const [birthDate, setBirthDate] = useState<KyivDay>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [phoneError, setPhoneError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const { snackbar, show, hide } = useSnackbar();
  const underAge = !!birthDate && birthDate > bornBefore(kyivDay(new Date()), MIN_AGE);

  const submit = async () => {
    const apiPhone = toApiPhone(phone);
    setPhoneError(apiPhone ? undefined : messages.phone);
    if (!apiPhone || !birthDate || underAge) return;
    hide();
    setLoading(true);
    const result = await call(() => publicClient.POST('/api/v1/auth/register', { body: { phone: apiPhone } }));
    setLoading(false);
    if (result.ok) {
      startAuthFlow({ purpose: 'register', phone: apiPhone, dateOfBirth: birthDate, forOrganization });
      router.push('/verify-code');
    } else if (result.status === 429) {
      router.push('/too-many-attempts');
    } else if (result.status === 400) {
      setPhoneError(messages.phone);
    } else {
      show(result.status === 503 ? codesUnavailableSnackbar : failureSnackbar(result));
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthLayout
        title="Створімо акаунт"
        subtitle="Ми надішлемо тобі код, щоб переконатися, що ти справді існуєш."
        footer={
          <View className="gap-4">
            <Button
              label="Надіслати код"
              variant="dark"
              onPress={() => void submit()}
              loading={loading}
              disabled={phone === PHONE_PREFIX || !birthDate || underAge || !agreed}
            />
            <AuthFooter
              question="Вже є акаунт?"
              link="Увійти"
              onPress={() => router.replace({ pathname: '/sign-in', params: forOrganization ? { account } : {} })}
            />
          </View>
        }
      >
        <TextField
          label="Номер телефону"
          value={phone}
          onChangeText={(value) => setPhone(formatPhoneInput(value))}
          keyboardType="phone-pad"
          autoComplete="tel"
          error={phoneError}
        />
        <TextField
          label="Дата народження"
          placeholder="ДД.ММ.РРРР"
          value={birthDate ? formatBirthDate(birthDate) : ''}
          list={{ open: calendarOpen, onPress: () => setCalendarOpen(true) }}
          error={underAge ? messages.underage : undefined}
        />
        <View className="flex-row items-center gap-2.5">
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            accessibilityLabel="Погоджуюсь з правилами спільноти та політикою конфіденційності"
            onPress={() => setAgreed((value) => !value)}
            hitSlop={8}
            className={`size-[22px] items-center justify-center rounded-[7px] ${
              agreed ? 'bg-brand-ink' : 'border-[1.5px] border-border-default bg-surface-card'
            }`}
          >
            {agreed && <Icon name="checkbox-check" size={16} color={colors.text['on-dark']} />}
          </Pressable>
          {/* The rules and the privacy policy have no prototype links; shown as in Figma. */}
          <Text className="flex-1 font-inter text-caption text-text-secondary">
            Погоджуюсь з <Text className="font-inter-semibold text-text-primary underline">правилами спільноти</Text> та{' '}
            <Text className="font-inter-semibold text-text-primary underline">політикою конфіденційності</Text>
          </Text>
        </View>
      </AuthLayout>
      {calendarOpen && (
        <BirthDateSheet visible value={birthDate} onClose={() => setCalendarOpen(false)} onPick={setBirthDate} />
      )}
      {snackbar && <Snackbar {...snackbar} />}
    </>
  );
}
