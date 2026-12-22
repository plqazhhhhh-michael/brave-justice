#!/usr/bin/env python3
"""Generate authentic SFC 16-bit (DQ V/VI × FF V/VI) art assets for Brave Justice
via the local `gemini-api` CLI (Nano Banana 3), then produce web-optimized copies
ready for both live serving and single-file standalone HTML bundling.

Idempotent: skips any raw image that already exists unless --force is passed.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import subprocess
import sys
import time
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "assets" / "images_raw"
OUT_DIR = ROOT / "assets" / "images"

# Unified SFC 16-bit (Dragon Quest V/VI × Final Fantasy V/VI) art direction
SFC_STYLE_SCENE = (
    "Authentic 16-bit Super Famicom (SNES / SFC) Japanese RPG pixel art illustration, "
    "inspired by Dragon Quest V, Dragon Quest VI, Final Fantasy V, and Final Fantasy VI. "
    "Rich painterly 16-bit pixel shading, refined pixel dithering, crisp readable silhouettes, "
    "vibrant yet moody retro fantasy color palette, authentic pixel-art textures, "
    "NO modern 3D rendering, NO smooth vector gradients, NO blurry airbrush, "
    "NO text, NO letters, NO UI frames, NO speech bubbles, NO watermarks."
)

SFC_STYLE_PORTRAIT = (
    "Authentic 16-bit Super Famicom (SNES / SFC) JRPG character bust portrait in crisp pixel art, "
    "combining Akira Toriyama Dragon Quest V/VI charming monster-fantasy character design with "
    "Kazuko Shibuya Final Fantasy VI detailed 16-bit pixel shading and color depth. "
    "Facing slightly three-quarter toward the viewer, centered upper-body / shoulders-up portrait, "
    "dramatic dark fantasy midnight-indigo magical backdrop with subtle pixel dithering so it blends cleanly "
    "inside a classic RPG status window. Crisp pixel clusters, strong silhouette, expressive eyes, "
    "NO border frame, NO text, NO letters, NO numbers, NO watermark, NO modern 3D or smooth anime airbrushing."
)

# ==============================================================================
# A. Title & Logo (3 assets)
# ==============================================================================
UI_ASSETS = [
    {
        "rel": "ui/title_bg_demon",
        "aspect": "2:3",
        "transparent": False,
        "out_size": (720, 1080),
        "format": "webp",
        "prompt": (
            f"{SFC_STYLE_SCENE} Vertical 2:3 RPG title screen key art. "
            "Top 35% is open dramatic deep indigo-violet and crimson-dusk starry pixel sky with glowing crescent blood-moon "
            "leaving clean breathing room for a game title logo at the top. "
            "Middle horizon shows a distant gleaming white-and-gold hypocritical human royal cathedral city on the far right, "
            "contrasted against a ruined dark gothic demon castle spire on the left. "
            "In the mid-left foreground on a jagged dark obsidian cliff stands the back-three-quarter silhouette of a young "
            "demon-lord heir with curved golden horns, a billowing crimson-purple tattered cape, and a glowing runed demon greatsword "
            "gazing defiantly toward the distant human capital, surrounded by floating blue-violet pixel wisps. "
            "Bottom 35% transitions into deep shadowed rocky darkness suitable for overlaying a classic RPG title menu."
        ),
    },
    {
        "rel": "ui/title_bg_true_end",
        "aspect": "2:3",
        "transparent": False,
        "out_size": (720, 1080),
        "format": "webp",
        "prompt": (
            f"{SFC_STYLE_SCENE} Vertical 2:3 RPG true-ending title screen key art, paying homage to Final Fantasy VI and Dragon Quest VI epilogues. "
            "Top 35% is a radiant azure blue pixel sky with warm golden sunlight beams and fluffy 16-bit cumulus clouds, "
            "leaving open space for a title logo. "
            "Middle landscape reveals a transformed peaceful demon realm bathed in daylight: rolling emerald green grasslands, "
            "blooming wildflowers, a restored harmonious town and distant shining castles under clear skies. "
            "On the left grassy cliff stands a heroic young horned demon-lord in a flowing red cloak looking peacefully over the bright valley, "
            "with glowing dandelion light motes drifting in the breeze. Bottom 35% has rich shaded emerald grass for overlaying a title menu."
        ),
    },
    {
        "rel": "ui/title_logo_brave_justice",
        "aspect": "16:9",
        "transparent": True,
        "out_size": (960, 540),
        "format": "png",
        "prompt": (
            "Authentic 16-bit Super Famicom (SNES / SFC) Japanese RPG video game title logo lettering reading exactly "
            "'Brave Justice' stacked cleanly on two centered lines ('Brave' on top, 'Justice' directly below). "
            "Direct homage to classic Dragon Quest logo typography: chunky, wide, rounded, bold playful POP fantasy lettering "
            "with thick deep-navy and black pixel-art 3D extruded bevel outline, crisp golden-white inner rim highlight, "
            "and fiery gold-to-amber-to-vermilion 16-bit metallic pixel gradient fill, accented with a subtle small pixel demon horn "
            "and gleaming star sparkle on the letters. Isolated cleanly on a completely transparent background, "
            "NO extra words, NO subtitle, NO Japanese/Chinese characters, NO background box."
        ),
    },
]

# ==============================================================================
# B. Demon Town Hub & 3 Interior Buildings (4 assets, 100% Demon World aesthetic)
# ==============================================================================
TOWN_ASSETS = [
    {
        "rel": "town/town_hub",
        "aspect": "2:3",
        "transparent": False,
        "out_size": (720, 1080),
        "format": "webp",
        "prompt": (
            f"{SFC_STYLE_SCENE} Vertical 2:3 panoramic town hub illustration of a 100% Demon & Monster fantasy stronghold "
            "(strictly NO human sunny village look). Upper 58% showcases the dramatic demon town under a deep violet night sky "
            "with a crimson moon and the ruined spires of the Old Demon King's Citadel rising in the far center background: "
            "on the left is the Shadow Tavern with horned lantern sign and warm amber-green windows; "
            "in the center is the Demon Forge black-market smithy with glowing magenta-orange furnace chimney sparks; "
            "on the right is the Dark Cathedral with gothic black-stone spires and glowing violet-blue stained glass; "
            "between them stands a swirling crimson expedition portal flanked by eerie cyan will-o'-the-wisp stone lanterns. "
            "Lower 42% is a dark gothic cobblestone town square in shadow, cleanly composed to sit behind RPG menu windows."
        ),
    },
    {
        "rel": "town/tavern_interior",
        "aspect": "2:3",
        "transparent": False,
        "out_size": (720, 1080),
        "format": "webp",
        "prompt": (
            f"{SFC_STYLE_SCENE} Vertical 2:3 interior scene of a cozy-yet-gritty 100% Demon Realm tavern ('Shadow Tavern'). "
            "Upper 58% shows rough black-stone walls, dark timber beams, tattered crimson demon battle banners, "
            "a wrought-iron demon-horn chandelier glowing with flickering amber flames, wooden ale barrels, "
            "and a dignified elderly red-horned demon bartender wiping a mug behind a sturdy counter. "
            "At side wooden tables sit three distinct demon patrons chatting cheerfully while raising mugs of glowing green potion-ale: "
            "a grizzled skeleton veteran, a one-eyed purple demon drinker, and a friendly translucent blue slime informant. "
            "Lower 42% fades into dark shadowed wooden tavern floorboards so RPG menus overlay cleanly at the bottom."
        ),
    },
    {
        "rel": "town/shop_interior",
        "aspect": "2:3",
        "transparent": False,
        "out_size": (720, 1080),
        "format": "webp",
        "prompt": (
            f"{SFC_STYLE_SCENE} Vertical 2:3 interior scene of a 100% Demon Realm blacksmith and black-market armory ('Demon Forge'). "
            "Upper 58% features a roaring purple-and-crimson demonic flame forge hearth in the center, glowing embers, "
            "a massive black iron anvil, racks along the stone walls neatly displaying cursed demon greatswords, horned battleaxes, "
            "spiked obsidian armor, gleaming captured human shields, and colorful glowing RPG potion bottles. "
            "A muscular horned demon blacksmith wearing a leather apron stands proudly holding a glowing forged hammer beside the anvil. "
            "Lower 42% is shadowed soot-darkened stone workshop floor for overlaying RPG shop windows cleanly."
        ),
    },
    {
        "rel": "town/church_interior",
        "aspect": "2:3",
        "transparent": False,
        "out_size": (720, 1080),
        "format": "webp",
        "prompt": (
            f"{SFC_STYLE_SCENE} Vertical 2:3 interior scene of a solemn, majestic 100% Demon Realm gothic cathedral ('Dark Cathedral'). "
            "Upper 58% depicts soaring gothic black-stone pointed arches, three tall stained-glass windows radiating mystical "
            "amethyst-purple and sapphire-blue arcane light, a grand obsidian Demon Deity statue behind a ceremonial stone altar, "
            "black candles floating mid-air with ghostly cyan-blue flames, and a serene horned Demon High Priest in ornate "
            "black-and-gold ceremonial robes standing at the altar. "
            "Lower 42% is a deeply shadowed stone aisle carpet so RPG church menu windows remain crisp and legible."
        ),
    },
]

# ==============================================================================
# C. All 27 Playable Demon Job Portraits (1:1, SFC DQ V/VI × FF V/VI bust art)
# ==============================================================================
PORTRAIT_SPECS = [
    # --- Protagonist 6 jobs ---
    ("demon_heir", "Young charismatic Demon Lord Heir protagonist, pale lavender-tinted skin, sharp determined crimson eyes, curved golden twin demon horns, windswept silver-violet hair, regal crimson-and-black high-collared cloak with gold clasp, holding the hilt of an ancestral dark blade."),
    ("demon_blade", "Fierce Demon Blade General (warrior protagonist promotion), heavy dark crimson and gunmetal spiky pauldrons with gold trim, glowing blazing red eyes, swept-back silver hair with prominent curved horns, resting a rune-etched obsidian greatsword across his shoulder."),
    ("abyssal_warlock", "Mystical Abyssal Warlock (mage protagonist promotion), ornate deep-indigo and amethyst hooded mantle adorned with gold celestial runes, twin golden horns piercing the hood, glowing cyan-violet eyes, floating arcane purple orbs around an ancient crooked demon staff."),
    ("destroyer_fiend", "Overwhelming Destroyer Fiend (advanced physical protagonist), battle-hardened demonic warlord with massive black-crimson bat wings flared behind shoulders, jagged blazing gold-tipped horns, glowing amber eyes, jagged obsidian plate armor crackling with scarlet aura."),
    ("void_archfiend", "Transcendent Void Archfiend (advanced magic protagonist), ethereal astral demon archmage wearing majestic midnight-blue and gold star-embroidered robes, luminous crystalline floating rune halo behind horned head, intense glowing violet-cyan eyes, cosmic arcane energy."),
    ("lord_of_demon_realm", "Ultimate hidden class 'Lord of the Demon Realm' (awakened true Demon King), breathtaking SFC final-form sovereign with radiant golden crown fused with majestic curved twin horns, dark imperial crimson-purple velvet mantle with gold filigree, tattered demon wings, dual crimson-and-azure aura of supreme justice and power."),

    # --- Tier 1 Ally Jobs (6) ---
    ("skeleton_soldier", "Classic charming SFC JRPG Skeleton Soldier ally, crisp ivory skull with glowing emerald-cyan pinprick eyes, dented iron viking-style helmet and weathered dark-steel pauldrons, clutching a notched bone-hilted broadsword and round iron shield."),
    ("goblin_rogue", "Cunning green-skinned Goblin Rogue ally in Dragon Quest style, long pointed ears, mischievous sharp grin, bright yellow eyes, dark leather bandana and brown thief scarf, holding twin wicked curved daggers with green venom glint."),
    ("imp", "Playful purple-skinned little Imp mage ally, cute-yet-fiery expression, bright golden eyes, small curved ivory horns, tiny bat wings behind shoulders, oversized tattered dark-violet wizard collar, conjuring a bright pixel fireball in one claw."),
    ("ghost_mage", "Mysterious floating Ghost Mage ally in classic FF/DQ style, translucent icy-blue spectral face peeking beneath a tall pointed tattered dark-blue wizard hat, glowing golden eyes inside shadow, holding a glowing pale-blue spirit lantern staff."),
    ("heal_slime", "Adorable iconic SFC Heal Slime ally inspired by classic Dragon Quest monsters, glossy translucent sky-blue teardrop gelatinous body with bright specular pixel highlights, cute wide round eyes and cheerful smile, wearing a tiny floating golden-mint healing halo and small white nurse-healer charm."),
    ("night_bat", "Agile Night Shadow Bat-Demon ally, sleek violet-indigo furred bat-folk scout with large expressive pointed bat ears, crimson eyes, leathery purple wing-cloak draped over shoulders, holding a small arcane demon war-drum and bone flute."),

    # --- Tier 2 Ally Jobs (6) ---
    ("armored_orc", "Stalwart Heavy Armored Orc vanguard ally, rugged olive-green skin, proud upward ivory tusks, fierce loyal orange eyes, thick riveted iron-and-bronze shoulder armor with horned iron helm, gripping a massive double-headed battleaxe."),
    ("shadow_wolf", "Sleek Shadow Demon Wolf assassin ally, fierce dark-slate and midnight-blue lupine beastman warrior, glowing amber-orange eyes, pointed wolf ears, ragged indigo ninja scarf billowing in wind, twin silver claw blades gleaming."),
    ("flame_fiend", "Blazing Flame Fiend pyromancer ally, crimson-skinned muscular demon mage with dramatic curved bull-like golden horns, wild fiery orange-yellow hair like living flames, dark volcanic sorcerer robes trimmed in gold, glowing magma sigils."),
    ("necromancer", "Sinister-yet-loyal Demon Necromancer ally, pale ash-blue complexion, glowing ice-cyan eyes beneath a tattered raven-black hooded cowl decorated with silver skull clasps, holding an ivory bone scepter wreathed in pale violet spirit fire."),
    ("alchemist_slime", "Regal Alchemist Slime King ally in classic Dragon Quest monster charm, plump shimmering emerald-teal translucent slime body wearing a tilted miniature golden crown and tiny brass goggles, bubbling colorful potion flasks floating beside it."),
    ("succubus", "Alluring gothic SFC JRPG Succubus ally, graceful pale rose-tinted skin, charming magenta eyes, sleek dark-plum hair, delicate curled dark horns and small crimson bat wings, ornate burgundy-and-gold velvet fantasy bodice (classy 16-bit JRPG style)."),

    # --- Tier 3 Standard Advanced Ally Jobs (6) ---
    ("gargoyle_warlord", "Imposing Gargoyle Warlord fortress knight ally, sculpted dark-granite stone skin with glowing amber cracks, fierce golden eyes, massive folded stone-and-steel winged armor with gold crest, heavy spiked obsidian tower shield."),
    ("crimson_reaper", "Deadly Crimson Reaper assassin ally, sleek dark-burgundy hooded cloak with tattered crimson scarf covering lower face, piercing scarlet eyes, silver hair strands, curved blood-red crescent scythe gleaming over shoulder."),
    ("archdemon", "Mighty Inferno Archdemon master mage ally, towering crimson-skinned greater demon with sweeping black-gold horns, blazing yellow eyes, tattered dark leather wings, opulent obsidian-and-gold archmage mantle wreathed in hellfire and lightning."),
    ("abyssal_lich", "Ancient Abyssal Lich arch-necromancer ally, regal skeletal visage crowned with a jagged black-iron diadem, intense glowing teal-green soul flames in eye sockets, ornate deep-purple and gold decayed royal robes, floating icy-blue grimoire."),
    ("abyssal_priest", "Reverent Abyssal High Priest healer ally, serene pale demon cleric with elegant white-gold curved horns, compassionate glowing ruby-gold eyes, lavish crimson-white-and-gold papal demon vestments with sacred dark chalice emblem."),
    ("nightmare_queen", "Majestic Nightmare Queen enchantress ally, aristocratic violet-tinted beauty with silver-lavender flowing hair, sparkling cyan eyes, ornate golden crescent-moon horn tiara, gossamer midnight-purple butterfly-demon wings and royal velvet gown."),

    # --- Tier 3 Hidden Hybrid Advanced Ally Jobs (3) ---
    ("demon_dragon_knight", "Legendary hidden hybrid 'Demon Dragon Knight' (Physical + Magic), heroic horned draconic demon knight wearing ornate crimson-and-gold dragon-scale plate armor inspired by FF Dragoons, glowing ice-blue eyes, jagged dragon-wing pauldrons, wielding a flaming dragon-fang greatsword."),
    ("netherworld_sage", "Legendary hidden hybrid 'Netherworld Sage' (Magic + Support), wise serene ancient demon arch-sage with long flowing silver beard and braided white hair, ornate twin ivory horns, sapphire-and-gold starlight robes, floating dual holy-dark luminous rune rings."),
    ("abyssal_paladin", "Legendary hidden hybrid 'Abyssal Paladin' (Physical + Support), noble imposing dark-holy demon knight in gleaming obsidian-and-gold inlaid cathedral plate armor, proud golden horns framing a radiant visorless helm crest, holding a sacred crimson-gold warhammer and holy shield."),
]


def run_gemini_image(prompt: str, raw_path: Path, aspect: str, transparent: bool) -> tuple[bool, str]:
    raw_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "gemini-api", "image", prompt,
        "-m", "gemini-nano-banana-3",
        "--aspect-ratio", aspect,
        "--image-size", "1K",
        "--output-mime-type", "image/png",
        "--background", "transparent" if transparent else "opaque",
        "--out", str(raw_path),
    ]
    last_err = ""
    for attempt in range(1, 4):
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
            if res.returncode == 0 and raw_path.exists() and raw_path.stat().st_size > 8000:
                return True, res.stdout.strip()
            last_err = (res.stderr or res.stdout).strip()
        except Exception as exc:
            last_err = str(exc)
        if attempt < 3:
            time.sleep(3 * attempt)
    return False, f"Failed after 3 attempts: {last_err}"


def optimize_asset(raw_path: Path, out_path: Path, target_size: tuple[int, int], fmt: str, trim_alpha: bool = False) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(raw_path) as img:
        if fmt == "png":
            img = img.convert("RGBA")
            if trim_alpha:
                bbox = img.getbbox()
                if bbox:
                    img = img.crop(bbox)
                # Fit neatly within target_size keeping aspect ratio
                img.thumbnail(target_size, Image.Resampling.LANCZOS)
            else:
                img = img.resize(target_size, Image.Resampling.LANCZOS)
            img.save(out_path, format="PNG", optimize=True)
        else:
            img = img.convert("RGB")
            # Center-crop to exact target aspect ratio before resize
            tw, th = target_size
            target_ratio = tw / th
            iw, ih = img.size
            cur_ratio = iw / ih
            if abs(cur_ratio - target_ratio) > 0.01:
                if cur_ratio > target_ratio:
                    new_w = int(ih * target_ratio)
                    x0 = (iw - new_w) // 2
                    img = img.crop((x0, 0, x0 + new_w, ih))
                else:
                    new_h = int(iw / target_ratio)
                    y0 = (ih - new_h) // 2
                    img = img.crop((0, y0, iw, y0 + new_h))
            img = img.resize(target_size, Image.Resampling.LANCZOS)
            img.save(out_path, format="WEBP", quality=88, method=6)


def build_jobs(group: str, only_ids: set[str] | None) -> list[dict]:
    all_jobs: list[dict] = []
    if group in ("all", "scenes", "ui"):
        for item in UI_ASSETS:
            all_jobs.append({
                "id": item["rel"].split("/")[-1],
                "rel": item["rel"],
                "aspect": item["aspect"],
                "transparent": item["transparent"],
                "out_size": item["out_size"],
                "format": item["format"],
                "trim_alpha": item["transparent"],
                "prompt": item["prompt"],
            })
    if group in ("all", "scenes", "town"):
        for item in TOWN_ASSETS:
            all_jobs.append({
                "id": item["rel"].split("/")[-1],
                "rel": item["rel"],
                "aspect": item["aspect"],
                "transparent": False,
                "out_size": item["out_size"],
                "format": item["format"],
                "trim_alpha": False,
                "prompt": item["prompt"],
            })
    if group in ("all", "portraits"):
        for job_id, desc in PORTRAIT_SPECS:
            all_jobs.append({
                "id": job_id,
                "rel": f"portraits/{job_id}",
                "aspect": "1:1",
                "transparent": False,
                "out_size": (256, 256),
                "format": "webp",
                "trim_alpha": False,
                "prompt": f"{SFC_STYLE_PORTRAIT} Character: {desc}",
            })
    if only_ids:
        all_jobs = [j for j in all_jobs if j["id"] in only_ids]
    return all_jobs


def process_job(job: dict, force: bool) -> tuple[str, bool, str]:
    raw_path = RAW_DIR / f"{job['rel']}.png"
    ext = "png" if job["format"] == "png" else "webp"
    out_path = OUT_DIR / f"{job['rel']}.{ext}"

    if not force and raw_path.exists() and raw_path.stat().st_size > 8000:
        optimize_asset(raw_path, out_path, job["out_size"], job["format"], job["trim_alpha"])
        return job["rel"], True, f"CACHED -> {out_path.name} ({out_path.stat().st_size // 1024}KB)"

    ok, msg = run_gemini_image(job["prompt"], raw_path, job["aspect"], job["transparent"])
    if not ok:
        return job["rel"], False, msg
    optimize_asset(raw_path, out_path, job["out_size"], job["format"], job["trim_alpha"])
    return job["rel"], True, f"GENERATED -> {out_path.name} ({out_path.stat().st_size // 1024}KB)"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--group", choices=["all", "scenes", "ui", "town", "portraits"], default="all")
    parser.add_argument("--ids", nargs="*", help="Specific asset IDs to generate or regenerate")
    parser.add_argument("--force", action="store_true", help="Regenerate even if raw PNG exists")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()

    jobs = build_jobs(args.group, set(args.ids) if args.ids else None)
    if not jobs:
        print("No matching jobs.", file=sys.stderr)
        sys.exit(2)

    print(f"Running {len(jobs)} SFC 16-bit art jobs (workers={args.workers}, force={args.force})...")
    failures: list[tuple[str, str]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futs = [pool.submit(process_job, j, args.force) for j in jobs]
        for fut in concurrent.futures.as_completed(futs):
            rel, ok, msg = fut.result()
            print(f"[{'OK' if ok else 'FAIL'}] {rel}: {msg[:180]}")
            if not ok:
                failures.append((rel, msg))

    if failures:
        print(f"\nCompleted with {len(failures)} failures:", file=sys.stderr)
        for rel, msg in failures:
            print(f"  - {rel}: {msg}", file=sys.stderr)
        sys.exit(1)
    print(f"\nAll {len(jobs)} SFC 16-bit assets generated and optimized!")


if __name__ == "__main__":
    main()
