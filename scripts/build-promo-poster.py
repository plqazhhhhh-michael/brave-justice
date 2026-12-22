#!/usr/bin/env python3
"""
《Brave Justice — 魔王？不！我才是勇者！》官方 IG 4:5（1080×1350）宣傳海報與 OG 分享預覽圖合成器
完全延續作者前作《戰鬥暴龍機・網頁版》高質感暗黑金框海報設計語彙：
- 底圖：Google Flow SFC 16-bit 魔界與王都對峙主視覺＋暗紫柔光漸層＋金色細邊框
- 頂部：免下載／PWA 膠囊標章 ＋ 官方 POP「Brave Justice」Logo ＋「魔王？不！我才是勇者！」副標題
- 中央：3 張 iPhone 16 真實實機遊戲畫面（第一人稱地牢探索 ／ 王都大聖殿初代勇者 Boss 戰 ／ 正統 DQ 3v3 戰鬥）
- 下排：4 張主打高人氣角色／Boss SFC 點陣卡（魔界之主、魔龍騎士、傳說勇者、初代勇者）
- 底部：3 顆核心賣點膠囊 ＋ 醒目暖橘金 CTA 網址條（https://brave-justice.plqaz.workers.dev）＋ 同作者作品導流列
"""

import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1350
PINGFANG = "/System/Library/AssetsV2/com_apple_MobileAsset_Font8/86ba2c91f017a3749571a82f2c6d890ac7ffb2fb.asset/AssetData/PingFang.ttc"
ART_DIR = "/Users/plqaz/.gemini/antigravity/brain/2ee918c7-1ea3-4cfd-ab0a-9fb916aef715"


def font_tc(size: int, weight: str = "semibold"):
    idx = {"regular": 2, "medium": 6, "semibold": 10}.get(weight, 10)
    return ImageFont.truetype(PINGFANG, size, index=idx)


def crop_phone_frame(path: str) -> Image.Image:
    """自動裁去截圖四周純黑背景，精準保留 iPhone 掌機外殼本體"""
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    # 找出非深黑底色區域（R+G+B > 42）
    mask = (arr[:, :, 0].astype(int) + arr[:, :, 1].astype(int) + arr[:, :, 2].astype(int)) > 42
    ys, xs = np.where(mask)
    if len(xs) > 0 and len(ys) > 0:
        x0, x1 = max(0, int(xs.min()) - 2), min(im.width, int(xs.max()) + 3)
        y0, y1 = max(0, int(ys.min()) - 2), min(im.height, int(ys.max()) + 3)
        return im.crop((x0, y0, x1, y1))
    return im


def draw_rounded_card(base: Image.Image, box, radius: int, fill, outline=None, outline_w: int = 2):
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=outline_w)
    base.alpha_composite(overlay)


