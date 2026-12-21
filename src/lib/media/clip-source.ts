/** The greeting clip's two formats (spec 5.2). The MP4's level is checked in Phase 3 Task 1. */
export const CLIP_TYPES = {
  mp4: 'video/mp4; codecs="hvc1.1.6.L90.B0"',
  webm: 'video/webm; codecs="vp9"',
} as const;

export interface ClipSource {
  readonly url: string;
  readonly type: string;
}

/**
 * The source to download: the first the browser says it "probably" plays, else the first
 * it "maybe" plays, else none (the photo stays).
 */
export function pickClipSource(
  sources: readonly ClipSource[],
  canPlayType: (type: string) => string,
): ClipSource | undefined {
  return (
    sources.find((source) => canPlayType(source.type) === 'probably') ??
    sources.find((source) => canPlayType(source.type) === 'maybe')
  );
}
