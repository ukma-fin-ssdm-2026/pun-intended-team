// Written with the help of Claude
import { Text, View } from 'react-native';

import type { ApiImage } from '@/api/images';
import { ApiPicture } from '@/components/pictures/picture';

type Props = { initial: string; photo?: ApiImage | null; size: number };

/** A round photo, or the initial without one, ringed for the dark matching screens. */
export function PersonAvatar({ initial, photo, size }: Props) {
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-surface-background"
      style={{ width: size, height: size, boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.28)' }}
    >
      {photo ? (
        <ApiPicture image={photo} />
      ) : (
        <Text className="font-inter-bold text-text-secondary" style={{ fontSize: size * 0.4 }}>
          {initial}
        </Text>
      )}
    </View>
  );
}
