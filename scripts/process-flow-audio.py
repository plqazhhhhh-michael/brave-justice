#!/usr/bin/env python3
"""
Google Flow Music（Lyria 4）音檔下載與 SFC 無縫循環處理腳本
- 從官方 CDN 下載原始 .m4a 存於 assets/audio_raw/（不進 Git）
- 使用 ffmpeg 自動裁去片頭靜音、擷取精華段落、套用等功率交叉淡化（acrossfade）無縫循環、
  標準化響度（-16 LUFS），並轉檔為 iOS Safari / Chrome 通用之精巧 MP3（96 kbps）存於 assets/audio/bgm/
"""

import argparse
import os
import subprocess
import sys
import urllib.request


def download_clip(song_id: str, raw_path: str):
    os.makedirs(os.path.dirname(raw_path), exist_ok=True)
    url = f"https://media.flowmusic.app/clips/{song_id}.m4a"
    if os.path.exists(raw_path) and os.path.getsize(raw_path) > 50_000:
        print(f"[CACHE] {raw_path}")
        return
    print(f"[DL] {url} -> {raw_path}")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as resp, open(raw_path, "wb") as out:
        out.write(resp.read())
    kb = os.path.getsize(raw_path) / 1024.0
    print(f"[DL OK] {os.path.basename(raw_path)} ({kb:.1f} KB)")


def probe_duration(path: str) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
        text=True,
    ).strip()
    return float(out)


def process_loop_mp3(
    raw_path: str,
    out_path: str,
    loop_sec: float = 42.0,
    xfade: float = 2.0,
    start_offset: float = 0.25,
    bitrate: str = "80k",
    spc700: bool = False,
):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    dur = probe_duration(raw_path)
    effective_start = min(start_offset, max(0.0, dur - 20.0))
    usable = dur - effective_start
    target = min(loop_sec, max(16.0, usable - xfade - 1.0))

    # 選用：Sony SPC700 / S-DSP 硬體晶片模擬濾鏡（32kHz 頻寬、4點高斯溫潤低通、輕微 4-bit BRR 復古量化顆粒、SFC 招牌短回音）
    chip_chain = ""
    if spc700:
        chip_chain = (
            ",aresample=24000,aresample=32000"
            ",lowpass=f=8400:p=2"
            ",equalizer=f=1350:width_type=o:width=1.4:g=1.6"
            ",acrusher=bits=11:mode=log:aa=1:samples=1.4:mix=0.38"
            ",aecho=0.88:0.78:78|118:0.18|0.11"
        )

    out_sr = "32000" if spc700 else "44100"

    if usable >= target + xfade + 0.5:
        fc = (
            f"[0:a]atrim=start={effective_start + xfade:.3f}:duration={target - xfade:.3f},asetpts=PTS-STARTPTS[body];"
            f"[0:a]atrim=start={effective_start + target:.3f}:duration={xfade:.3f},asetpts=PTS-STARTPTS[tail];"
            f"[0:a]atrim=start={effective_start:.3f}:duration={xfade:.3f},asetpts=PTS-STARTPTS[head];"
            f"[tail][head]acrossfade=d={xfade:.3f}:c1=tri:c2=tri[seam];"
            f"[seam][body]concat=n=2:v=0:a=1{chip_chain},loudnorm=I=-16:TP=-1.5:LRA=9[out]"
        )
        cmd = [
            "ffmpeg", "-y", "-v", "error", "-i", raw_path,
            "-filter_complex", fc, "-map", "[out]",
            "-ac", "2", "-ar", out_sr, "-b:a", bitrate, "-c:a", "libmp3lame",
            out_path,
        ]
    else:
        cmd = [
            "ffmpeg", "-y", "-v", "error", "-i", raw_path,
            "-af", f"afade=t=in:st=0:d=0.4,afade=t=out:st={max(1.0, dur - 1.2):.2f}:d=1.2{chip_chain},loudnorm=I=-16:TP=-1.5:LRA=9",
            "-ac", "2", "-ar", out_sr, "-b:a", bitrate, "-c:a", "libmp3lame",
            out_path,
        ]

    subprocess.run(cmd, check=True)
    out_dur = probe_duration(out_path)
    kb = os.path.getsize(out_path) / 1024.0
    print(f"[MP3 OK] {os.path.basename(out_path)} ({out_dur:.1f}s, {kb:.1f} KB, spc700={spc700})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--id", required=True, help="Track ID (e.g. title, town, battle)")
    ap.add_argument("--song-id", required=True, help="Flow Music UUID")
    ap.add_argument("--out", default="", help="Optional custom output path")
    ap.add_argument("--loop-sec", type=float, default=42.0)
    ap.add_argument("--xfade", type=float, default=2.0)
    ap.add_argument("--start", type=float, default=0.25)
    ap.add_argument("--bitrate", default="80k")
    ap.add_argument("--spc700", action="store_true", help="Apply Sony SPC700 / S-DSP retro chip filter")
    args = ap.parse_args()

    raw_path = os.path.join("assets", "audio_raw", f"bgm_{args.id}.m4a")
    out_path = args.out or os.path.join("assets", "audio", "bgm", f"{args.id}.mp3")
    download_clip(args.song_id, raw_path)
    process_loop_mp3(
        raw_path,
        out_path,
        loop_sec=args.loop_sec,
        xfade=args.xfade,
        start_offset=args.start,
        bitrate=args.bitrate,
        spc700=args.spc700,
    )


if __name__ == "__main__":
    main()
