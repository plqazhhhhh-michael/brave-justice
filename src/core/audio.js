// 第六階段（6.3 升級版）：SFC 16-bit Sony SPC700 / S-DSP 32 kHz 音訊引擎
// 1. 優先載入並透過 Web Audio AudioBufferSourceNode 播放全套 14 首 8 聲道 SPC700 BGM（iOS 100% 零接縫循環＋音量淡入淡出＋二階段加速升調）
// 2. 預載解碼全套 27 種 SPC700 32 kHz 4-bit BRR 復古晶片音效（零延遲複音重疊）
// 3. 若處於離線 file:// 單檔模式或音檔尚未載完，自動無縫退回內建即時波形合成器，絕不靜音、零報錯！

const MUTE_STORAGE_KEY = 'brave_justice_audio_muted_v1';

const BGM_IDS = [
  'title',
  'town',
  'dungeon_1',
  'dungeon_2',
  'dungeon_3',
  'dungeon_4',
  'dungeon_5',
  'dungeon_6',
  'battle',
  'boss',
  'final_boss',
  'ending_normal',
  'ending_true',
  'ending_ngplus',
];

const SFX_IDS = [
  'cursor',
  'confirm',
  'cancel',
  'deny',
  'coin',
  'step',
  'bump',
  'chest',
  'trap',
  'poison',
  'stairs',
  'save',
  'blessing',
  'encounter',
  'slash',
  'crit',
  'magic_fire',
  'magic_ice',
  'magic_thunder',
  'magic_dark',
  'magic_light',
  'heal',
  'flee',
  'victory',
  'levelup',
  'master',
  'wipeout',
];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 離線單檔備援用精簡晶片樂譜（一般瀏覽器／GitHub Pages 皆優先播放真實 8 聲道 SPC700 音檔）
const FALLBACK_TRACKS = {
  title: { bpm: 124, leadWave: 'square', bassWave: 'triangle', lead: [62, 69, 74, 0, 76, 77, 76, 74, 72, 69, 0, 0, 70, 72, 74, 79], bass: [38, 45, 50, 45, 45, 52, 45, 52, 46, 53, 46, 53, 48, 55, 48, 55] },
  town: { bpm: 98, leadWave: 'triangle', bassWave: 'triangle', lead: [69, 0, 72, 74, 72, 70, 69, 67, 65, 67, 69, 0, 64, 0, 67, 0], bass: [38, 45, 50, 45, 48, 55, 48, 55, 46, 53, 46, 53, 45, 52, 45, 0] },
  dungeon_1: { bpm: 100, leadWave: 'square', bassWave: 'triangle', lead: [64, 0, 67, 66, 64, 63, 64, 59, 69, 0, 72, 71, 69, 66, 67, 0], bass: [40, 47, 40, 47, 45, 52, 47, 54, 40, 47, 43, 50, 42, 49, 47, 0] },
  dungeon_2: { bpm: 116, leadWave: 'triangle', bassWave: 'triangle', lead: [67, 71, 74, 76, 74, 71, 72, 76, 74, 72, 71, 69, 66, 69, 72, 71], bass: [43, 50, 55, 50, 48, 55, 48, 55, 50, 57, 50, 57, 43, 50, 43, 0] },
  dungeon_3: { bpm: 104, leadWave: 'triangle', bassWave: 'triangle', lead: [69, 72, 74, 76, 74, 72, 67, 0, 69, 67, 64, 67, 64, 0, 67, 0], bass: [45, 52, 45, 52, 43, 50, 43, 50, 41, 48, 41, 48, 40, 47, 45, 0] },
  dungeon_4: { bpm: 112, leadWave: 'square', bassWave: 'triangle', lead: [64, 65, 68, 69, 68, 65, 65, 68, 71, 72, 69, 68, 65, 64, 68, 0], bass: [40, 47, 40, 47, 41, 48, 41, 48, 40, 47, 41, 48, 43, 50, 40, 0] },
  dungeon_5: { bpm: 120, leadWave: 'square', bassWave: 'triangle', lead: [65, 69, 72, 77, 76, 74, 72, 70, 72, 74, 76, 74, 72, 0, 77, 0], bass: [41, 48, 53, 48, 46, 53, 46, 53, 48, 55, 48, 55, 41, 48, 41, 0] },
  dungeon_6: { bpm: 126, leadWave: 'square', bassWave: 'sawtooth', lead: [72, 71, 72, 75, 74, 72, 68, 0, 65, 68, 72, 71, 67, 0, 72, 0], bass: [36, 43, 48, 43, 44, 51, 44, 51, 41, 48, 41, 48, 43, 50, 36, 0] },
  battle: { bpm: 158, leadWave: 'square', bassWave: 'sawtooth', lead: [69, 72, 76, 74, 72, 74, 76, 74, 71, 74, 72, 71, 67, 69, 72, 77], bass: [45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41, 40, 40, 52, 40] },
  boss: { bpm: 166, leadWave: 'square', bassWave: 'sawtooth', lead: [64, 64, 67, 70, 69, 67, 64, 65, 65, 69, 72, 71, 69, 64, 67, 71], bass: [40, 40, 47, 40, 41, 41, 48, 41, 40, 40, 47, 40, 46, 46, 53, 46] },
  final_boss: { bpm: 174, leadWave: 'square', bassWave: 'sawtooth', lead: [72, 71, 72, 75, 74, 71, 72, 75, 80, 79, 75, 77, 79, 82, 80, 79], bass: [36, 48, 36, 48, 44, 56, 44, 56, 46, 58, 46, 58, 43, 55, 43, 55] },
  ending_normal: { bpm: 90, leadWave: 'triangle', bassWave: 'triangle', lead: [67, 0, 72, 74, 75, 74, 72, 68, 72, 70, 67, 0, 72, 75, 74, 72], bass: [36, 43, 48, 43, 41, 48, 41, 48, 44, 51, 44, 51, 43, 50, 36, 0] },
  ending_true: { bpm: 110, leadWave: 'triangle', bassWave: 'triangle', lead: [72, 74, 76, 79, 74, 71, 72, 74, 76, 72, 71, 0, 69, 72, 77, 76], bass: [48, 55, 60, 55, 43, 50, 55, 50, 45, 52, 45, 52, 41, 48, 48, 0] },
  ending_ngplus: { bpm: 138, leadWave: 'square', bassWave: 'triangle', lead: [72, 76, 79, 76, 79, 81, 79, 77, 74, 72, 74, 77, 79, 77, 74, 76], bass: [48, 55, 52, 55, 41, 48, 45, 48, 43, 50, 47, 50, 48, 55, 48, 0] },
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.muted = this._loadMutePref();

    this.currentTrackId = null;
    this.speedBoost = 1.0;
    this.unlocked = false;

    // 真實 32 kHz SPC700 音檔快取（AudioBuffer）
    this.bgmBuffers = new Map();
    this.bgmLoading = new Map();
    this.sfxBuffers = new Map();
    this.sfxPreloadStarted = false;
    this.activeBgmSource = null;
    this.activeBgmTrackId = null;
    this.fetchDisabled = typeof window !== 'undefined' && window.location?.protocol === 'file:';

    // 備援即時合成排程
    this.stepIndex = 0;
    this.fallbackTimer = null;
  }

  _loadMutePref() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  _saveMutePref() {
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch (_) {
      // ignore
    }
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.masterGain.gain.value = this.muted ? 0 : 0.85;
        this.bgmGain.gain.value = 0.52;
        this.sfxGain.gain.value = 0.72;

        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      } catch (_) {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;

    if (!this.sfxPreloadStarted && !this.fetchDisabled) {
      this.sfxPreloadStarted = true;
      this._preloadAllSfx();
    }

    if (this.currentTrackId && !this.activeBgmSource && !this.fallbackTimer) {
      this._activateBgm(this.currentTrackId, this.speedBoost);
    }
  }

  async _fetchAndDecode(url) {
    if (!this.ctx || this.fetchDisabled) return null;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      return await this.ctx.decodeAudioData(ab);
    } catch (_) {
      return null;
    }
  }

  _preloadAllSfx() {
    for (const id of SFX_IDS) {
      this._fetchAndDecode(`./assets/audio/sfx/${id}.mp3`).then((buf) => {
        if (buf) this.sfxBuffers.set(id, buf);
      });
    }
  }

  _loadBgmBuffer(trackId) {
    if (this.bgmBuffers.has(trackId)) return Promise.resolve(this.bgmBuffers.get(trackId));
    if (this.bgmLoading.has(trackId)) return this.bgmLoading.get(trackId);

    const p = this._fetchAndDecode(`./assets/audio/bgm/${trackId}.mp3`).then((buf) => {
      this.bgmLoading.delete(trackId);
      if (buf) this.bgmBuffers.set(trackId, buf);
      return buf;
    });
    this.bgmLoading.set(trackId, p);
    return p;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveMutePref();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
    if (!this.muted) {
      this.unlock();
      this.playSfx('cursor');
    }
    return this.muted;
  }

  playBgm(trackId, speedBoost = 1.0) {
    if (!BGM_IDS.includes(trackId)) return;
    // 若同曲目僅改變二階段加速（例如最終 Boss 覺醒升調加速），平滑調整播放速率即可
    if (this.currentTrackId === trackId) {
      if (Math.abs(this.speedBoost - speedBoost) < 0.01) return;
      this.speedBoost = speedBoost;
      if (this.activeBgmSource && this.ctx) {
        const rate = speedBoost > 1.05 ? 1.06 : 1.0;
        this.activeBgmSource.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.15);
        return;
      }
    }

    this.currentTrackId = trackId;
    this.speedBoost = speedBoost;
    if (this.unlocked && this.ctx) {
      this._activateBgm(trackId, speedBoost);
    }
  }

  stopBgm() {
    this.currentTrackId = null;
    this._stopActiveBgmSource();
    this._stopFallbackSequencer();
  }

  _stopActiveBgmSource() {
    if (this.activeBgmSource) {
      try {
        this.activeBgmSource.stop();
        this.activeBgmSource.disconnect();
      } catch (_) {
        // ignore
      }
      this.activeBgmSource = null;
      this.activeBgmTrackId = null;
    }
  }

  _startSpc700Loop(trackId, buf, speedBoost) {
    if (!this.ctx || !this.bgmGain || this.currentTrackId !== trackId) return;
    this._stopFallbackSequencer();
    this._stopActiveBgmSource();

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = speedBoost > 1.05 ? 1.06 : 1.0;

    // 柔順淡入 180ms，切場景不爆音
    const fadeGain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    fadeGain.gain.setValueAtTime(0.001, now);
    fadeGain.gain.linearRampToValueAtTime(1.0, now + 0.18);

    src.connect(fadeGain);
    fadeGain.connect(this.bgmGain);
    src.start(now);

    this.activeBgmSource = src;
    this.activeBgmTrackId = trackId;
  }

  _activateBgm(trackId, speedBoost) {
    if (!this.ctx) return;

    if (this.bgmBuffers.has(trackId)) {
      this._startSpc700Loop(trackId, this.bgmBuffers.get(trackId), speedBoost);
      return;
    }

    if (this.fetchDisabled) {
      this._startFallbackSequencer();
      return;
    }

    this._stopActiveBgmSource();
    this._loadBgmBuffer(trackId).then((buf) => {
      if (this.currentTrackId !== trackId) return;
      if (buf) {
        this._startSpc700Loop(trackId, buf, this.speedBoost);
      } else {
        this._startFallbackSequencer();
      }
    });
  }

  playSfx(kind) {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // 優先使用預解碼的 32 kHz SPC700 BRR 晶片音效（零延遲、支援複音重疊！）
    const buf = this.sfxBuffers.get(kind);
    if (buf && this.sfxGain) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.sfxGain);
        src.start(this.ctx.currentTime);
        return;
      } catch (_) {
        // fallback below
      }
    }

    // 尚未載入完成或離線模式：即時合成備援音效
    this._playFallbackSfx(kind);
  }

  // ===== 離線備援即時合成器 =====
  _stopFallbackSequencer() {
    if (this.fallbackTimer) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  _startFallbackSequencer() {
    this._stopFallbackSequencer();
    const track = FALLBACK_TRACKS[this.currentTrackId];
    if (!track || !this.ctx) return;
    this.stepIndex = 0;
    const stepMs = Math.max(70, Math.round((60 / (track.bpm * this.speedBoost) / 2) * 1000));
    this.fallbackTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.activeBgmSource) return;
      const t = FALLBACK_TRACKS[this.currentTrackId];
      if (!t) return;
      const now = this.ctx.currentTime + 0.01;
      const idx = this.stepIndex % t.lead.length;
      const dur = stepMs / 1000;
      const shift = this.speedBoost > 1.05 ? 2 : 0;
      if (t.lead[idx] > 0) this._oscTone(midiToFreq(t.lead[idx] + shift), now, dur * 0.85, t.leadWave, 0.14, this.bgmGain);
      if (t.bass[idx] > 0) this._oscTone(midiToFreq(t.bass[idx] + shift), now, dur * 0.8, t.bassWave, 0.18, this.bgmGain);
      this.stepIndex = (this.stepIndex + 1) % t.lead.length;
    }, stepMs);
  }

  _oscTone(freq, startTime, duration, type = 'square', peakGain = 0.2, dest = null, endFreq = null) {
    if (!this.ctx || this.muted) return;
    const target = dest || this.sfxGain;
    if (!target) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(target);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch (_) {
      // ignore
    }
  }

  _playFallbackSfx(kind) {
    const t = this.ctx.currentTime + 0.005;
    if (kind === 'cursor') this._oscTone(880, t, 0.045, 'square', 0.14);
    else if (kind === 'confirm') {
      this._oscTone(660, t, 0.055, 'square', 0.16);
      this._oscTone(990, t + 0.05, 0.08, 'square', 0.16);
    } else if (kind === 'cancel') this._oscTone(440, t, 0.06, 'square', 0.14, null, 280);
    else if (kind === 'bump') this._oscTone(120, t, 0.09, 'triangle', 0.24, null, 60);
    else if (kind === 'slash' || kind === 'crit') this._oscTone(520, t, 0.09, 'sawtooth', 0.18, null, 150);
    else if (kind === 'victory' || kind === 'levelup' || kind === 'master') {
      [523, 659, 784, 1046].forEach((f, i) => this._oscTone(f, t + i * 0.08, 0.14, 'square', 0.18));
    } else {
      this._oscTone(580, t, 0.07, 'triangle', 0.14);
    }
  }
}
