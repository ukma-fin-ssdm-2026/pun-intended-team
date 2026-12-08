// Written with the help of Claude
import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/button';

type HostNode = { props: { style?: StyleProp<ViewStyle>; pointerEvents?: string }; children: (HostNode | string)[] };

const HOVER_LAYER = 'rgba(0, 0, 0, 0.1)';

function hoverLayers(node: HostNode | string | null | undefined): HostNode[] {
  if (!node || typeof node === 'string') return [];
  const own = StyleSheet.flatten(node.props.style)?.backgroundColor === HOVER_LAYER ? [node] : [];
  return [...own, ...node.children.flatMap(hoverLayers)];
}

describe('Button', () => {
  // The hover layer is removed on press; a browser sends no click when the press started on a removed element.
  test('keeps the hover layer from being the click target', async () => {
    await render(<Button label="Далі" />);

    await fireEvent(screen.getByRole('button', { name: 'Далі' }), 'hoverIn');

    const layers = hoverLayers(screen.root as unknown as HostNode);
    expect(layers).toHaveLength(1);
    expect(layers[0]?.props.pointerEvents).toBe('none');
  });

  test('is pressed after a hover', async () => {
    const onPress = jest.fn();
    await render(<Button label="Далі" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Далі' });

    await fireEvent(button, 'hoverIn');
    await fireEvent.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
