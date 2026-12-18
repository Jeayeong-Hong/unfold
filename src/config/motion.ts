export const motion = {
  rain: { duration: 1550, columns: 47, mobileColumns: 23, glyphsPerColumn: 19 },
  aircraft: { duration: 1650, fieldOfView: 43, coverFrom: 0.42, coverTo: 0.65 },
  book: {
    arrive: 540,
    open: 820,
    close: 690,
    depart: 520,
    flip: 720,
    segments: 52,
  },
  pixelRatio: { desktop: 1.65, mobile: 1.15 },
} as const;

export const motionEnabled = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches;
export const highQuality = () =>
  !matchMedia("(max-width: 767px), (pointer: coarse)").matches;
