/** The music server (CloudFront). The songs stay there (spec Section 2). */
export const SONG_HOST = 'https://d26icxokvtdw5w.cloudfront.net';

export interface Song {
  readonly title: string;
  /** A path on SONG_HOST: the cleaned files, without embedded cover art (spec 5.2). */
  readonly file: `audio/v2/${string}.mp3`;
  /** A file in src/assets/songs/. */
  readonly coverFile: string;
}

/** Today's four songs, in today's order (spec 3.3). */
export const songs: readonly Song[] = [
  {
    title: 'Dancing Barefoot',
    file: 'audio/v2/dancing-barefoot.mp3',
    coverFile: 'dancing-barefoot.jpg',
  },
  { title: 'Libera Me', file: 'audio/v2/libera-me.mp3', coverFile: 'libera-me.jpg' },
  { title: 'Oru Naalaikkul', file: 'audio/v2/oru-naalaikkul.mp3', coverFile: 'oru-naalaikkul.jpg' },
  { title: 'Naan', file: 'audio/v2/naan.mp3', coverFile: 'naan.jpg' },
];

/** "Oru Naalaikkul" stays the default. */
export const DEFAULT_SONG_INDEX = 2;

export function songUrl(song: Song): string {
  return `${SONG_HOST}/${song.file}`;
}