def paste_rounded_image(base: Image.Image, img: Image.Image, box, radius: int, outline=None, outline_w: int = 2):
    x0, y0, x1, y1 = box
    tw, th = x1 - x0, y1 - y0
    # 等比裁切滿版
    sr = img.width / img.height
    dr = tw / th
    if sr > dr:
        nw = int(round(img.height * dr))
        lx = (img.width - nw) // 2
        cropped = img.crop((lx, 0, lx + nw, img.height))
    else:
        nh = int(round(img.width / dr))
        ty = (img.height - nh) // 2
        cropped = img.crop((0, ty, img.width, ty + nh))
    resized = cropped.resize((tw, th), Image.LANCZOS).convert("RGBA")

    mask = Image.new("L", (tw, th), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([0, 0, tw - 1, th - 1], radius=radius, fill=255)
    base.paste(resized, (x0, y0), mask)

    if outline:
        ov = Image.new("RGBA", base.size, (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        od.rounded_rectangle(box, radius=radius, outline=outline, width=outline_w)
        base.alpha_composite(ov)


def draw_text_center(draw: ImageDraw.ImageDraw, cx: int, y: int, text: str, font, fill, shadow=(6, 4, 16, 220), sh_off=(0, 3)):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    tx = cx - tw // 2
    if shadow:
        draw.text((tx + sh_off[0], y + sh_off[1]), text, font=font, fill=shadow)
    draw.text((tx, y), text, font=font, fill=fill)


def build_poster():
    # 1. 背景：以官方魔界對峙主視覺鋪底＋柔焦暗化＋深藍暗紫漸層營造高質感電競海報感
    bg_src = Image.open("assets/images/ui/title_bg_demon.webp").convert("RGBA")
    sr = bg_src.width / bg_src.height
    dr = W / H
    if sr > dr:
        nw = int(round(bg_src.height * dr))
        lx = (bg_src.width - nw) // 2
        bg_crop = bg_src.crop((lx, 0, lx + nw, bg_src.height))
    else:
        nh = int(round(bg_src.width / dr))
        ty = (bg_src.height - nh) // 2
        bg_crop = bg_src.crop((0, ty, bg_src.width, ty + nh))
    canvas = bg_crop.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(radius=4))

    # 暗色漸層遮罩（上方略透出魔界月亮與遠方王都，中下方深藍紫保護文字與卡片高對比）
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for y in range(H):
        t = y / H
        if t < 0.24:
            a = int(95 + t * 210)
        elif t < 0.70:
            a = int(175 + (t - 0.24) * 95)
        else:
            a = int(222 + (t - 0.70) * 55)
        gd.line([(0, y), (W, y)], fill=(10, 12, 28, min(244, a)))
    canvas.alpha_composite(grad)

    # 金色外框雙線裝飾（呼應暴龍機海報經典氣質）
    draw_rounded_card(canvas, [20, 20, W - 20, H - 20], radius=28, fill=(0, 0, 0, 0), outline=(218, 174, 72, 195), outline_w=3)
    draw_rounded_card(canvas, [28, 28, W - 28, H - 28], radius=22, fill=(0, 0, 0, 0), outline=(120, 96, 178, 110), outline_w=1)

    # 2. 頂部膠囊標章
    draw_rounded_card(canvas, [210, 40, W - 210, 84], radius=22, fill=(14, 18, 42, 235), outline=(245, 206, 98, 255), outline_w=2)
    draw = ImageDraw.Draw(canvas)
    draw_text_center(draw, W // 2, 47, "★ 免下載安裝 ｜ iPhone 支援 PWA 全螢幕暢玩 ★", font_tc(22, "semibold"), (255, 236, 150, 255))

    # 3. 主標題 LOGO（自動裁去透明邊距）+ 副標題（正統 DQ POP 風格）
    logo_raw = Image.open("assets/images/ui/title_logo_brave_justice.png").convert("RGBA")
    lbbox = logo_raw.getbbox()
    logo = logo_raw.crop(lbbox) if lbbox else logo_raw
    lh = 152
    lw = int(round(logo.width * (lh / logo.height)))
    logo_r = logo.resize((lw, lh), Image.LANCZOS)
    # 背後柔和金紫光暈
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gld = ImageDraw.Draw(glow)
    gld.ellipse([W // 2 - 270, 82, W // 2 + 270, 265], fill=(255, 170, 60, 56))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=34))
    canvas.alpha_composite(glow)
    canvas.paste(logo_r, ((W - lw) // 2, 94), logo_r)

    draw = ImageDraw.Draw(canvas)
    # 副標題金底深紫條
    sub_y = 256
    draw_rounded_card(canvas, [245, sub_y, W - 245, sub_y + 44], radius=10, fill=(38, 16, 62, 240), outline=(255, 218, 92, 255), outline_w=2)
    draw = ImageDraw.Draw(canvas)
    draw_text_center(draw, W // 2, sub_y + 5, "魔王？不！我才是勇者！", font_tc(27, "semibold"), (255, 234, 122, 255))
    draw_text_center(draw, W // 2, sub_y + 52, "SFC 16-BIT 懷舊地牢 RPG // 第一人稱純 Roguelike × 正統 DQ 3v3 戰鬥", font_tc(21, "medium"), (152, 224, 255, 255))

    # 4. 中央主秀框：3 台並列 iPhone 16 真實實機畫面！（與上方文字留足間距）
    stage_top = 360
    stage_bot = 796
    draw_rounded_card(canvas, [46, stage_top, W - 46, stage_bot], radius=22, fill=(10, 14, 34, 232), outline=(240, 198, 86, 255), outline_w=3)
    # 頂部實機標籤膠囊
    draw_rounded_card(canvas, [W // 2 - 175, stage_top - 19, W // 2 + 175, stage_top + 19], radius=19, fill=(214, 108, 28, 255), outline=(255, 228, 130, 255), outline_w=2)
    draw = ImageDraw.Draw(canvas)
    draw_text_center(draw, W // 2, stage_top - 14, "★ LIVE 手機實機遊戲畫面 ★", font_tc(21, "semibold"), (255, 252, 235, 255))

    # 貼上 3 張實機截圖（左：第一人稱地牢、中：王都大聖殿初代勇者 Boss 戰、右：正統 DQ 3v3 戰鬥）
    shots = [
        (os.path.join(ART_DIR, "p3_01_castle.png"), "第一人稱迷宮探索", 198, stage_top + 32, 240),
        (os.path.join(ART_DIR, "p5_03_boss6_room.png"), "王都大聖殿 Boss 決戰", 540, stage_top + 24, 272),
        (os.path.join(ART_DIR, "p5_01_3v3_flow.png"), "正統 DQ 3v3 回合戰鬥", 882, stage_top + 32, 240),
    ]
    for spath, caption, cx, sy, box_w in shots:
        ph = crop_phone_frame(spath)
        # 只呈現上半主畫面＋部分操控感，或完整等比放入高度 352..374 px
        max_h = 372 if box_w > 250 else 356
        scale = min(box_w / ph.width, max_h / ph.height)
        nw, nh = int(round(ph.width * scale)), int(round(ph.height * scale))
        ph_r = ph.resize((nw, nh), Image.LANCZOS)
        px = cx - nw // 2
        py = sy + (max_h - nh) // 2
        # 柔和投影
        sh_ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh_ov).rounded_rectangle([px + 5, py + 8, px + nw + 5, py + nh + 8], radius=18, fill=(0, 0, 0, 145))
        canvas.alpha_composite(sh_ov.filter(ImageFilter.GaussianBlur(radius=6)))

        mask = Image.new("L", (nw, nh), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, nw - 1, nh - 1], radius=16, fill=255)
        canvas.paste(ph_r, (px, py), mask)
        draw_rounded_card(canvas, [px, py, px + nw, py + nh], radius=16, fill=(0, 0, 0, 0), outline=(255, 224, 120, 230) if box_w > 250 else (120, 140, 210, 180), outline_w=3 if box_w > 250 else 2)
        draw = ImageDraw.Draw(canvas)
        draw_text_center(draw, cx, stage_bot - 34, caption, font_tc(18, "semibold"), (255, 234, 148, 255) if box_w > 250 else (210, 224, 255, 255))

    # 5. 下排 4 張角色／Boss 精選展示卡
    sec_y = stage_bot + 16
    draw = ImageDraw.Draw(canvas)
    draw_text_center(draw, W // 2, sec_y, "──── 全 27 魔族職業 × 28 人類敵職 × 7 位固定 Boss ────", font_tc(22, "semibold"), (255, 226, 130, 255))

    card_y0 = sec_y + 38
    card_h = 186
    card_w = 226
    gap = 20
    start_x = (W - (card_w * 4 + gap * 3)) // 2

    def make_boss_card_art(bg_path: str, sprite_path: str) -> Image.Image:
        bg = Image.open(bg_path).convert("RGBA").resize((320, 260), Image.LANCZOS)
        sp = Image.open(sprite_path).convert("RGBA")
        sp_r = sp.resize((220, 220), Image.LANCZOS)
        bg.paste(sp_r, ((320 - 220) // 2, 22), sp_r)
        return bg

    featured = [
        (Image.open("assets/images/portraits/lord_of_demon_realm.webp").convert("RGBA"), "主角・魔界之主"),
        (Image.open("assets/images/portraits/demon_dragon_knight.webp").convert("RGBA"), "隱藏職・魔龍騎士"),
        (make_boss_card_art("assets/images/boss_rooms/boss_room_6.webp", "assets/images/bosses/boss_legendary_hero.webp"), "最終敵・傳說勇者"),
        (make_boss_card_art("assets/images/boss_rooms/boss_room_6.webp", "assets/images/bosses/boss_first_hero.webp"), "隱藏真兇・初代勇者"),
    ]
    for i, (art_img, label) in enumerate(featured):
        cx0 = start_x + i * (card_w + gap)
        box = [cx0, card_y0, cx0 + card_w, card_y0 + card_h]
        paste_rounded_image(canvas, art_img, box, radius=14, outline=(240, 194, 82, 235), outline_w=2)
        # 底部文字暗帶
        bar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(bar).rounded_rectangle([cx0 + 2, card_y0 + card_h - 38, cx0 + card_w - 2, card_y0 + card_h - 2], radius=10, fill=(8, 10, 24, 215))
        canvas.alpha_composite(bar)
        draw = ImageDraw.Draw(canvas)
        draw_text_center(draw, cx0 + card_w // 2, card_y0 + card_h - 33, label, font_tc(19, "semibold"), (255, 240, 185, 255))

    # 6. 3 顆核心亮點膠囊
    pill_y = card_y0 + card_h + 18
    pills = ["6 大關 21 層純隨機迷宮", "14 首 SFC 8 聲道晶片配樂", "隱藏真結局 ＋ 二輪無雙"]
    pill_w = 310
    pill_gap = 20
    px_start = (W - (pill_w * 3 + pill_gap * 2)) // 2
    for i, txt in enumerate(pills):
        px0 = px_start + i * (pill_w + pill_gap)
        draw_rounded_card(canvas, [px0, pill_y, px0 + pill_w, pill_y + 46], radius=12, fill=(14, 34, 68, 235), outline=(92, 186, 255, 220), outline_w=2)
        draw = ImageDraw.Draw(canvas)
        draw_text_center(draw, px0 + pill_w // 2, pill_y + 9, txt, font_tc(21, "semibold"), (232, 246, 255, 255))

    # 7. 底部橘金 CTA 網址區（與暴龍機海報完全同級視覺識別，並留足底邊安全距！）
    cta_y0 = pill_y + 60
    cta_y1 = cta_y0 + 112
    draw_rounded_card(canvas, [54, cta_y0, W - 54, cta_y1], radius=20, fill=(230, 114, 22, 255), outline=(255, 220, 110, 255), outline_w=3)
    draw = ImageDraw.Draw(canvas)
    draw_text_center(draw, W // 2, cta_y0 + 10, "立即免費遊玩 ｜ 免下載 App、無廣告、存檔自動保留！", font_tc(25, "semibold"), (255, 252, 240, 255))
    draw_rounded_card(canvas, [145, cta_y0 + 52, W - 145, cta_y1 - 12], radius=24, fill=(12, 15, 32, 250), outline=(255, 214, 96, 180), outline_w=1)
    draw = ImageDraw.Draw(canvas)
    draw_text_center(draw, W // 2, cta_y0 + 58, "https://brave-justice.plqaz.workers.dev", font_tc(27, "semibold"), (255, 232, 115, 255))

    # 最底行：同作者其他作品預告（穩穩落於外金框內側）
    draw_text_center(draw, W // 2, cta_y1 + 16, "同作者免費復古網頁遊戲：《戰鬥暴龍機・網頁版》＆《模擬三國》DOS 模擬器", font_tc(19, "medium"), (204, 220, 255, 255))

    os.makedirs("release_assets", exist_ok=True)
    os.makedirs("assets/images/ui", exist_ok=True)
    rgb = canvas.convert("RGB")
    rgb.save("release_assets/ig_promo_poster.png", "PNG", optimize=True)
    rgb.save("assets/images/ui/ig_promo_poster.jpg", "JPEG", quality=88, optimize=True)
    rgb.save(os.path.join(ART_DIR, "brave_justice_ig_promo_poster.png"), "PNG", optimize=True)
    print("PNG:", os.path.getsize("release_assets/ig_promo_poster.png") // 1024, "KB")
    print("JPG:", os.path.getsize("assets/images/ui/ig_promo_poster.jpg") // 1024, "KB")


if __name__ == "__main__":
    build_poster()
