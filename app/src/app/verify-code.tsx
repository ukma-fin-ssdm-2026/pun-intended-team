// Written with the help of Claude
// AI Usage: confirmation code screen from the Figma "В6 Код підтвердження" frame, connected to the auth API; reviewed
// by Daryna Halytska.
import { Redirect, Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { call, publicClient } from '@/api/public-client';
import { startSession } from '@/api/session';
import { codesUnavailableSnackbar, failureSnackbar, messages } from '@/auth/messages';
import { maskPhone } from '@/auth/phone';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { getAuthFlow, updateAuthFlow } from '@/state/auth-flow';
import { colors } from '@/styles/tokens';

const CODE_LENGTH = 6;
// The API sends a number one code a minute and answers sooner requests without sending.
const RESEND_SECONDS = 60;

function formatSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// Registration: `verify`, then `completeRegistration` with the date of birth from В5, then a password on В4.2.
// Password reset: the code is checked together with the new password on В4.2.
export default function VerifyCodeScreen() {
  const router = useRouter();
  const input = useRef<TextInput>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const { snackbar, show, hide } = useSnackbar();
  const flow = getAuthFlow();

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  // E.g. the web page was reloaded: the flow lived in memory only.
  if (!flow.phone) return <Redirect href="/onboarding" />;

  const resend = async () => {
    hide();
    setSecondsLeft(RESEND_SECONDS);
    const path = flow.purpose === 'reset' ? '/api/v1/auth/password-reset' : '/api/v1/auth/register';
    const result = await call(() => publicClient.POST(path, { body: { phone: flow.phone } }));
    if (result.ok) {
      show({ title: 'Код надіслано', note: `На номер ${maskPhone(flow.phone)}` });
    } else if (result.status === 429) {
      router.push('/too-many-attempts');
    } else {
      setSecondsLeft(0);
      show(result.status === 503 ? codesUnavailableSnackbar : failureSnackbar(result));
    }
  };

  const confirm = async () => {
    setError(undefined);
    hide();
    if (flow.purpose === 'reset') {
      updateAuthFlow({ code });
      router.push('/new-password');
      return;
    }
    setLoading(true);
    await register();
    setLoading(false);
  };

  const register = async () => {
    let registrationToken = flow.registrationToken;
    if (!registrationToken) {
      const verified = await call(() =>
        publicClient.POST('/api/v1/auth/verify', { body: { phone: flow.phone, code } }),
      );
      if (!verified.ok) {
        if (verified.status === 429) router.push('/too-many-attempts');
        else if (verified.status === 409) setError('Цей номер уже зареєстрований. Увійди з ним.');
        else if (verified.status === 422 || verified.status === 400) setError(messages.code);
        else show(failureSnackbar(verified));
        return;
      }
      registrationToken = verified.data.accessToken;
      updateAuthFlow({ registrationToken });
    }
    const completed = await call(() =>
      publicClient.POST('/api/v1/auth/complete-registration', {
        body: { dateOfBirth: flow.dateOfBirth ?? '' },
        headers: { Authorization: `Bearer ${registrationToken}` },
      }),
    );
    if (!completed.ok) {
      if (completed.status === 422) {
        setError(messages.underage);
      } else if (completed.status === 401 || completed.status === 404) {
        // The registration token expired or the registration was removed: start again on В5.
        updateAuthFlow({ registrationToken: undefined });
        setError('Реєстрація застаріла. Почни ще раз.');
      } else {
        show(failureSnackbar(completed));
      }
      return;
    }
    await startSession(completed.data);
    router.replace('/new-password');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthLayout
        title="Введи код"
        subtitle={`Ми надіслали 6-значний код у SMS\nна номер ${maskPhone(flow.phone)}`}
        footer={
          <View className="gap-4">
            <View className="items-center">
              {secondsLeft > 0 ? (
                <View className="flex-row items-center gap-1.5">
                  <Icon name="clock" size={16} color={colors.text.secondary} />
                  <Text className="font-inter text-caption text-text-secondary">
                    Надіслати ще раз через {formatSeconds(secondsLeft)}
                  </Text>
                </View>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => void resend()} hitSlop={8}>
                  <Text className="font-inter-medium text-label text-brand-coral">Надіслати код ще раз</Text>
                </Pressable>
              )}
            </View>
            <View className="flex-row items-center gap-2.5 rounded-2xl bg-surface-background px-3.5 py-3">
              <Icon name="shield" size={18} color={colors.text.secondary} />
              <Text className="flex-1 font-inter text-caption text-text-secondary">
                Код діє 10 хвилин. Нікому його не повідомляй.
              </Text>
            </View>
            <Button
              label="Підтвердити"
              variant="dark"
              onPress={() => void confirm()}
              loading={loading}
              disabled={code.length !== CODE_LENGTH}
            />
          </View>
        }
      >
        {/* "02.1 Комірки коду": one hidden input under six cells; the next empty cell shows the cursor. */}
        <Pressable accessibilityLabel="Код підтвердження" onPress={() => input.current?.focus()}>
          <View className="flex-row gap-2">
            {Array.from({ length: CODE_LENGTH }, (_, index) => {
              const current = index === code.length;
              return (
                <View
                  key={index}
                  className={`h-[72px] flex-1 items-center justify-center rounded-2xl border-[1.5px] bg-surface-background ${
                    current ? 'border-brand-ink' : 'border-transparent'
                  }`}
                >
                  {current ? (
                    <View className="h-[30px] w-0.5 bg-brand-coral" />
                  ) : (
                    <Text className="font-inter-bold text-[30px] text-text-primary">{code[index]}</Text>
                  )}
                </View>
              );
            })}
          </View>
          <TextInput
            ref={input}
            value={code}
            onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            caretHidden
            className="absolute inset-0 opacity-0"
          />
        </Pressable>
        {error && <Text className="font-inter text-caption text-brand-coral">{error}</Text>}
      </AuthLayout>
      {snackbar && <Snackbar {...snackbar} />}
    </>
  );
}
