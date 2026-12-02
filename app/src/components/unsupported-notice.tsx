// Written with the help of Claude
// AI Usage: unsupported browser notice for FR-033; not in Figma, built on the С1–С3 layout; reviewed by Viktoriia Baran.
import { SystemState } from '@/components/system-state';
import { Icon } from '@/components/ui/icon';
import { colors } from '@/styles/tokens';

export function UnsupportedNotice() {
  return (
    <SystemState
      icon={<Icon name="state-danger" size={34} color={colors.text['on-dark']} />}
      title="Браузер не підтримується"
      description="Відкрий Nearby в актуальній версії Chrome, Safari, Firefox або Edge."
    />
  );
}
