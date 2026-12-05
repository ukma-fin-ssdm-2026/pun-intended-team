// Written with the help of Claude
// AI Usage: new password screen from the Figma "В4.2 Новий пароль" frame, connected to the auth API; reviewed by Daryna
// Halytska.
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { call, publicClient } from '@/api/public-client';
import { startSession } from '@/api/session';
import { failureSnackbar, messages } from '@/auth/messages';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Snackbar, useSnackbar } from '@/components/ui/snackbar';
import { TextField } from '@/components/ui/text-field';
import { useSignIn } from '@/hooks/use-sign-in';
import { getAuthFlow, isOrganizationSignUp, updateAuthFlow } from '@/state/auth-flow';

// The hint under the fields; the API itself asks only for 8 characters.
function isStrongEnough(password: string) {
  return password.length >= 8 && /\p{L}/u.test(password) && /\d/.test(password);
}

// After a password reset it sets the new password and signs in. During sign-up the same frame finishes the registration
// with the date of birth and the password, so the account is never active without one; the profile steps (В7, В8) or
// the organization's request follow.
export default function NewPasswordScreen() {
  const router = useRouter();
  const openCatalog = useSignIn();
  const flow = getAuthFlow();
  const registering = flow.purpose === 'register';
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const { snackbar, show, hide } = useSnackbar();

  // E.g. the web page was reloaded: the flow lived in memory only.
  if (!flow.phone) return <Redirect href="/onboarding" />;

  const submit = async () => {
    if (!isStrongEnough(password)) return setError('Пароль закороткий або без літер чи цифр');
    if (password !== repeat) return setError('Паролі не збігаються');
    setError(undefined);
    hide();
    setLoading(true);
    if (registering) {
      const result = await call(() =>
        publicClient.POST('/api/v1/auth/complete-registration', {
          body: { dateOfBirth: flow.dateOfBirth ?? '', password },
          headers: { Authorization: `Bearer ${flow.registrationToken ?? ''}` },
        }),
      );
      setLoading(false);
      if (result.ok) {
        await startSession(result.data);
        router.replace(isOrganizationSignUp() ? '/organization/settings' : '/profile-setup');
      } else if (result.status === 422) {
        setError(messages.underage);
      } else if (result.status === 401 || result.status === 404) {
        // The registration token expired or the registration was removed: start again on В5.
        updateAuthFlow({ registrationToken: undefined });
        setError('Реєстрація застаріла. Почни ще раз.');
      } else {
        show(failureSnackbar(result));
      }
      return;
    }
    const result = await call(() =>
      publicClient.POST('/api/v1/auth/password-reset/confirm', {
        body: { phone: flow.phone, code: flow.code ?? '', password },
      }),
    );
    setLoading(false);
    if (result.ok) {
      await startSession(result.data);
      openCatalog();
    } else if (result.status === 429) {
      router.push('/too-many-attempts');
    } else if (result.status === 422) {
      setError(`${messages.code}. Повернись і введи його ще раз.`);
    } else {
      show(failureSnackbar(result));
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthLayout
        title={registering ? 'Пароль для входу' : 'Новий пароль'}
        subtitle={
          registering
            ? 'Номер підтверджено. Придумай пароль, щоб входити з ним.'
            : 'Код підтверджено. Придумай новий пароль для входу.'
        }
        footer={
          <Button
            label={registering ? 'Далі' : 'Зберегти й увійти'}
            variant="dark"
            onPress={() => void submit()}
            loading={loading}
            disabled={!password || !repeat}
          />
        }
      >
        <TextField
          label="Новий пароль"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
        />
        <TextField
          label="Повтори пароль"
          value={repeat}
          onChangeText={setRepeat}
          secureTextEntry
          autoComplete="new-password"
          onSubmitEditing={() => void submit()}
          error={error}
        />
        <Text className="font-inter text-caption text-text-secondary">Щонайменше 8 символів, з літерами й цифрами</Text>
      </AuthLayout>
      {snackbar && <Snackbar {...snackbar} />}
    </>
  );
}
