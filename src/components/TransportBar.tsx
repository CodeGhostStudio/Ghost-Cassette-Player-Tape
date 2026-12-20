/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Volume2,
  Music,
  ImagePlus,
} from 'lucide-react';
import { DEFAULT_TRACKS } from '../utils/audioEngine';

interface TransportBarProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  currentTrackId: string;
  customTrackName: string | null;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onSelectTrack: (trackId: string) => void;
  onUploadAudio: (file: File) => void;
  onUploadArtwork: (file: File) => void;
  getFrequencyData: (array: Uint8Array) => void;
}

export const TransportBar: React.FC<TransportBarProps> = ({
  isPlaying,
  currentTime,
  duration,
  volume,
  currentTrackId,
  customTrackName,
  onPlay,
  onPause,
  onStop,
  onSeek,
  onVolumeChange,
  onSelectTrack,
  onUploadAudio,
  onUploadArtwork,
  getFrequencyData,
}) => {
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const artworkFileInputRef = useRef<HTMLInputElement>(null);
  const vuCanvasRef = useRef<HTMLCanvasElement>(null);

  const formatTime = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs || 0));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  useEffect(() => {
    const canvas = vuCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const freqData = new Uint8Array(64);
    let smoothed = 0;

    const drawVU = () => {
      animId = requestAnimationFrame(drawVU);
      getFrequencyData(freqData);

      let sum = 0;
      for (let i = 0; i < freqData.length; i++) {
        sum += freqData[i];
      }
      const raw = Math.min(1, sum / freqData.length / 115);
      smoothed += (raw - smoothed) * (raw > smoothed ? 0.35 : 0.14);
      if (!isPlaying && smoothed < 0.01) smoothed = 0;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = 5;
      const gap = 2;
      const totalBars = 12;

      for (let i = 0; i < totalBars; i++) {
        const threshold = (i + 1) / totalBars;
        const active = smoothed >= threshold * 0.85;
        const color = active
          ? i >= 10
            ? '#ef4444'
            : i >= 8
              ? '#f59e0b'
              : '#10b981'
          : '#27272f';

        ctx.fillStyle = color;
        ctx.fillRect(i * (barWidth + gap), 1, barWidth, 5);
        ctx.fillRect(i * (barWidth + gap), 9, barWidth, 5);
      }
    };

    drawVU();
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, getFrequencyData]);

  const currentTrack = DEFAULT_TRACKS.find((t) => t.id === currentTrackId);
  const trackTitle = customTrackName || currentTrack?.title || 'Untitled Track';
  const trackArtist = customTrackName ? 'Uploaded audio' : currentTrack?.artist || '';

  const handlePrev = () => {
    const idx = DEFAULT_TRACKS.findIndex((t) => t.id === currentTrackId);
    const prev = idx <= 0 ? DEFAULT_TRACKS.length - 1 : idx - 1;
    onSelectTrack(DEFAULT_TRACKS[prev].id);
  };

  const handleNext = () => {
    const idx = DEFAULT_TRACKS.findIndex((t) => t.id === currentTrackId);
    const next = (idx + 1) % DEFAULT_TRACKS.length;
    onSelectTrack(DEFAULT_TRACKS[next].id);
  };

  return (
    <footer className="shrink-0 w-full border-t border-border bg-card px-3 py-3 sm:px-6 sm:py-3.5">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-foreground">
              {trackTitle}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {trackArtist}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <canvas
              ref={vuCanvasRef}
              width={82}
              height={15}
              aria-hidden="true"
              className="hidden sm:block"
            />
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        <div className="flex items-center">
          <label htmlFor="track-scrubber" className="sr-only">
            Playback position
          </label>
          <input
            id="track-scrubber"
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={Math.min(currentTime, duration || 100)}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            className="deck-slider deck-slider-accent w-full"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="hidden md:flex items-center">
            <label htmlFor="track-select" className="sr-only">
              Select track
            </label>
            <select
              id="track-select"
              value={currentTrackId}
              onChange={(e) => onSelectTrack(e.target.value)}
              className="h-10 rounded-md border border-border bg-muted px-2.5 text-xs text-foreground transition-colors hover:border-muted-foreground"
            >
              {DEFAULT_TRACKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous track"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-muted text-foreground transition-colors hover:bg-border active:scale-95"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            {isPlaying ? (
              <button
                type="button"
                onClick={onPause}
                aria-label="Pause"
                className="inline-flex h-11 w-14 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-amber-400 active:scale-95"
              >
                <Pause className="h-5 w-5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlay}
                aria-label="Play"
                className="inline-flex h-11 w-14 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-amber-400 active:scale-95"
              >
                <Play className="h-5 w-5 translate-x-0.5 fill-current" />
              </button>
            )}

            <button
              type="button"
              onClick={onStop}
              aria-label="Stop"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-muted text-foreground transition-colors hover:bg-border active:scale-95"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next track"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-muted text-foreground transition-colors hover:bg-border active:scale-95"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden lg:flex items-center gap-2 pr-1">
              <Volume2 className="h-4 w-4 text-muted-foreground" />
              <label htmlFor="volume-slider" className="sr-only">
                Volume
              </label>
              <input
                id="volume-slider"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="deck-slider w-20"
              />
            </div>

            <button
              type="button"
              onClick={() => audioFileInputRef.current?.click()}
              aria-label="Upload audio file"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground transition-colors hover:bg-border"
            >
              <Music className="h-4 w-4 text-primary" />
              <span className="hidden sm:inline">Audio</span>
            </button>
            <input
              ref={audioFileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadAudio(file);
                  e.target.value = '';
                }
              }}
            />

            <button
              type="button"
              onClick={() => artworkFileInputRef.current?.click()}
              aria-label="Upload cassette image"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground transition-colors hover:bg-border"
            >
              <ImagePlus className="h-4 w-4 text-muted-foreground" />
              <span className="hidden sm:inline">Image</span>
            </button>
            <input
              ref={artworkFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadArtwork(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      </div>
    </footer>
  );
};
