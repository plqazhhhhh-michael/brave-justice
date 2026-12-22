#!/usr/bin/env python3
"""
Google Flow 圖片後製與去背工具（專供 Brave Justice 第五階段戰鬥美術使用）
- sprite 模式：從四邊開始 BFS 洪水填充去除純白底（保留角色內部白甲／白翼／眼白），
  並進行 JPEG 白邊反光暈清潔（de-fringe）、自動裁切透明外框、置中縮放輸出高畫質透明 WebP。
- room 模式：等比裁切縮放至 680x488（對應戰鬥舞台 340x244 @2x），輸出高畫質 WebP。
- sheet 模式：將一批透明立繪疊在深色迷宮背景上產出 QA 檢視總表，方便肉眼確認無白邊／無破圖。
"""

import argparse
import os
import shutil
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def remove_white_bg_floodfill(img: Image.Image, tol: int = 38, sat_tol: int = 28, remove_inner_white_holes: bool = True) -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    sat = max_c - min_c
    dist_white = 255 - min_c

    # 基礎純白／近白背景條件（容許 JPEG 壓縮雜訊）
    is_bg_cand = (dist_white <= tol) & (sat <= sat_tol)

    # 1. 從四條邊界出發做 4-連通 BFS，只標記與外圍連通的背景
    visited = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if is_bg_cand[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg_cand[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg_cand[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        if cy > 0 and not visited[cy - 1, cx] and is_bg_cand[cy - 1, cx]:
            visited[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < h and not visited[cy + 1, cx] and is_bg_cand[cy + 1, cx]:
            visited[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and not visited[cy, cx - 1] and is_bg_cand[cy, cx - 1]:
            visited[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < w and not visited[cy, cx + 1] and is_bg_cand[cy, cx + 1]:
            visited[cy, cx + 1] = True
            q.append((cy, cx + 1))

    # 2. 選用：清除角色雙腿／手臂與武器之間封閉的「純白洞」（必須極純白 min_c>=248 且飽和度<=6，避免誤挖米白／銀白鎧甲）
    if remove_inner_white_holes:
        pure_white = (min_c >= 248) & (sat <= 6) & (~visited)
        # 找連通塊，只移除面積 >= 180 px 且幾乎全為 252+ 的封閉純白洞
        checked = np.zeros((h, w), dtype=bool)
        ys, xs = np.where(pure_white)
        for sy, sx in zip(ys, xs):
            if checked[sy, sx]:
                continue
            comp = []
            cq = deque([(int(sy), int(sx))])
            checked[sy, sx] = True
            while cq:
                cy, cx = cq.popleft()
                comp.append((cy, cx))
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < h and 0 <= nx < w and not checked[ny, nx] and pure_white[ny, nx]:
                        checked[ny, nx] = True
                        cq.append((ny, nx))
            if len(comp) >= 180:
                comp_y = np.array([p[0] for p in comp])
                comp_x = np.array([p[1] for p in comp])
                if float(min_c[comp_y, comp_x].mean()) >= 251.5:
                    # 同時把緊鄰該洞的近白 1px 邊緣也歸入背景
                    visited[comp_y, comp_x] = True

    alpha = np.where(visited, 0, 255).astype(np.uint8)

    # 3. 針對緊貼背景的 2px 輪廓做反白邊（De-fringe）處理：清除 JPEG 壓縮遺留的白霧邊緣
    for _pass in range(2):
        bg_mask = alpha == 0
        # 4-鄰居是否有透明像素
        adj_bg = np.zeros((h, w), dtype=bool)
        adj_bg[1:, :] |= bg_mask[:-1, :]
        adj_bg[:-1, :] |= bg_mask[1:, :]
        adj_bg[:, 1:] |= bg_mask[:, :-1]
        adj_bg[:, :-1] |= bg_mask[:, 1:]

        border = (~bg_mask) & adj_bg
        lum = (r * 299 + g * 587 + b * 114) / 1000.0
        # 若緊貼透明邊的像素偏亮且低飽和（白邊殘影），將其去背或淡出
        kill_fringe = border & (lum >= 205) & (sat <= 34)
        alpha[kill_fringe] = 0

        soft_fringe = border & (~kill_fringe) & (lum >= 165) & (sat <= 30)
        if np.any(soft_fringe):
            # 線性淡出並反乘去白底色
            a_float = np.clip((210.0 - lum[soft_fringe]) / 45.0, 0.0, 1.0)
            alpha[soft_fringe] = (a_float * 255).astype(np.uint8)
            safe_a = np.maximum(a_float, 0.15)
            for ch in range(3):
                val = arr[:, :, ch][soft_fringe].astype(np.float32)
                dewhite = np.clip((val - (1.0 - a_float) * 255.0) / safe_a, 0, 255)
                arr[:, :, ch][soft_fringe] = dewhite.astype(np.uint8)

    # 4. 清除孤立的微小白點噪點（透明周圍 3 個以上透明鄰居且面積極小的散點）
    bg_mask = alpha == 0
    bg_neighbors = (
        np.pad(bg_mask[:-1, :], ((1, 0), (0, 0)), constant_values=True).astype(np.int8)
        + np.pad(bg_mask[1:, :], ((0, 1), (0, 0)), constant_values=True).astype(np.int8)
        + np.pad(bg_mask[:, :-1], ((0, 0), (1, 0)), constant_values=True).astype(np.int8)
        + np.pad(bg_mask[:, 1:], ((0, 0), (0, 1)), constant_values=True).astype(np.int8)
    )
    speck = (~bg_mask) & (bg_neighbors >= 3) & (((r + g + b) / 3.0) >= 160)
    alpha[speck] = 0

    arr[:, :, 3] = alpha
    return Image.fromarray(arr, mode="RGBA")


def trim_and_fit_square(img: Image.Image, target_size: int, pad_ratio: float = 0.04) -> Image.Image:
    arr = np.array(img)
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 20)
    if len(xs) == 0 or len(ys) == 0:
        return img.resize((target_size, target_size), Image.LANCZOS)

    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    cropped = img.crop((x0, y0, x1, y1))

    cw, ch = cropped.size
    usable = int(round(target_size * (1.0 - pad_ratio * 2)))
    scale = min(usable / cw, usable / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.LANCZOS)

    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    ox = (target_size - nw) // 2
    # 略微貼底置中，讓角色站姿對齊戰鬥地板
    oy = target_size - int(round(target_size * pad_ratio)) - nh
    oy = max((target_size - nh) // 2, oy)
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def process_sprite(src: str, dst: str, raw_dst: str, size: int, tol: int = 38, inner_holes: bool = True):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if raw_dst:
        os.makedirs(os.path.dirname(raw_dst), exist_ok=True)
        shutil.copy2(src, raw_dst)

    img = Image.open(src)
    cut = remove_white_bg_floodfill(img, tol=tol, remove_inner_white_holes=inner_holes)
    out = trim_and_fit_square(cut, size)
    out.save(dst, "WEBP", quality=90, method=6)
    kb = os.path.getsize(dst) / 1024.0
    print(f"[SPRITE OK] {os.path.basename(dst)} ({size}x{size}, {kb:.1f} KB)")


def process_room(src: str, dst: str, raw_dst: str, width: int = 680, height: int = 488):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if raw_dst:
        os.makedirs(os.path.dirname(raw_dst), exist_ok=True)
        shutil.copy2(src, raw_dst)

    img = Image.open(src).convert("RGB")
    sw, sh = img.size
    target_ratio = width / height
    src_ratio = sw / sh
    if src_ratio > target_ratio:
        nw = int(round(sh * target_ratio))
        left = (sw - nw) // 2
        img = img.crop((left, 0, left + nw, sh))
    else:
        nh = int(round(sw / target_ratio))
        top = (sh - nh) // 2
        img = img.crop((0, top, sw, top + nh))

    out = img.resize((width, height), Image.LANCZOS)
    out.save(dst, "WEBP", quality=86, method=6)
    kb = os.path.getsize(dst) / 1024.0
    print(f"[ROOM OK] {os.path.basename(dst)} ({width}x{height}, {kb:.1f} KB)")


def build_contact_sheet(paths: list[str], out_path: str, cols: int = 4, cell_w: int = 240, cell_h: int = 260, dark_bg: bool = True):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (24, 27, 46) if dark_bg else (235, 235, 240))
    draw = ImageDraw.Draw(sheet)

    for idx, p in enumerate(paths):
        r = idx // cols
        c = idx % cols
        x0 = c * cell_w
        y0 = r * cell_h
        # 繪製深色棋盤格以便一眼檢查去背是否乾淨
        if dark_bg:
            step = 16
            for gy in range(y0 + 8, y0 + cell_h - 26, step):
                for gx in range(x0 + 8, x0 + cell_w - 8, step):
                    col = (34, 38, 62) if ((gx // step + gy // step) % 2 == 0) else (22, 25, 42)
                    draw.rectangle([gx, gy, min(gx + step - 1, x0 + cell_w - 9), min(gy + step - 1, y0 + cell_h - 27)], fill=col)

        im = Image.open(p).convert("RGBA")
        avail_w = cell_w - 20
        avail_h = cell_h - 38
        scale = min(avail_w / im.width, avail_h / im.height)
        nw = max(1, int(round(im.width * scale)))
        nh = max(1, int(round(im.height * scale)))
        im_r = im.resize((nw, nh), Image.LANCZOS)
        px = x0 + (cell_w - nw) // 2
        py = y0 + 10 + (avail_h - nh) // 2
        sheet.paste(im_r, (px, py), im_r)

        label = os.path.splitext(os.path.basename(p))[0]
        draw.rectangle([x0 + 4, y0 + cell_h - 24, x0 + cell_w - 4, y0 + cell_h - 4], fill=(12, 14, 24))
        draw.text((x0 + 10, y0 + cell_h - 20), label, fill=(255, 232, 130))

    sheet.save(out_path, "PNG")
    print(f"[SHEET OK] {out_path} ({len(paths)} items)")


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)

    sp = sub.add_parser("sprite")
    sp.add_argument("--src", required=True)
    sp.add_argument("--dst", required=True)
    sp.add_argument("--raw", default="")
    sp.add_argument("--size", type=int, default=224)
    sp.add_argument("--tol", type=int, default=38)
    sp.add_argument("--no-inner-holes", action="store_true")

    rm = sub.add_parser("room")
    rm.add_argument("--src", required=True)
    rm.add_argument("--dst", required=True)
    rm.add_argument("--raw", default="")
    rm.add_argument("--width", type=int, default=680)
    rm.add_argument("--height", type=int, default=488)

    sh = sub.add_parser("sheet")
    sh.add_argument("--out", required=True)
    sh.add_argument("--cols", type=int, default=4)
    sh.add_argument("--cell-w", type=int, default=240)
    sh.add_argument("--cell-h", type=int, default=260)
    sh.add_argument("files", nargs="+")

    args = parser.parse_args()
    if args.cmd == "sprite":
        process_sprite(args.src, args.dst, args.raw, args.size, tol=args.tol, inner_holes=not args.no_inner_holes)
    elif args.cmd == "room":
        process_room(args.src, args.dst, args.raw, args.width, args.height)
    elif args.cmd == "sheet":
        build_contact_sheet(args.files, args.out, cols=args.cols, cell_w=args.cell_w, cell_h=args.cell_h)


if __name__ == "__main__":
    main()
