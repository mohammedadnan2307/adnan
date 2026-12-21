import { loadWhenNeeded } from '../lib/loading/index';
import { type ClipSource, pickClipSource } from '../lib/media/clip-source';

const button = document.querySelector<HTMLButtonElement>('[data-avatar-clip]');
const video = button?.querySelector('video');
if (button && video) setUpAvatarClip(button, video);

/**
 * The greeting clip (spec 5.2): downloaded in the background step or on intent, held in
 * memory as a blob: URL, and played from the start on mouse hover, a tap, a click, or
 * Enter or Space. Under reduced motion, hovering does nothing.
 */
function setUpAvatarClip(button: HTMLButtonElement, video: HTMLVideoElement): void {
  const sources = JSON.parse(button.dataset.sources ?? '[]') as ClipSource[];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inMemory = false;
  /** The visitor asked for the clip (perhaps before it finished downloading). */
  let wanted = false;
  /** Counts play and stop requests, so a late seek or play() answers only the latest. */
  let request = 0;
  /** The `seeked` listener of the restart still waiting for its seek, if any. */
  let pendingStart: (() => void) | undefined;
  /** The request whose playback has really started (its `playing` came), or -1. */
  let playingRequest = -1;

  const dropPendingStart = (): void => {
    if (pendingStart) video.removeEventListener('seeked', pendingStart);
    pendingStart = undefined;
  };

  /**
   * The one way the clip plays: from the start, for hover, a tap, a click, or Enter or Space.
   * Firefox stalls on a seek made while the clip plays, and on play() straight after a seek,
   * so: pause, seek to 0 only if needed, and play once the seek is done.
   */
  function play(): void {
    wanted = true;
    if (!inMemory) return;
    const id = ++request;
    dropPendingStart();
    const start = (): void => {
      pendingStart = undefined;
      if (!wanted || id !== request) return;
      video.play().catch(() => {
        // A newer request's pause() also rejects this play(): leave that request alone.
        if (id === request) stop();
      });
    };
    video.pause();
    if (video.currentTime > 0) video.currentTime = 0;
    // `seeking` also covers an earlier request's seek that hasn't finished.
    if (video.seeking) {
      pendingStart = start;
      video.addEventListener('seeked', start, { once: true });
    } else {
      start();
    }
  }
  function stop(): void {
    wanted = false;
    request++;
    dropPendingStart();
    video.pause();
    button.classList.remove('is-playing');
  }

  video.addEventListener('playing', () => {
    playingRequest = request;
    button.classList.add('is-playing');
  });
  /** The clip played to its end: back to the photo, once per playback. */
  const finish = (): void => {
    if (playingRequest !== request) return;
    playingRequest = -1;
    stop();
  };
  video.addEventListener('ended', finish);
  // Linux WebKit sometimes reaches the end without firing `ended`, so reaching the end while
  // playing counts too. A restart pauses and seeks to 0 first, so an old end position can't
  // finish the new playback, and `playingRequest` waits for the new playback's `playing`.
  video.addEventListener('timeupdate', () => {
    if (video.paused || video.seeking || !Number.isFinite(video.duration)) return;
    if (video.currentTime >= video.duration - 0.05) finish();
  });

  loadWhenNeeded(button, () => {
    void download();
  });

  async function download(): Promise<void> {
    const source = pickClipSource(sources, (type) => video.canPlayType(type));
    if (!source) return; // The photo stays.
    try {
      const response = await fetch(source.url, { priority: 'low' });
      if (!response.ok) return;
      video.preload = 'auto'; // Decode ahead of the tap: WebKit won't otherwise.
      video.src = URL.createObjectURL(await response.blob());
      inMemory = true;
      if (wanted) play();
    } catch {
      // The photo stays (spec 5.2).
    }
  }

  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse' && !reducedMotion.matches) play();
  });
  button.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') stop();
  });
  // A click covers a tap, a mouse click, and Enter or Space on the focused button.
  button.addEventListener('click', play);
}
