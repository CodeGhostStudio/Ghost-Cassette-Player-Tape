/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number; // in seconds
  isProcedural?: boolean;
}

export const DEFAULT_TRACKS: Track[] = [
  { id: '1', title: 'Midnight City Lights (Lo-Fi Jam)', artist: 'Cassette Master', duration: 180, isProcedural: true },
  { id: '2', title: 'Rainy Window Analog Daze', artist: 'Tape Deck Sessions', duration: 210, isProcedural: true },
  { id: '3', title: 'Retro Synthwave Horizon', artist: 'Neon Spool', duration: 195, isProcedural: true },
];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private audioSourceNode: MediaElementAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private proceduralInterval: number | null = null;
  private isPlayingState = false;
  private currentTime = 0;
  private duration = 180;
  private currentTrackId = '1';
  private customAudioUrl: string | null = null;

  constructor(
    private onStateChange?: (playing: boolean, time: number) => void,
    private onTrackEnd?: () => void
  ) {}

  public init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.8;

      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    } catch (e) {
      console.warn('Web Audio initialization error:', e);
    }
  }

  public setVolume(vol: number) {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime);
    }
    if (this.audioElement) {
      this.audioElement.volume = Math.max(0, Math.min(1, vol));
    }
  }

  public async play(trackId?: string, file?: File) {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (file) {
      if (this.customAudioUrl) {
        URL.revokeObjectURL(this.customAudioUrl);
      }
      this.customAudioUrl = URL.createObjectURL(file);
      this.setupAudioElement(this.customAudioUrl, file.name, 'Custom Upload');
      return;
    }

    if (trackId && trackId !== this.currentTrackId) {
      this.currentTrackId = trackId;
      this.stopProcedural();
      if (this.customAudioUrl) {
        URL.revokeObjectURL(this.customAudioUrl);
        this.customAudioUrl = null;
      }
      if (this.audioElement) {
        this.audioElement.pause();
        this.audioElement.src = '';
      }
      const track = DEFAULT_TRACKS.find(t => t.id === trackId);
      if (track) {
        this.duration = track.duration;
        this.currentTime = 0;
      }
    }

    const track = DEFAULT_TRACKS.find(t => t.id === this.currentTrackId);
    if (track?.isProcedural && !this.customAudioUrl) {
      this.startProceduralBeat();
    } else if (this.audioElement && this.customAudioUrl) {
      await this.audioElement.play().catch(err => console.log('Audio play prevented:', err));
    }

    this.isPlayingState = true;
    if (this.onStateChange) this.onStateChange(true, this.currentTime);
  }

  public pause() {
    this.isPlayingState = false;
    this.stopProcedural();
    if (this.audioElement) {
      this.audioElement.pause();
    }
    if (this.onStateChange) this.onStateChange(false, this.currentTime);
  }

  public stop() {
    this.isPlayingState = false;
    this.currentTime = 0;
    this.stopProcedural();
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = 0;
    }
    if (this.onStateChange) this.onStateChange(false, 0);
  }

  public seek(time: number) {
    this.currentTime = Math.max(0, Math.min(this.duration, time));
    if (this.audioElement) {
      this.audioElement.currentTime = this.currentTime;
    }
  }

  public getFrequencyData(array: Uint8Array<any>) {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(array);
    } else {
      array.fill(0);
    }
  }

  private setupAudioElement(url: string, title: string, artist: string) {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
    }

    this.audioElement = new Audio(url);
    this.audioElement.loop = true;
    this.audioElement.crossOrigin = 'anonymous';

    if (this.ctx && !this.audioSourceNode) {
      try {
        this.audioSourceNode = this.ctx.createMediaElementSource(this.audioElement);
        if (this.gainNode) {
          this.audioSourceNode.connect(this.gainNode);
        }
      } catch (e) {
        console.warn('Media element source connection note:', e);
      }
    }

    this.audioElement.onloadedmetadata = () => {
      if (this.audioElement) {
        this.duration = this.audioElement.duration || 180;
      }
    };

    this.audioElement.ontimeupdate = () => {
      if (this.audioElement && this.isPlayingState) {
        this.currentTime = this.audioElement.currentTime;
        if (this.onStateChange) this.onStateChange(true, this.currentTime);
      }
    };

    this.audioElement.onended = () => {
      if (this.onTrackEnd) this.onTrackEnd();
    };

    this.audioElement.play().catch(err => console.log('Custom audio play error:', err));
    this.isPlayingState = true;
    this.stopProcedural();
  }

  private startProceduralBeat() {
    this.stopProcedural();
    let step = 0;
    const bpm = 82;
    const intervalMs = (60 / bpm / 2) * 1000; // 16th notes approx

    const playStep = () => {
      if (!this.isPlayingState || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Kick on 0, 8
      if (step % 8 === 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + 0.12);
        gain.gain.setValueAtTime(0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        if (this.gainNode) gain.connect(this.gainNode);
        osc.start(now);
        osc.stop(now + 0.25);
      }

      // Snare / Rim on 4, 12
      if (step % 16 === 4 || step % 16 === 12) {
        const bufferSize = this.ctx.sampleRate * 0.15;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 1000;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        noise.connect(filter);
        filter.connect(gain);
        if (this.gainNode) gain.connect(this.gainNode);
        noise.start(now);
      }

      // Hi-hat on every even 16th or offbeat
      if (step % 2 !== 0) {
        const bufferSize = this.ctx.sampleRate * 0.05;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 6000;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        noise.connect(filter);
        filter.connect(gain);
        if (this.gainNode) gain.connect(this.gainNode);
        noise.start(now);
      }

      // Chilled chord stabs on specific steps
      if (step % 32 === 0 || step % 32 === 14 || step % 32 === 24) {
        const chordFreqs = step % 32 === 0 ? [220, 261.63, 329.63] : [196, 246.94, 293.66];
        chordFreqs.forEach(freq => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.12, now + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
          osc.connect(gain);
          if (this.gainNode) gain.connect(this.gainNode);
          osc.start(now);
          osc.stop(now + 1.2);
        });
      }

      step = (step + 1) % 64;
      this.currentTime = (this.currentTime + 0.25) % this.duration;
      if (this.onStateChange) this.onStateChange(true, this.currentTime);
    };

    this.proceduralInterval = window.setInterval(playStep, intervalMs);
  }

  private stopProcedural() {
    if (this.proceduralInterval !== null) {
      clearInterval(this.proceduralInterval);
      this.proceduralInterval = null;
    }
  }

  public isPlaying() {
    return this.isPlayingState;
  }

  public getCurrentTime() {
    return this.currentTime;
  }

  public getDuration() {
    return this.duration;
  }
}
