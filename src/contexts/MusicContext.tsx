"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import { studioAudio } from "@/lib/ambientAudio";
import { Pause, Play, Music2 } from "lucide-react";
import { usePathname } from "next/navigation";

const TRACK_TITLE = "Fake Plastic Trees";
const TRACK_ARTIST = "Radiohead";
const YOUTUBE_VIDEO_ID = "n5h0qHwNrHk";
const LOCAL_AUDIO_PATH = process.env.NEXT_PUBLIC_LOCAL_TRACK_URL || "";
const FALLBACK_DURATION = 290; // 4:50

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setVolume: (vol: number) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      host?: string;
      videoId: string;
      height?: string | number;
      width?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

type PlaybackSource = "local" | "youtube" | "acoustic";

interface MusicContextValue {
  title: string;
  artist: string;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  source: PlaybackSource;
  togglePlay: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
}

const MusicContext = createContext<MusicContextValue>({
  title: TRACK_TITLE,
  artist: TRACK_ARTIST,
  isPlaying: false,
  isLoading: false,
  currentTime: 0,
  duration: FALLBACK_DURATION,
  source: "youtube",
  togglePlay: () => {},
  pause: () => {},
  seekTo: () => {},
});

export function useMusic() {
  return useContext(MusicContext);
}

export function formatTrackTime(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(FALLBACK_DURATION);
  const [source, setSource] = useState<PlaybackSource>("youtube");
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytFailedRef = useRef(false);
  const localAvailableRef = useRef<boolean | null>(null);
  const pendingPlayRef = useRef(false);
  const sourceRef = useRef<PlaybackSource>("youtube");

  const startAcoustic = useCallback(() => {
    sourceRef.current = "acoustic";
    setSource("acoustic");
    setIsLoading(false);
    setIsPlaying(true);
    studioAudio.startAcousticFallback();
  }, []);

  // Load YouTube IFrame API lazily on demand when user presses Play (and no local MP3 exists)
  const initYouTubeAndPlay = useCallback(() => {
    if (ytFailedRef.current) {
      startAcoustic();
      return;
    }

    const mountPlayer = () => {
      if (!ytContainerRef.current || !window.YT?.Player) {
        startAcoustic();
        return;
      }
      if (ytPlayerRef.current) {
        if (ytReadyRef.current) {
          ytPlayerRef.current.playVideo();
        } else {
          pendingPlayRef.current = true;
        }
        return;
      }

      pendingPlayRef.current = true;
      setIsLoading(true);

      // Timeout safeguard: if YouTube doesn't respond within 4.5s, fall back cleanly
      const guardTimer = window.setTimeout(() => {
        if (pendingPlayRef.current && !ytReadyRef.current) {
          ytFailedRef.current = true;
          pendingPlayRef.current = false;
          startAcoustic();
        }
      }, 4500);

      const playerVars: Record<string, string | number> = {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        loop: 1,
        enablejsapi: 1,
        playlist: YOUTUBE_VIDEO_ID,
      };
      // Only pass origin on HTTPS production domains to avoid localhost postMessage mismatch
      if (window.location.protocol === "https:") {
        playerVars.origin = window.location.origin;
      }

      ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
        host: "https://www.youtube-nocookie.com",
        videoId: YOUTUBE_VIDEO_ID,
        height: "1",
        width: "1",
        playerVars,
        events: {
          onReady: () => {
            window.clearTimeout(guardTimer);
            ytReadyRef.current = true;
            ytPlayerRef.current?.setVolume(72);
            const d = ytPlayerRef.current?.getDuration() || FALLBACK_DURATION;
            if (d > 0) setDuration(d);
            if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              ytPlayerRef.current?.playVideo();
            }
          },
          onStateChange: (ev) => {
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED, 3 = BUFFERING
            if (ev.data === 1) {
              sourceRef.current = "youtube";
              setSource("youtube");
              setIsLoading(false);
              setIsPlaying(true);
              const d = ytPlayerRef.current?.getDuration();
              if (d && d > 0) setDuration(d);
            } else if (ev.data === 2 || ev.data === 0) {
              setIsLoading(false);
              setIsPlaying(false);
            } else if (ev.data === 3) {
              setIsLoading(true);
            }
          },
          onError: () => {
            window.clearTimeout(guardTimer);
            ytFailedRef.current = true;
            pendingPlayRef.current = false;
            startAcoustic();
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
      return;
    }

    setIsLoading(true);
    pendingPlayRef.current = true;
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      mountPlayer();
    };

    if (!document.getElementById("yt-iframe-api-script")) {
      const script = document.createElement("script");
      script.id = "yt-iframe-api-script";
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        ytFailedRef.current = true;
        pendingPlayRef.current = false;
        startAcoustic();
      };
      document.head.appendChild(script);
    }
  }, [startAcoustic]);

  const pause = useCallback(() => {
    pendingPlayRef.current = false;
    setIsLoading(false);
    setIsPlaying(false);
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {}
    }
    studioAudio.stopAcousticFallback();
  }, []);

  const play = useCallback(async () => {
    // Tier 1: Optional configured local MP3 URL (avoids 404 probe when no local MP3 is set)
    if (LOCAL_AUDIO_PATH && localAvailableRef.current !== false) {
      if (!audioRef.current) {
        const el = new Audio(LOCAL_AUDIO_PATH);
        el.loop = true;
        el.volume = 0.72;
        el.addEventListener("loadedmetadata", () => {
          if (el.duration > 0) setDuration(el.duration);
        });
        el.addEventListener("timeupdate", () => {
          setCurrentTime(el.currentTime);
        });
        el.addEventListener("ended", () => setIsPlaying(false));
        audioRef.current = el;
      }
      sourceRef.current = "local";
      setSource("local");
      try {
        await audioRef.current.play();
        localAvailableRef.current = true;
        setIsPlaying(true);
        setIsLoading(false);
        return;
      } catch {
        localAvailableRef.current = false;
      }
    }

    // Tier 2: Official YouTube Privacy-Enhanced Player (with automatic Tier 3 Acoustic fallback)
    initYouTubeAndPlay();
  }, [initYouTubeAndPlay]);

  const togglePlay = useCallback(() => {
    studioAudio.playKeyClick(isPlaying ? 320 : 540);
    if (isPlaying || isLoading) {
      pause();
    } else {
      void play();
    }
  }, [isPlaying, isLoading, pause, play]);

  const seekTo = useCallback((seconds: number) => {
    const clamped = Math.max(0, Math.min(seconds, duration));
    setCurrentTime(clamped);
    if (sourceRef.current === "local" && audioRef.current) {
      audioRef.current.currentTime = clamped;
    } else if (
      sourceRef.current === "youtube" &&
      ytPlayerRef.current &&
      ytReadyRef.current
    ) {
      try {
        ytPlayerRef.current.seekTo(clamped, true);
      } catch {}
    }
  }, [duration]);

  // Poll progress cleanly while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      if (sourceRef.current === "youtube" && ytPlayerRef.current && ytReadyRef.current) {
        try {
          const ct = ytPlayerRef.current.getCurrentTime();
          const dur = ytPlayerRef.current.getDuration();
          if (Number.isFinite(ct)) setCurrentTime(ct);
          if (Number.isFinite(dur) && dur > 0) setDuration(dur);
        } catch {}
      } else if (sourceRef.current === "acoustic") {
        setCurrentTime((prev) => (prev + 0.5) % FALLBACK_DURATION);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  // Track whether user scrolled past Hero to show subtle floating pause pill
  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > window.innerHeight * 0.72);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      studioAudio.stopAcousticFallback();
      audioRef.current?.pause();
      try {
        ytPlayerRef.current?.destroy();
      } catch {}
    };
  }, []);

  const value = useMemo(
    () => ({
      title: TRACK_TITLE,
      artist: TRACK_ARTIST,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      source,
      togglePlay,
      pause,
      seekTo,
    }),
    [isPlaying, isLoading, currentTime, duration, source, togglePlay, pause, seekTo]
  );

  const showFloatingMini =
    isPlaying &&
    scrolledPastHero &&
    !pathname?.startsWith("/admin") &&
    pathname !== "/portfolio";

  return (
    <MusicContext.Provider value={value}>
      {children}

      {/* Hidden Offscreen Official YouTube IFrame Mount */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          width: 1,
          height: 1,
          bottom: 0,
          left: -9999,
          opacity: 0.001,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        <div ref={ytContainerRef} />
      </div>

      {/* Subtle Floating Mini-Control when playing & scrolled below Hero */}
      {showFloatingMini && (
        <div
          style={{
            position: "fixed",
            bottom: 16,
            left: 16,
            maxWidth: "calc(100vw - 32px)",
            zIndex: 88,
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 14px 8px 10px",
            borderRadius: 9999,
            background: "var(--glass-strong)",
            border: "1px solid var(--glass-border)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause Fake Plastic Trees" : "Play Fake Plastic Trees"}
            style={{
              width: 30,
              height: 30,
              borderRadius: "50%",
              border: "none",
              background: "var(--accent)",
              color: "#06131c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} style={{ marginLeft: 1 }} />}
          </button>

          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "var(--text-primary)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Music2 size={11} style={{ color: "var(--accent)" }} />
              {TRACK_TITLE}
            </span>
            <span
              className="font-mono-tech"
              style={{ fontSize: 10, color: "var(--text-muted)" }}
            >
              {TRACK_ARTIST} · {formatTrackTime(currentTime)}
            </span>
          </div>
        </div>
      )}
    </MusicContext.Provider>
  );
}
