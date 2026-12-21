/** A song as the player script gets it from the page. */
export interface PlayerSong {
  readonly title: string;
  readonly url: string;
  /** The cover shown in the player (optimised WebP). */
  readonly cover: string;
  /** The cover for the lock screen (JPEG, which every platform shows). */
  readonly artwork: string;
}

export function nextIndex(index: number, length: number): number {
  return (index + 1) % length;
}

export function previousIndex(index: number, length: number): number {
  return (index - 1 + length) % length;
}

/** How much of the song has played, 0–100; 0 until its length is known. */
export function progressPercent(currentTime: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(100, Math.max(0, (currentTime / duration) * 100));
}
