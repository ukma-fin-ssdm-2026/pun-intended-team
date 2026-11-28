// Written with the help of Claude
// AI Usage: design tokens generated from the Figma variables; reviewed by Daryna Halytska.

// Names follow the Figma variables (`brand/coral` → `colors.brand.coral`), so a token can be traced back to the design.
export const colors = {
  brand: {
    coral: '#DF544A',
    'coral-dark': '#B83E35',
    'coral-soft': '#FCEBE9',
    ink: '#121212',
  },
  text: {
    primary: '#121212',
    secondary: '#6B6B6B',
    'on-dark': '#FFFFFF',
    'on-dark-muted': '#CFCFCF',
  },
  surface: {
    background: '#F8F8F8',
    card: '#FFFFFF',
  },
  border: {
    default: '#EBEBE9',
  },
};

export const fontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  // The "Nearby" logotype.
  logo: 'OtomanopeeOne_400Regular',
};

// Size and line height of the Figma text styles; the weight comes from the font family.
export const typography = {
  logo: { fontSize: 30, lineHeight: 43 },
  display: { fontSize: 28, lineHeight: 34 },
  h1: { fontSize: 22, lineHeight: 28 },
  h2: { fontSize: 18, lineHeight: 24 },
  title: { fontSize: 16, lineHeight: 22 },
  body: { fontSize: 15, lineHeight: 22 },
  label: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 13, lineHeight: 18 },
  button: { fontSize: 16, lineHeight: 20 },
  'button-sm': { fontSize: 12, lineHeight: 15 },
  tag: { fontSize: 11, lineHeight: 14 },
  // The price badge on an event cover; Figma's line height is "auto", which Inter renders at about 1.21.
  price: { fontSize: 14, lineHeight: 17 },
  // "Nearby/Desktop/Hero" and "Nearby/Desktop/H1" of the 1440 px frames.
  'desktop-hero': { fontSize: 44, lineHeight: 52 },
  'desktop-h1': { fontSize: 32, lineHeight: 40 },
  // The logotype on the left half of DВ1–DВ4.
  'desktop-logo': { fontSize: 40, lineHeight: 58 },
};

// The desktop frames: a 76 px header, and content 1200 px wide inside 120 px margins of the 1440 px frame.
export const desktop = {
  headerHeight: 76,
  contentWidth: 1200,
  // Sheets become centered dialogs this wide; the small "01 Вікно" dialogs are narrower.
  sheetWidth: 520,
  dialogWidth: 440,
  // A centered dialog keeps this much of the window above and below it; a taller one scrolls inside.
  dialogMargin: 40,
};

// CSS box-shadow strings; React Native supports them on iOS, Android and web (New Architecture).
export const shadows = {
  small: '0px 1px 3px rgba(13, 13, 26, 0.08)',
  medium: '0px 4px 16px rgba(13, 13, 26, 0.14)',
  // Figma DROP_SHADOW radius 24, spread −6; its CSS export shows half the radius in drop-shadow().
  button: '0px 10px 24px -6px rgba(0, 0, 0, 0.22)',
  tabActive: '0px 0px 18px 2px rgba(223, 84, 74, 0.35), 0px 4px 10px rgba(223, 84, 74, 0.25)',
  // "Кнопка / Знайти мені метч" of "таб бар новий".
  matchButton: '0px 0px 10px 0px rgba(223, 84, 74, 0.35), 0px 6px 26px 2px rgba(223, 84, 74, 0.45)',
  toggleKnob: '0px 1px 3px rgba(0, 0, 0, 0.18)',
};

// The tab bar is not a rectangle, so its shadow follows the drawn shape instead of using box-shadow.
export const tabBarShadow = { offsetY: -4, blur: 16, opacity: 0.06 };
// "03 Панель дії" of "таб бар новий": a black drop shadow 4 px up, Figma radius 18, 7%.
export const actionBarShadow = { offsetY: -4, blur: 18, opacity: 0.07 };
