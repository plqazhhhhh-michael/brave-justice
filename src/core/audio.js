// 第六階段（6.3）：SFC 16-bit Web Audio 復古音樂（BGM）與全套音效（SFX）合成引擎
// 零外部音檔、支援 iOS 首次觸控自動解鎖、靜音開關持久化、各場景無縫循環曲目與戰鬥二階段升調加速

const MUTE_STORAGE_KEY = 'brave_justice_audio_muted_v1';

// MIDI 音高轉頻率（A4 = 69 = 440Hz）
function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 各場景 16-bit 循環樂譜（lead：主旋律 MIDI, bass：低音 MIDI, bpm：拍速, wave：主音色）
// 0 代表休止符，每步為八分音符
const BGM_TRACKS = {
  // 標題畫面：莊嚴帶反叛氣息的 DQ/FF 序曲進行曲（C 大調／A 小調交錯）
  title: {
    bpm: 118,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      64, 0, 67, 69, 71, 0, 72, 71, 69, 67, 64, 0, 62, 64, 67, 0,
      69, 0, 72, 74, 76, 0, 74, 72, 71, 69, 67, 64, 62, 0, 64, 0,
    ],
    bass: [
      45, 52, 45, 52, 43, 50, 43, 50, 41, 48, 41, 48, 43, 50, 47, 50,
      41, 48, 41, 48, 48, 55, 48, 55, 43, 50, 40, 47, 45, 52, 45, 0,
    ],
  },

  // 魔族據點與三大建築：低沉神祕、溫暖且蓄勢待發的魔族小鎮旋律（D 小調）
  town: {
    bpm: 96,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      62, 0, 65, 69, 67, 0, 65, 64, 62, 0, 57, 60, 62, 0, 0, 0,
      65, 0, 69, 72, 70, 0, 69, 67, 69, 0, 65, 64, 62, 0, 0, 0,
    ],
    bass: [
      38, 45, 50, 45, 43, 50, 55, 50, 41, 48, 53, 48, 38, 45, 50, 45,
      46, 53, 58, 53, 43, 50, 55, 50, 45, 52, 57, 52, 38, 45, 50, 0,
    ],
  },

  // 第 1 關城堡地牢：陰森懸疑慢板（E 小調）
  dungeon_1: {
    bpm: 92,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      64, 0, 67, 0, 66, 0, 64, 63, 64, 0, 59, 0, 62, 0, 0, 0,
      67, 0, 71, 0, 69, 0, 67, 66, 64, 0, 63, 0, 64, 0, 0, 0,
    ],
    bass: [
      40, 0, 47, 40, 42, 0, 47, 42, 40, 0, 43, 40, 38, 0, 45, 38,
      43, 0, 50, 43, 45, 0, 52, 45, 47, 0, 42, 47, 40, 0, 47, 0,
    ],
  },

  // 第 2 關花園迷宮：明朗輕快古典圓舞曲（G 大調）
  dungeon_2: {
    bpm: 112,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      67, 71, 74, 0, 72, 71, 69, 0, 67, 69, 71, 67, 66, 0, 62, 0,
      67, 71, 74, 76, 74, 72, 71, 69, 71, 72, 74, 71, 67, 0, 0, 0,
    ],
    bass: [
      43, 50, 55, 50, 48, 55, 45, 52, 43, 50, 55, 50, 50, 54, 57, 50,
      43, 50, 55, 50, 48, 55, 45, 52, 50, 54, 57, 50, 43, 50, 43, 0,
    ],
  },

  // 第 3 關森林：幽靜靈動五聲音階（A 小調／C 五聲）
  dungeon_3: {
    bpm: 102,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      69, 0, 72, 74, 76, 0, 74, 72, 69, 67, 64, 0, 67, 69, 0, 0,
      72, 0, 76, 79, 76, 0, 74, 72, 74, 72, 69, 67, 69, 0, 0, 0,
    ],
    bass: [
      45, 52, 45, 52, 48, 55, 48, 55, 43, 50, 43, 50, 45, 52, 45, 0,
      41, 48, 41, 48, 48, 55, 48, 55, 43, 50, 43, 50, 45, 52, 45, 0,
    ],
  },

  // 第 4 關沙漠：異域弗里吉亞（Phrygian Dominant）烈日旋律
  dungeon_4: {
    bpm: 108,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      64, 65, 68, 69, 68, 65, 64, 0, 65, 68, 71, 72, 71, 68, 65, 0,
      76, 0, 72, 71, 69, 68, 65, 64, 68, 65, 64, 62, 64, 0, 0, 0,
    ],
    bass: [
      40, 40, 47, 40, 41, 41, 48, 41, 40, 40, 47, 40, 41, 41, 48, 41,
      45, 45, 52, 45, 41, 41, 48, 41, 40, 47, 41, 47, 40, 0, 40, 0,
    ],
  },

  // 第 5 關高山：壯闊高亢雪峰進行曲（F 大調）
  dungeon_5: {
    bpm: 116,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      65, 0, 69, 72, 74, 0, 72, 69, 70, 0, 69, 67, 65, 0, 60, 0,
      72, 0, 74, 77, 76, 0, 74, 72, 74, 72, 70, 69, 65, 0, 0, 0,
    ],
    bass: [
      41, 48, 53, 48, 46, 53, 58, 53, 48, 55, 60, 55, 41, 48, 53, 48,
      45, 52, 57, 52, 46, 53, 58, 53, 48, 55, 60, 55, 41, 48, 41, 0,
    ],
  },

  // 第 6 關王都：莊嚴緊迫的聖殿進行曲（C 小調）
  dungeon_6: {
    bpm: 122,
    leadWave: 'square',
    bassWave: 'sawtooth',
    lead: [
      60, 0, 63, 67, 72, 0, 71, 67, 68, 0, 67, 65, 63, 0, 62, 0,
      67, 0, 72, 74, 75, 0, 74, 72, 71, 0, 67, 71, 72, 0, 0, 0,
    ],
    bass: [
      36, 43, 48, 43, 36, 43, 48, 43, 41, 48, 53, 48, 43, 50, 55, 50,
      44, 51, 56, 51, 46, 53, 58, 53, 43, 50, 55, 43, 36, 43, 36, 0,
    ],
  },

  // 一般隨機戰鬥：明快熱血 SFC 經典快板（152 BPM）
  battle: {
    bpm: 152,
    leadWave: 'square',
    bassWave: 'sawtooth',
    drums: true,
    lead: [
      69, 72, 76, 72, 74, 71, 72, 69, 67, 71, 74, 71, 72, 69, 71, 67,
      69, 72, 76, 79, 77, 76, 74, 72, 71, 74, 76, 71, 69, 0, 76, 0,
    ],
    bass: [
      45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41, 40, 40, 52, 40,
      45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43, 45, 52, 45, 0,
    ],
  },

  // 第 1～5 關固定 Boss 戰：緊湊具壓迫感強敵決戰曲（162 BPM）
  boss: {
    bpm: 162,
    leadWave: 'square',
    bassWave: 'sawtooth',
    drums: true,
    lead: [
      64, 64, 67, 70, 69, 67, 64, 62, 64, 64, 71, 72, 71, 69, 67, 66,
      76, 75, 76, 71, 74, 72, 71, 69, 67, 66, 64, 63, 64, 0, 76, 0,
    ],
    bass: [
      40, 40, 47, 40, 43, 43, 50, 43, 40, 40, 47, 40, 42, 42, 47, 42,
      48, 48, 55, 48, 45, 45, 52, 45, 47, 47, 42, 47, 40, 47, 40, 0,
    ],
  },

  // 第 6 關最終決戰（傳說勇者／初代勇者）：史詩聖暗交鋒（172 BPM）
  final_boss: {
    bpm: 172,
    leadWave: 'square',
    bassWave: 'sawtooth',
    drums: true,
    lead: [
      72, 71, 72, 75, 74, 72, 71, 67, 68, 72, 75, 79, 77, 75, 74, 72,
      79, 77, 75, 74, 72, 74, 75, 77, 79, 80, 79, 77, 75, 74, 72, 0,
    ],
    bass: [
      36, 48, 36, 48, 43, 55, 43, 55, 44, 56, 44, 56, 46, 58, 46, 58,
      41, 53, 41, 53, 44, 56, 44, 56, 43, 55, 43, 55, 36, 43, 48, 0,
    ],
  },

  // 結局 A：暗黑霸王凱旋（沉穩深沉）
  ending_normal: {
    bpm: 88,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      60, 0, 63, 67, 65, 0, 63, 62, 60, 0, 58, 60, 62, 0, 0, 0,
      67, 0, 68, 72, 70, 0, 68, 67, 65, 0, 63, 62, 60, 0, 0, 0,
    ],
    bass: [
      36, 43, 48, 43, 41, 48, 53, 48, 44, 51, 56, 51, 43, 50, 55, 50,
      44, 51, 56, 51, 46, 53, 58, 53, 41, 48, 43, 50, 36, 43, 48, 0,
    ],
  },

  // 結局 B：隱藏真結局（豁然開朗光明宏大 C 大調）
  ending_true: {
    bpm: 108,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      60, 64, 67, 72, 76, 0, 74, 72, 74, 76, 79, 0, 76, 74, 72, 0,
      69, 72, 76, 79, 81, 0, 79, 76, 74, 72, 74, 76, 72, 0, 0, 0,
    ],
    bass: [
      48, 55, 60, 55, 45, 52, 57, 52, 41, 48, 53, 48, 43, 50, 55, 50,
      41, 48, 53, 48, 48, 55, 60, 55, 43, 50, 55, 50, 48, 55, 48, 0,
    ],
  },

  // 結局 C：二輪 NG+ 爆笑彩蛋（輕快俏皮大調進行曲）
  ending_ngplus: {
    bpm: 136,
    leadWave: 'square',
    bassWave: 'triangle',
    drums: true,
    lead: [
      72, 76, 79, 0, 76, 79, 81, 0, 79, 76, 74, 72, 74, 76, 74, 0,
      72, 76, 79, 84, 83, 81, 79, 76, 74, 79, 76, 74, 72, 0, 72, 0,
    ],
    bass: [
      48, 55, 52, 55, 41, 48, 45, 48, 43, 50, 47, 50, 43, 50, 47, 50,
      48, 55, 52, 55, 41, 48, 45, 48, 43, 50, 47, 50, 48, 55, 48, 0,
    ],
  },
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
    this.stepIndex = 0;
    this.timerId = null;
    this.unlocked = false;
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

        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.bgmGain.gain.value = 0.24;
        this.sfxGain.gain.value = 0.52;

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
    if (this.currentTrackId && !this.timerId) {
      this._startSequencer();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveMutePref();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);
    }
    if (!this.muted) {
      this.unlock();
      this.playSfx('cursor');
    }
    return this.muted;
  }

  playBgm(trackId, speedBoost = 1.0) {
    if (!BGM_TRACKS[trackId]) return;
    if (this.currentTrackId === trackId && Math.abs(this.speedBoost - speedBoost) < 0.01) {
      return;
    }
    this.currentTrackId = trackId;
    this.speedBoost = speedBoost;
    this.stepIndex = 0;
    this._stopSequencer();
    if (this.unlocked && this.ctx) {
      this._startSequencer();
    }
  }

  stopBgm() {
    this.currentTrackId = null;
    this._stopSequencer();
  }

  _stopSequencer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  _startSequencer() {
    this._stopSequencer();
    const track = BGM_TRACKS[this.currentTrackId];
    if (!track || !this.ctx) return;
    const stepMs = Math.max(70, Math.round((60 / (track.bpm * this.speedBoost) / 2) * 1000));
    this._tickTrack(track, stepMs / 1000);
    this.timerId = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const t = BGM_TRACKS[this.currentTrackId];
      if (!t) return;
      this._tickTrack(t, stepMs / 1000);
    }, stepMs);
  }

  _tickTrack(track, dur) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + 0.01;
    const idx = this.stepIndex % track.lead.length;
    const leadNote = track.lead[idx];
    const bassNote = track.bass[idx];
    const pitchShift = this.speedBoost > 1.05 ? 2 : 0; // Boss 二階段自動升全音！

    if (leadNote > 0) {
      this._playTone(midiToFreq(leadNote + pitchShift), now, dur * 0.88, track.leadWave || 'square', 0.28, this.bgmGain);
    }
    if (bassNote > 0) {
      this._playTone(midiToFreq(bassNote + pitchShift), now, dur * 0.82, track.bassWave || 'triangle', 0.34, this.bgmGain);
    }
    if (track.drums) {
      if (idx % 4 === 0) {
        this._playKick(now, 0.26, this.bgmGain);
      } else if (idx % 4 === 2) {
        this._playNoiseHit(now, 0.055, 0.14, this.bgmGain, 1800);
      }
    }
    this.stepIndex = (this.stepIndex + 1) % track.lead.length;
  }

  _playTone(freq, startTime, duration, type = 'square', peakGain = 0.25, dest = null, endFreq = null) {
    if (!this.ctx || this.muted) return;
    const target = dest || this.sfxGain;
    if (!target) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
      }
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(target);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch (_) {
      // ignore audio scheduling edge cases
    }
  }

  _playKick(startTime, peakGain = 0.3, dest = null) {
    this._playTone(135, startTime, 0.09, 'triangle', peakGain, dest, 45);
  }

  _playNoiseHit(startTime, duration = 0.09, peakGain = 0.22, dest = null, filterFreq = 1200) {
    if (!this.ctx || this.muted) return;
    const target = dest || this.sfxGain;
    if (!target) return;
    try {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(peakGain, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      src.start(startTime);
      src.stop(startTime + duration + 0.02);
    } catch (_) {
      // ignore
    }
  }

  playSfx(kind) {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const t = this.ctx.currentTime + 0.005;

    switch (kind) {
      case 'cursor':
        this._playTone(880, t, 0.045, 'square', 0.16);
        break;
      case 'confirm':
        this._playTone(660, t, 0.055, 'square', 0.2);
        this._playTone(990, t + 0.05, 0.08, 'square', 0.2);
        break;
      case 'cancel':
        this._playTone(440, t, 0.055, 'square', 0.18, null, 280);
        break;
      case 'deny':
        this._playTone(185, t, 0.09, 'sawtooth', 0.22);
        this._playTone(150, t + 0.09, 0.12, 'sawtooth', 0.22);
        break;
      case 'coin':
        this._playTone(1046, t, 0.06, 'square', 0.2);
        this._playTone(1568, t + 0.06, 0.14, 'square', 0.22);
        break;
      case 'step':
        this._playNoiseHit(t, 0.04, 0.1, this.sfxGain, 620);
        break;
      case 'bump':
        this._playTone(120, t, 0.09, 'triangle', 0.3, null, 60);
        break;
      case 'chest':
        [523, 659, 784, 1046].forEach((f, i) => this._playTone(f, t + i * 0.075, 0.12, 'square', 0.22));
        break;
      case 'trap':
        this._playTone(320, t, 0.14, 'sawtooth', 0.26, null, 110);
        this._playNoiseHit(t + 0.03, 0.14, 0.24, this.sfxGain, 900);
        break;
      case 'poison':
        this._playTone(230, t, 0.11, 'sawtooth', 0.18, null, 170);
        break;
      case 'stairs':
        [440, 554, 659].forEach((f, i) => this._playTone(f, t + i * 0.07, 0.11, 'triangle', 0.25));
        break;
      case 'save':
      case 'blessing':
        [523, 659, 784, 987, 1046].forEach((f, i) => this._playTone(f, t + i * 0.08, 0.2, 'triangle', 0.24));
        break;
      case 'encounter':
        [880, 740, 622, 523, 440, 349, 261].forEach((f, i) => this._playTone(f, t + i * 0.05, 0.08, 'sawtooth', 0.22));
        break;
      case 'slash':
        this._playNoiseHit(t, 0.1, 0.28, this.sfxGain, 2200);
        this._playTone(420, t, 0.08, 'square', 0.2, null, 140);
        break;
      case 'crit':
        this._playNoiseHit(t, 0.16, 0.34, this.sfxGain, 2600);
        this._playTone(880, t, 0.07, 'square', 0.28, null, 240);
        this._playTone(1320, t + 0.06, 0.14, 'square', 0.26, null, 520);
        break;
      case 'magic_fire':
        this._playNoiseHit(t, 0.22, 0.26, this.sfxGain, 700);
        this._playTone(300, t, 0.2, 'sawtooth', 0.22, null, 680);
        break;
      case 'magic_ice':
        [1320, 1568, 1760, 2093].forEach((f, i) => this._playTone(f, t + i * 0.04, 0.09, 'triangle', 0.22));
        break;
      case 'magic_thunder':
        this._playNoiseHit(t, 0.24, 0.34, this.sfxGain, 3200);
        this._playTone(1180, t, 0.16, 'sawtooth', 0.24, null, 180);
        break;
      case 'magic_dark':
        this._playTone(260, t, 0.22, 'sawtooth', 0.24, null, 95);
        this._playTone(195, t + 0.08, 0.22, 'square', 0.2, null, 80);
        break;
      case 'magic_light':
        [659, 880, 1175, 1318, 1760].forEach((f, i) => this._playTone(f, t + i * 0.045, 0.14, 'triangle', 0.24));
        break;
      case 'heal':
        [523, 659, 784, 1046].forEach((f, i) => this._playTone(f, t + i * 0.055, 0.14, 'triangle', 0.22));
        break;
      case 'flee':
        [523, 659, 784, 1046].forEach((f, i) => this._playTone(f, t + i * 0.035, 0.06, 'square', 0.16));
        break;
      case 'victory':
        [523, 523, 523, 659, 784, 1046].forEach((f, i) => {
          const offsets = [0, 0.1, 0.2, 0.32, 0.46, 0.62];
          this._playTone(f, t + offsets[i], i === 5 ? 0.38 : 0.11, 'square', 0.24);
        });
        break;
      case 'levelup':
        [587, 659, 740, 880, 1175].forEach((f, i) => this._playTone(f, t + i * 0.07, 0.16, 'square', 0.24));
        break;
      case 'master':
        [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => this._playTone(f, t + i * 0.065, 0.22, 'square', 0.24));
        break;
      case 'wipeout':
        [392, 370, 349, 311, 261].forEach((f, i) => this._playTone(f, t + i * 0.14, 0.22, 'triangle', 0.26));
        break;
      default:
        break;
    }
  }
}
