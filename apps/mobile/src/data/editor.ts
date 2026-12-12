import type {
  ClipTransition,
  FilterId,
  TextAlign,
  TextAnimation,
  TextFont,
} from '@reelix/shared';

export const TEXT_FONTS: { id: TextFont; label: string; sample: string }[] = [
  { id: 'clean', label: 'Clean', sample: 'Aa' },
  { id: 'bold', label: 'Bold', sample: 'Aa' },
  { id: 'script', label: 'Script', sample: 'Aa' },
  { id: 'serif', label: 'Serif', sample: 'Aa' },
];

export const TEXT_ANIMATIONS: { id: TextAnimation; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'pop', label: 'Pop' },
  { id: 'typewriter', label: 'Typewriter' },
];

export const TEXT_ALIGNMENTS: { id: TextAlign; icon: string; label: string }[] = [
  { id: 'left', icon: 'reorder-three-outline', label: 'Left' },
  { id: 'center', icon: 'menu-outline', label: 'Center' },
  { id: 'right', icon: 'reorder-two-outline', label: 'Right' },
];

export const TEXT_COLORS = [
  '#FFFFFF',
  '#0A0A0F',
  '#6A45FF',
  '#FF8A3D',
  '#38D996',
  '#FF5D6C',
  '#FFD166',
  '#5BC0EB',
] as const;

export const VIDEO_FILTERS: {
  id: FilterId;
  label: string;
  /** Preview approximation until the native exporter applies real colour LUTs. */
  tint: string;
}[] = [
  { id: 'none', label: 'Original', tint: 'transparent' },
  { id: 'warm', label: 'Warm', tint: 'rgba(255, 138, 61, 0.20)' },
  { id: 'cool', label: 'Cool', tint: 'rgba(43, 108, 255, 0.18)' },
  { id: 'mono', label: 'Mono', tint: 'rgba(160, 160, 178, 0.26)' },
  { id: 'vivid', label: 'Vivid', tint: 'rgba(106, 69, 255, 0.16)' },
  { id: 'fade', label: 'Fade', tint: 'rgba(244, 244, 248, 0.16)' },
];

export function filterTint(id: FilterId | undefined): string {
  return VIDEO_FILTERS.find((filter) => filter.id === id)?.tint ?? 'transparent';
}

export const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2] as const;

export const TRANSITION_OPTIONS: {
  id: ClipTransition;
  label: string;
  desc: string;
  icon: string;
}[] = [
  { id: 'none', label: 'None', desc: 'Hard cut', icon: 'remove-outline' },
  { id: 'fade', label: 'Fade', desc: 'From black', icon: 'moon-outline' },
  { id: 'flash', label: 'Flash', desc: 'White pop', icon: 'flash-outline' },
  { id: 'slide', label: 'Slide', desc: 'Push in', icon: 'arrow-forward-outline' },
  { id: 'zoom', label: 'Zoom', desc: 'Scale in', icon: 'scan-outline' },
];

export const TRIM_STEP_MS = 500;

export const TEXT_POSITIONS: { label: string; y: number }[] = [
  { label: 'Top', y: 0.18 },
  { label: 'Middle', y: 0.48 },
  { label: 'Bottom', y: 0.78 },
];
