// Written with the help of Claude
// AI Usage: modal layer with the Figma backdrop for dialogs and sheets; reviewed by Daryna Halytska.
import type { ReactNode } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';

import { useIsDesktop } from '@/hooks/use-is-desktop';
import { desktop } from '@/styles/tokens';

type Props = {
  visible: boolean;
  // Backdrop tap, the Android back button and Esc in a browser; in Figma the backdrop goes back.
  onClose: () => void;
  // center = dialog ("01 Вікно"), bottom = sheet ("01 Шторка"). On a desktop both are centered dialogs.
  placement: 'center' | 'bottom';
  // The dialog's width on a desktop, for one wider than the usual dialog or sheet.
  desktopWidth?: number;
  children: ReactNode;
};

export function Overlay({ visible, onClose, placement, desktopWidth, children }: Props) {
  const isDesktop = useIsDesktop();
  const { height } = useWindowDimensions();
  const sheet = placement === 'bottom';

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View
        className={`flex-1 ${
          isDesktop ? 'items-center justify-center px-5' : sheet ? 'justify-end' : 'justify-center px-5'
        }`}
        style={isDesktop ? { paddingVertical: desktop.dialogMargin } : undefined}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрити"
          onPress={onClose}
          className="absolute inset-0 bg-[rgba(18,18,18,0.6)]"
        />
        {isDesktop ? (
          // A sheet's own corners are rounded at the top only; as a dialog it is rounded all round. The height is a number,
          // not a share of the padded box, so a tall dialog's content can shrink and scroll inside it (useDialogMaxHeight).
          <View
            className={`max-w-full ${sheet ? 'overflow-hidden rounded-[28px]' : ''}`}
            style={{
              width: desktopWidth ?? (sheet ? desktop.sheetWidth : desktop.dialogWidth),
              maxHeight: height - 2 * desktop.dialogMargin,
            }}
          >
            {children}
          </View>
        ) : (
          children
        )}
      </View>
    </Modal>
  );
}

/** How tall a centered desktop dialog may be in this window. */
export function useDialogMaxHeight(): number {
  return useWindowDimensions().height - 2 * desktop.dialogMargin;
}
