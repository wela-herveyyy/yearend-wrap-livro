export interface LofiPlayer {
  start: () => Promise<boolean>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

const DEFAULT_VOLUME = 0.45;

export function createLofiPlayer(src = "/audio/bg-music.mp3"): LofiPlayer {
  let audio: HTMLAudioElement | null = null;

  const ensureAudio = (): HTMLAudioElement | null => {
    if (typeof window === "undefined") return null;
    if (!audio) {
      audio = new Audio(src);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = DEFAULT_VOLUME;
    }
    return audio;
  };

  return {
    start: async () => {
      const el = ensureAudio();
      if (!el) return false;
      el.loop = true;
      el.volume = DEFAULT_VOLUME;
      try {
        await el.play();
        return true;
      } catch {
        return false;
      }
    },
    pause: () => {
      audio?.pause();
    },
    resume: () => {
      if (audio && audio.paused) {
        audio.play().catch(() => {});
      }
    },
    stop: () => {
      if (!audio) return;
      audio.pause();
      audio.currentTime = 0;
      audio.src = "";
      audio = null;
    },
  };
}
