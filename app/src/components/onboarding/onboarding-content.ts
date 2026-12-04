// Written with the help of Claude
import type { IconName } from '@/components/ui/icon';

// В2 "Як це працює".
export const steps: { icon: IconName; title: string; note: string; accent?: boolean }[] = [
  { icon: 'home', title: 'Обери подію', note: 'Концерти, виставки, лекції у твоєму місті' },
  { icon: 'matches', title: 'Що ти шукаєш?', note: 'Компанію на вечір, дружбу чи побачення' },
  {
    icon: 'check',
    title: 'Прийми метч',
    note: 'Ми підберемо тобі найцікавішу компанію. Далі все в твоїх руках.',
    accent: true,
  },
];

// В3 "Безпечний простір".
export const rules: { icon: IconName; text: string }[] = [
  { icon: 'user', text: 'Лише для людей від 18 років' },
  { icon: 'send', text: 'Твої контакти побачить лише взаємний метч' },
  { icon: 'danger', text: 'Модератори стежать за порядком і реагують на кожну скаргу' },
];

// The ways out of the onboarding, the same on a phone and on a desktop.
export type OnboardingLinks = {
  onSignUp: () => void;
  onSignIn: () => void;
  onGuest: () => void;
  onOrganizations: () => void;
};
