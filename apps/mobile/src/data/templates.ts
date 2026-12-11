import type { TemplateSummary } from '../components/TemplateCard';

/**
 * Placeholder template catalogue for Phase 0. Templates are UI-only until the
 * Phase 2 template engine lands; tapping one routes into the media picker
 * (or the Pro upsell for premium entries).
 */
export const TEMPLATES: TemplateSummary[] = [
  {
    id: 'tpl_golden_hour',
    title: 'Golden hour travel',
    category: 'TRAVEL',
    gradient: ['#FF8A3D', '#7E2A12'],
    icon: 'sunny-outline',
    durationMs: 18_000,
  },
  {
    id: 'tpl_birthday',
    title: 'Birthday memories',
    category: 'BIRTHDAY',
    gradient: ['#6A45FF', '#33167F'],
    icon: 'gift-outline',
    durationMs: 22_000,
  },
  {
    id: 'tpl_vlog',
    title: 'Fast-paced vlog',
    category: 'VLOG',
    gradient: ['#1E9C8B', '#0A3F3A'],
    icon: 'videocam-outline',
    durationMs: 15_000,
  },
  {
    id: 'tpl_promo',
    title: 'Product promo',
    category: 'PROMO',
    gradient: ['#2B6CFF', '#10206B'],
    icon: 'bag-handle-outline',
    durationMs: 20_000,
    pro: true,
  },
  {
    id: 'tpl_lyric',
    title: 'Lyric story',
    category: 'MUSIC',
    gradient: ['#E14C9E', '#66154A'],
    icon: 'musical-notes-outline',
    durationMs: 30_000,
    pro: true,
  },
  {
    id: 'tpl_minimal',
    title: 'Minimal slideshow',
    category: 'SLIDES',
    gradient: ['#4B4B63', '#171722'],
    icon: 'images-outline',
    durationMs: 12_000,
  },
];
