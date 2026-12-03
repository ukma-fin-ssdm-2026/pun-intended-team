// Written with the help of Claude
// AI Usage: sign-in screen from the Figma "В4 Вхід" frame, connected to the auth API; reviewed by Daryna Halytska.
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { call, publicClient } from '@/api/public-client';
import { startSession } from '@/api/session';
import { failureSnackbar, messages } from '@/auth/messages';
import { formatPhoneInput, PHONE_PREFIX, toApiPhone } from '@/auth/phone';
import { AuthFooter, AuthLayout } from '@/components/auth/auth-layout';
import { GoogleButton } from '@/components/auth/google-button';
import { Button } from '@/components/ui/button';
import { Snackbar } from '@/components/ui/snackbar';
import { TextField } from '@/components/ui/text-field';
import { useGoogleAuth } from '@/hooks/use-google-auth';
import { useSignIn } from '@/hooks/use-sign-in';

export default function SignInScreen() {
  const router = useRouter();
  // Passed on to В5, so an organization that signs up from here gets its request (DО4).
  const { account } = useLocalSearchParams<{ account?: string }>();
  const openCatalog = useSignIn();
  const google = useGoogleAuth();
  const [phone, setPhone] = useState(PHONE_PREFIX);
  const [password, setPassword] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const apiPhone = toApiPhone(phone);
    setPhoneError(apiPhone ? undefined : messages.phone);
    setError(undefined);
    google.hideSnackbar();
    if (!apiPhone || !password) return;
    setLoading(true);
    const result = await call(() => publicClient.POST('/api/v1/auth/sign-in', { body: { phone: apiPhone, password } }));
    setLoading(false);
    if (result.ok) {
      await startSession(result.data);
      openCatalog();
    } else if (result.status === 429) {
      router.push('/too-many-attempts');
    } else if (result.status === 401) {
      setError(messages.credentials);
    } else {
      google.showSnackbar(failureSnackbar(result));
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthLayout
        title="З поверненням"
        subtitle="Увійди, щоб бачити свої метчі й події."
        footer={
          <View className="gap-4">
            <Button
              label="Увійти"
              variant="dark"
              onPress={() => void submit()}
              loading={loading}
              disabled={phone === PHONE_PREFIX || !password}
            />
            <View className="flex-row items-center gap-3">
              <View className="h-px flex-1 bg-border-default" />
              <Text className="font-inter text-caption text-text-secondary">або</Text>
              <View className="h-px flex-1 bg-border-default" />
            </View>
            <GoogleButton
              variant="light"
              loading={google.loading}
              onIdToken={google.continueWithGoogle}
              onFailure={google.showSnackbar}
            />
            <AuthFooter
              question="Немає акаунта?"
              link="Зареєструватися"
              onPress={() =>
                router.replace({ pathname: '/sign-up', params: account === 'organization' ? { account } : {} })
              }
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
          label="Пароль"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={() => void submit()}
          error={error}
        />
        <View className="items-end">
          <Pressable accessibilityRole="link" onPress={() => router.push('/forgot-password')}>
            <Text className="font-inter-medium text-label text-brand-coral">Забули пароль?</Text>
          </Pressable>
        </View>
      </AuthLayout>
      {google.snackbar && <Snackbar {...google.snackbar} />}
    </>
  );
}
