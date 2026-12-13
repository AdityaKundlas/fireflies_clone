"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { clampTimestampMs } from "@/features/playback/playbackUtils";

export interface PlaybackController {
  currentTimeMs: number;
  durationMs: number;
  isPlaying: boolean;
  playbackRate: number;
  mode: "audio" | "simulated";
  audioError: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seekTo: (timestampMs: number) => void;
  skipBy: (deltaMs: number) => void;
  setPlaybackRate: (rate: number) => void;
}

const PlaybackContext = createContext<PlaybackController | null>(null);

interface PlaybackProviderProps {
  meetingId: number;
  durationMs: number;
  mediaUrl: string | null;
  initialTimeMs?: number | null;
  children: ReactNode;
}

export function PlaybackProvider({
  meetingId,
  durationMs,
  mediaUrl,
  initialTimeMs = null,
  children,
}: PlaybackProviderProps) {
  const safeDurationMs = Math.max(0, durationMs);
  const initialClamped =
    initialTimeMs !== null ? clampTimestampMs(initialTimeMs, safeDurationMs) : 0;

  const [currentTimeMs, setCurrentTimeMs] = useState<number>(initialClamped);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [audioError, setAudioError] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const simLastTickRef = useRef<number | null>(null);
  const currentTimeRef = useRef<number>(initialClamped);

  const hasAudio = Boolean(mediaUrl) && !audioError;
  const mode: "audio" | "simulated" = hasAudio ? "audio" : "simulated";

  useEffect(() => {
    currentTimeRef.current = currentTimeMs;
  }, [currentTimeMs]);

  // Reset state cleanly when switching meetings or initial deep link changes
  useEffect(() => {
    const startAt =
      initialTimeMs !== null ? clampTimestampMs(initialTimeMs, safeDurationMs) : 0;
    setCurrentTimeMs(startAt);
    currentTimeRef.current = startAt;
    setIsPlaying(false);
    setAudioError(false);
    simLastTickRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = startAt / 1000;
    }
  }, [meetingId, initialTimeMs, safeDurationMs]);

  // Sync HTMLAudioElement authoritative clock when mediaUrl exists
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !mediaUrl || audioError) return;

    audio.playbackRate = playbackRate;

    const handleTimeUpdate = () => {
      const ms = clampTimestampMs(Math.round(audio.currentTime * 1000), safeDurationMs);
      setCurrentTimeMs(ms);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTimeMs(safeDurationMs);
    };
    const handleLoadedMetadata = () => {
      const targetSec = currentTimeRef.current / 1000;
      if (Math.abs(audio.currentTime - targetSec) > 0.15) {
        audio.currentTime = targetSec;
      }
    };
    const handleError = () => {
      setAudioError(true);
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("error", handleError);
    };
  }, [mediaUrl, audioError, playbackRate, safeDurationMs]);

  // Simulated clock only runs when audio is unavailable AND isPlaying is true
  useEffect(() => {
    if (hasAudio || !isPlaying) {
      simLastTickRef.current = null;
      return;
    }
    if (safeDurationMs <= 0) {
      setIsPlaying(false);
      return;
    }

    simLastTickRef.current = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const prev = simLastTickRef.current ?? now;
      simLastTickRef.current = now;
      const deltaMs = (now - prev) * playbackRate;

      setCurrentTimeMs((prevMs) => {
        const nextMs = prevMs + deltaMs;
        if (nextMs >= safeDurationMs) {
          setIsPlaying(false);
          return safeDurationMs;
        }
        return Math.round(nextMs);
      });
    }, 100);

    return () => {
      window.clearInterval(intervalId);
      simLastTickRef.current = null;
    };
  }, [hasAudio, isPlaying, playbackRate, safeDurationMs]);

  const play = useCallback(() => {
    if (safeDurationMs <= 0) return;
    if (currentTimeRef.current >= safeDurationMs) {
      setCurrentTimeMs(0);
      currentTimeRef.current = 0;
      if (audioRef.current && hasAudio) {
        audioRef.current.currentTime = 0;
      }
    }
    if (audioRef.current && hasAudio) {
      audioRef.current.playbackRate = playbackRate;
      void audioRef.current.play().catch(() => {
        // Fallback to simulated clock if browser blocks audio playback
        setAudioError(true);
        setIsPlaying(true);
      });
    }
    setIsPlaying(true);
  }, [hasAudio, playbackRate, safeDurationMs]);

  const pause = useCallback(() => {
    if (audioRef.current && hasAudio) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  }, [hasAudio]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, pause, play]);

  const seekTo = useCallback(
    (timestampMs: number) => {
      const clamped = clampTimestampMs(timestampMs, safeDurationMs);
      setCurrentTimeMs(clamped);
      currentTimeRef.current = clamped;
      if (audioRef.current && hasAudio) {
        audioRef.current.currentTime = clamped / 1000;
      }
      if (clamped >= safeDurationMs && isPlaying) {
        if (audioRef.current && hasAudio) audioRef.current.pause();
        setIsPlaying(false);
      }
    },
    [hasAudio, isPlaying, safeDurationMs]
  );

  const skipBy = useCallback(
    (deltaMs: number) => {
      seekTo(currentTimeRef.current + deltaMs);
    },
    [seekTo]
  );

  const setPlaybackRate = useCallback(
    (rate: number) => {
      setPlaybackRateState(rate);
      if (audioRef.current && hasAudio) {
        audioRef.current.playbackRate = rate;
      }
    },
    [hasAudio]
  );

  const value = useMemo<PlaybackController>(
    () => ({
      currentTimeMs,
      durationMs: safeDurationMs,
      isPlaying,
      playbackRate,
      mode,
      audioError,
      play,
      pause,
      togglePlay,
      seekTo,
      skipBy,
      setPlaybackRate,
    }),
    [
      currentTimeMs,
      safeDurationMs,
      isPlaying,
      playbackRate,
      mode,
      audioError,
      play,
      pause,
      togglePlay,
      seekTo,
      skipBy,
      setPlaybackRate,
    ]
  );

  return (
    <PlaybackContext.Provider value={value}>
      {mediaUrl && !audioError && (
        <audio ref={audioRef} src={mediaUrl} preload="metadata" className="hidden" />
      )}
      {children}
    </PlaybackContext.Provider>
  );
}

export function usePlayback(): PlaybackController {
  const ctx = useContext(PlaybackContext);
  if (!ctx) {
    throw new Error("usePlayback must be used inside PlaybackProvider");
  }
  return ctx;
}
