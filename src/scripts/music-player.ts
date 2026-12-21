import { SONG_HOST } from '../data/songs';
import { afterFirstScreen } from '../lib/loading/background';
import { browserEnvironment } from '../lib/loading/index';
import { onIntent } from '../lib/loading/intent';
import { nextIndex, type PlayerSong, previousIndex, progressPercent } from '../lib/media/playlist';

const FAILED = "Couldn't load this song.";

const player = document.querySelector<HTMLElement>('[data-music-player]');
if (player) setUpPlayer(player);

/** The music player (spec 5.2). */
function setUpPlayer(player: HTMLElement): void {
  const audio = player.querySelector<HTMLAudioElement>('[data-audio]');
  const title = player.querySelector<HTMLElement>('[data-song-title]');
  const progress = player.querySelector<HTMLInputElement>('[data-progress]');
  const cover = player.querySelector<HTMLImageElement>('[data-cover]');
  const playButton = player.querySelector<HTMLButtonElement>('[data-play]');
  const previous = player.querySelector<HTMLButtonElement>('[data-previous]');
  const next = player.querySelector<HTMLButtonElement>('[data-next]');
  const status = player.querySelector<HTMLElement>('[data-status]');
  const nowPlaying = player.querySelector<HTMLElement>('[data-now-playing]');
  if (
    !audio ||
    !title ||
    !progress ||
    !cover ||
    !playButton ||
    !previous ||
    !next ||
    !status ||
    !nowPlaying
  )
    return;

  const playlist = JSON.parse(player.dataset.playlist ?? '[]') as PlayerSong[];
  let index = Number(player.dataset.start ?? '0');
  let seeking = false;

  const setPlaying = (playing: boolean): void => {
    player.classList.toggle('is-playing', playing);
    playButton.setAttribute('aria-pressed', String(playing));
  };
  const fail = (): void => {
    // Firefox with no sound output fails mid-play but keeps the clock running, which would
    // end the song and move on to the next one, again and again. Stop it here.
    if (!audio.paused) audio.pause();
    setPlaying(false);
    status.textContent = FAILED;
  };
  // The markup has no song URL, so no engine can fetch a song early (WebKit on Linux ignores
  // preload="none"). The source is set only when the song may load: buffering or a play.
  const setSource = (): boolean => {
    const song = playlist[index];
    if (audio.hasAttribute('src') || !song) return false;
    audio.src = song.url;
    return true;
  };
  const describe = (song: PlayerSong): void => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      album: 'Favorite Songs',
      artwork: [{ src: new URL(song.artwork, location.href).href, type: 'image/jpeg' }],
    });
  };
  const show = (newIndex: number): void => {
    const song = playlist[newIndex];
    if (!song) return;
    index = newIndex;
    title.textContent = song.title;
    nowPlaying.textContent = `Current song: ${song.title}`;
    cover.src = song.cover;
    audio.src = song.url;
    progress.value = '0';
    status.textContent = '';
    describe(song);
  };
  const play = (): void => {
    status.textContent = '';
    setSource();
    // After a network error, a tap tries the song again.
    if (audio.error) audio.load();
    // A song that fails while loading reports through the audio element's error event. If it
    // failed before this tap (Firefox fails an aborted request as soon as the pointer is down),
    // there is no new event, so the rejected play() reports it instead.
    audio.play().catch(() => {
      if (audio.error) fail();
    });
  };
  const go = (newIndex: number): void => {
    show(newIndex);
    play();
  };

  audio.addEventListener('play', () => {
    setPlaying(true);
  });
  audio.addEventListener('pause', () => {
    setPlaying(false);
  });
  audio.addEventListener('ended', () => {
    go(nextIndex(index, playlist.length));
  });
  audio.addEventListener('error', fail);
  audio.addEventListener('timeupdate', () => {
    if (!seeking) progress.value = String(progressPercent(audio.currentTime, audio.duration));
  });

  progress.addEventListener('pointerdown', () => {
    seeking = true;
  });
  // A press that doesn't change the value (a tap on the thumb, or a touch that becomes a
  // scroll) fires no `change`, so every way a press can end clears the flag.
  for (const type of ['change', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    progress.addEventListener(type, () => {
      seeking = false;
    });
  }
  progress.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (Number(progress.value) / 100) * audio.duration;
    }
  });

  playButton.addEventListener('click', () => {
    if (audio.paused) play();
    else audio.pause();
  });
  previous.addEventListener('click', () => {
    go(previousIndex(index, playlist.length));
  });
  next.addEventListener('click', () => {
    go(nextIndex(index, playlist.length));
  });

  if ('mediaSession' in navigator) {
    const first = playlist[index];
    if (first) describe(first);
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', () => {
      audio.pause();
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => {
      go(previousIndex(index, playlist.length));
    });
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      go(nextIndex(index, playlist.length));
    });
  }

  // Loading (spec 5.2): nothing with the first screen. The background step opens the
  // connection, then buffers the start of the current song once the player is within a
  // screen of view. Reaching for the player buffers at once. Data Saver skips the background
  // step, so only a tap loads anything.
  const buffer = (): void => {
    if (audio.preload === 'auto') return;
    audio.preload = 'auto';
    // Setting the source starts the load by itself.
    if (setSource()) return;
    if (audio.readyState === HTMLMediaElement.HAVE_NOTHING) audio.load();
  };
  onIntent(player, buffer);
  afterFirstScreen(() => {
    const preconnect = document.createElement('link');
    preconnect.rel = 'preconnect';
    preconnect.href = SONG_HOST;
    document.head.append(preconnect);
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        buffer();
      },
      { rootMargin: '100% 0px' },
    );
    observer.observe(player);
  }, browserEnvironment());
}
