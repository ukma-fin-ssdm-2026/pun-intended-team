// Written with the help of Claude
// AI Usage: coral radial gradient from the Figma catalog header and event covers; reviewed by Daryna Halytska.
import { useId } from 'react';
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

// The Figma gradient fill: coral in the corner, a black band, coral again at the far edge.
const stops: [offset: number, color: string][] = [
  [0, 'rgb(217,85,80)'],
  [0.080875, 'rgb(163,64,60)'],
  [0.16175, 'rgb(109,43,40)'],
  [0.20219, 'rgb(81,32,30)'],
  [0.24263, 'rgb(54,21,20)'],
  [0.28306, 'rgb(27,11,10)'],
  [0.30328, 'rgb(14,5,5)'],
  [0.3235, 'rgb(0,0,0)'],
  [0.4586, 'rgb(0,0,0)'],
  [0.49244, 'rgb(14,5,5)'],
  [0.52628, 'rgb(27,11,10)'],
  [0.59395, 'rgb(54,21,20)'],
  [0.66163, 'rgb(81,32,30)'],
  [0.7293, 'rgb(109,43,40)'],
  [0.86465, 'rgb(163,64,60)'],
  [1, 'rgb(217,85,80)'],
];

// Frame size and gradient transform of each place the gradient is used in Figma; the drawing stretches to the view.
const presets = {
  header: { width: 390, height: 484, transform: 'matrix(46.5 76.637 -41.64 85.833 10.803 -35.526)' },
  cover: { width: 334, height: 170, transform: 'matrix(39.823 26.918 -35.661 30.148 9.2518 -12.478)' },
  // "00 Фон / Градієнт" of 04 Пошук компанії.
  search: { width: 390, height: 472, transform: 'matrix(46.5 74.736 -41.64 83.704 10.803 -34.645)' },
  // The full-screen background of 05 Запропонований метч and its states.
  screen: { width: 390, height: 844, transform: 'matrix(46.5 133.64 -41.64 149.67 10.803 -61.95)' },
  // "01 Шапка" of 07 Взаємний метч.
  mutual: { width: 390, height: 354, transform: 'matrix(46.5 56.052 -41.64 62.778 10.803 -25.984)' },
  // The 178 px header of the Метчі tab.
  tabHeader: { width: 390, height: 178, transform: 'matrix(46.5 28.185 -41.64 31.567 10.803 -13.065)' },
  // The 137 px header of the Оголошення tab.
  announcements: { width: 390, height: 137, transform: 'matrix(46.5 21.693 -41.64 24.296 10.803 -10.056)' },
  // The default cover of П1 Редагувати профіль.
  profileCover: { width: 350, height: 108, transform: 'matrix(41.73 17.101 -37.37 19.153 9.695 -7.9272)' },
  // The header of the sign-in and sign-up screens (В4–В8). Figma's transform grows linearly with the header height, so
  // stretching this 234 px frame to the header gives Figma's gradient at any height.
  auth: { width: 390, height: 234, transform: 'matrix(46.5 37.052 -41.64 41.498 10.803 -17.176)' },
  // "01 Hero" of the D01 desktop catalog, 1440 px wide.
  desktopHero: { width: 1440, height: 432, transform: 'matrix(171.69 68.403 -153.75 76.611 39.888 -31.709)' },
  // A 40 px event thumbnail without a cover.
  thumb: { width: 40, height: 40, transform: 'matrix(4.7692 6.3336 -4.2708 7.0936 1.108 -2.936)' },
};

export type GradientFrame = { width: number; height: number; transform: string };

// A preset, or the frame size and gradient transform of a one-off place (e.g. the onboarding tiles).
type Props = { preset: keyof typeof presets; frame?: never } | { frame: GradientFrame; preset?: never };

// How far an iOS scroll view can bounce past its top on a hard pull, in px.
const OVERSCROLL = 400;

// Fills its parent; position the parent.
export function CoralGradient({ preset, frame }: Props) {
  const drawn = frame ?? presets[preset];
  return <GradientSvg frame={drawn} top={0} bottom={drawn.height} height="100%" style={StyleSheet.absoluteFill} />;
}

// The gradient as it goes on above the top of its parent, which a scroll view shows when it bounces past its top: on
// iOS, and in a browser with a trackpad or a touch screen. Give it a parent of the gradient's size that does not clip.
// Android stretches the content instead.
export function CoralOverscroll({ preset }: { preset: keyof typeof presets }) {
  if (Platform.OS === 'android') return null;
  const frame = presets[preset];
  return (
    <GradientSvg
      frame={frame}
      top={-OVERSCROLL}
      bottom={0}
      height={`${(OVERSCROLL / frame.height) * 100}%`}
      style={{ position: 'absolute', left: 0, right: 0, bottom: '100%' }}
    />
  );
}

// Draws the frame's rows from `top` to `bottom`, in the frame's units, stretched to `height`.
function GradientSvg({
  frame: { width, transform },
  top,
  bottom,
  height,
  style,
}: {
  frame: GradientFrame;
  top: number;
  bottom: number;
  height: `${number}%`;
  style: StyleProp<ViewStyle>;
}) {
  // Several gradients can be on screen at once, and on the web their ids share one document.
  const id = `coral-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <Svg
      width="100%"
      height={height}
      viewBox={`0 ${top} ${width} ${bottom - top}`}
      preserveAspectRatio="none"
      pointerEvents="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={10} gradientTransform={transform}>
          {stops.map(([offset, color]) => (
            <Stop key={offset} offset={offset} stopColor={color} />
          ))}
        </RadialGradient>
      </Defs>
      <Rect x={0} y={top} width={width} height={bottom - top} fill={`url(#${id})`} />
    </Svg>
  );
}
