/**
 * Placeholder music catalogue for the Phase 0 demo. The client's licensed
 * library is delivered in Phase 1; these entries exercise the music track,
 * search and mood UI without shipping unlicensed audio.
 */
export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  durationMs: number;
  pro?: boolean;
  accent: string;
}

export const MUSIC_MOODS = ['All', 'Upbeat', 'Chill', 'Cinematic', 'Festive', 'Lo-fi'] as const;

export type MusicMood = (typeof MUSIC_MOODS)[number];

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'track_monsoon',
    title: 'Monsoon drive',
    artist: 'Reelix Library',
    mood: 'Chill',
    durationMs: 32_000,
    accent: '#2B6CFF',
  },
  {
    id: 'track_goa',
    title: 'Goa sunset',
    artist: 'Reelix Library',
    mood: 'Chill',
    durationMs: 28_000,
    accent: '#FF8A3D',
  },
  {
    id: 'track_festival',
    title: 'Festival dhol',
    artist: 'Reelix Library',
    mood: 'Festive',
    durationMs: 24_000,
    accent: '#E14C9E',
  },
  {
    id: 'track_rise',
    title: 'Rise up',
    artist: 'Reelix Library',
    mood: 'Upbeat',
    durationMs: 30_000,
    accent: '#6A45FF',
  },
  {
    id: 'track_city',
    title: 'City lights',
    artist: 'Reelix Library',
    mood: 'Upbeat',
    durationMs: 26_000,
    accent: '#1E9C8B',
  },
  {
    id: 'track_epic',
    title: 'Epic horizon',
    artist: 'Reelix Library',
    mood: 'Cinematic',
    durationMs: 38_000,
    accent: '#7E2A12',
  },
  {
    id: 'track_memory',
    title: 'Slow memory',
    artist: 'Reelix Library',
    mood: 'Cinematic',
    durationMs: 34_000,
    pro: true,
    accent: '#4B4B63',
  },
  {
    id: 'track_lofi',
    title: 'Late night lo-fi',
    artist: 'Reelix Library',
    mood: 'Lo-fi',
    durationMs: 36_000,
    accent: '#8E5BFF',
  },
  {
    id: 'track_rain',
    title: 'Window rain',
    artist: 'Reelix Library',
    mood: 'Lo-fi',
    durationMs: 29_000,
    accent: '#3A6EA5',
  },
  {
    id: 'track_celebration',
    title: 'Celebration',
    artist: 'Reelix Library',
    mood: 'Festive',
    durationMs: 22_000,
    pro: true,
    accent: '#FFB020',
  },
];
