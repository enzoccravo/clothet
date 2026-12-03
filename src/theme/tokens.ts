// Espelha o tailwind.config.js — usar aqui quando uma lib (ex: ícones, SVG)
// precisar de uma cor em formato hex e não aceitar className.

export const colors = {
  bgBase: "#FAF8F5",
  surface: "#FFFFFF",
  ink: "#2B2622",
  inkSoft: "#8A8078",
  terracotta: "#C97C6D",
  sage: "#A8B5A0",
  blush: "#F2C6C2",
  hairline: "#ECE7E1",
  danger: "#B94A3D",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
  "4xl": 64,
} as const;

export const radius = {
  card: 16,
  control: 12,
  pill: 999,
} as const;
