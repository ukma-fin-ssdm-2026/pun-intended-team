// Written with the help of Claude
// No Figma frame; laid out as the delete dialog.
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Overlay } from '@/components/ui/overlay';
import { shadows } from '@/styles/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onDiscard: () => void;
};

// Asked before an editor with something in it closes; "Писати далі" and the backdrop return to it.
export function DiscardPostDialog({ visible, onClose, onDiscard }: Props) {
  return (
    <Overlay visible={visible} onClose={onClose} placement="center">
      <View
        accessibilityViewIsModal
        className="gap-5 rounded-[28px] bg-surface-card px-5 pb-5 pt-7"
        style={{ boxShadow: shadows.medium }}
      >
        <View className="items-center gap-2.5">
          <Text accessibilityRole="header" className="text-center font-inter-bold text-h1 text-text-primary">
            Скасувати допис?
          </Text>
          <Text className="text-center font-inter text-caption text-text-secondary">Написане не збережеться.</Text>
        </View>
        <Button label="Скасувати допис" variant="dark" onPress={onDiscard} />
        <Button label="Писати далі" variant="light" onPress={onClose} />
      </View>
    </Overlay>
  );
}
