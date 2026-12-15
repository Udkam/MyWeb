/** TetraMorph Design System v1.0 — type faces, weights, and roles. */
export const TYPOGRAPHY = {
  fontFamily: {
    brand: '"Noto Sans SC", system-ui, sans-serif',
    chineseUi: '"Noto Sans SC", "Noto Sans SC Full", "Microsoft YaHei UI", "PingFang SC", sans-serif',
    chineseDisplay: '"Noto Sans SC", "Noto Sans SC Full", "Microsoft YaHei UI", "PingFang SC", sans-serif',
    englishUi: '"Noto Sans SC", "Noto Sans SC Full", "Segoe UI", sans-serif',
    data: '"Geist Mono", "Cascadia Mono", monospace',
  },
  weight: {
    brand: 900,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  scale: {
    display: { size: 28, weight: 700, lineHeight: 1.1 },
    heading: { size: 24, weight: 700, lineHeight: 1.16 },
    cardTitle: { size: 14, weight: 600, lineHeight: 1.3 },
    value: { size: 24, weight: 700, lineHeight: 1.08 },
    body: { size: 14, weight: 500, lineHeight: 1.5 },
    caption: { size: 12, weight: 500, lineHeight: 1.4 },
  },
} as const;
