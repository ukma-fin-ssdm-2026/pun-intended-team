// Written with the help of Claude
// AI Usage: password recovery screen from the Figma "В4.1 Забули пароль" frame, connected to the auth API; reviewed by
// Daryna Halytska.
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { call, publicClient } from '@/api/public-client';
import { codesUnavailableSnackbar, failureSnackbar, messages } from '@/auth/messages';
import { formatPhoneInput, PHONE_PREFIX, toApiPhone } from '@/auth/phone';
import { AuthFooter, AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { TextField } from '@/components/ui/text-field';
import { startAuthFlow } from '@/state/auth-flow';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState(PHONE_PREFIX);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const { snackbar, show, hide } = useSnackbar();

  const submit = async () => {
    const apiPhone = toApiPhone(phone);
    setError(apiPhone ? undefined : messages.phone);
    if (!apiPhone) return;
    hide();
    setLoading(true);
    // The API answers the same whether or not the number has an account.
    const result = await call(() => publicClient.POST('/api/v1/auth/password-reset', { body: { phone: apiPhone } }));
    setLoading(false);
    if (result.ok) {
      startAuthFlow({ purpose: 'reset', phone: apiPhone });
      router.push('/verify-code');
    } else if (result.status === 429) {
      router.push('/too-many-attempts');
    } else {
      show(result.status === 503 ? codesUnavailableSnackbar : failureSnackbar(result));
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthLayout
        title="Забули пароль?"
        subtitle="Введи номер телефону, і ми надішлемо код, щоб відновити доступ."
        footer={
          <View className="gap-4">
            <Button
              label="Надіслати код"
              variant="dark"
              onPress={() => void submit()}
              loading={loading}
              disabled={phone === PHONE_PREFIX}
            />
            <AuthFooter question="Пам’ятаєш пароль?" link="Увійти" onPress={() => router.dismissTo('/sign-in')} />
          </View>
        }
      >
        <TextField
          label="Номер телефону"
          value={phone}
          onChangeText={(value) => setPhone(formatPhoneInput(value))}
          keyboardType="phone-pad"
          autoComplete="tel"
          error={error}
        />
      </AuthLayout>
      {snackbar && <Snackbar {...snackbar} />}
    </>
  );
}
