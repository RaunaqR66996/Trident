"""
PROJECT TRIDENT — BLUE SHIP SYNC LLC
Automated 1080p Engineering Demonstration Video Generator (Stage 01 -> Stage 05.0)

Generates demo/PROJECT_TRIDENT_DEMO.mp4 (1920x1080, 24 fps, 72s, 1728 frames)
and saves mid-chapter PNG verification keyframes to the artifacts scratch folder.
"""

from __future__ import annotations

import math
import os
import time
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# ---------------------------------------------------------------------------
# Output Paths & Video Parameters
# ---------------------------------------------------------------------------
REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_VIDEO = REPO_ROOT / "demo" / "PROJECT_TRIDENT_DEMO.mp4"
KEYFRAME_DIR = Path(
    r"C:\Users\Raunaq\.gemini\antigravity\brain\c12c3af3-c912-4b64-be2e-9ef825f95c9d\scratch\demo_keyframes"
)

WIDTH = 1920
HEIGHT = 1080
FPS = 24
TRANSITION_FRAMES = 12  # 0.5s crossfade between chapters

CHAPTERS = [
    ("ch01", "01 Overview", "Executive Blueprint & Scope", 8.0),
    ("ch02", "02 Structure", "Phase 01 Structural Architecture", 9.0),
    ("ch03", "03 Nav + GPU", "Single-Lane Navigation & GPU Engine", 9.0),
    ("ch04", "04 Equipment", "Parametric Racks, AMRs & Stations", 10.0),
    ("ch05", "05 Remediate", "Stage 04.6-04.7 Remediation & Register", 10.0),
    ("ch06", "06 Studio UI", "Stage 04.8.1 Unified Right Inspector", 8.0),
    ("ch07", "07 Zoning", "Stage 05.0 Master Facility Zoning", 11.0),
    ("ch08", "08 Verified", "Verification Scorecard & Next Steps", 7.0),
]

# ---------------------------------------------------------------------------
# Palette & Typography
# ---------------------------------------------------------------------------
BG_DARK = (11, 18, 32)         # #0B1220
BG_GRID = (19, 30, 52)         # #131E34
CARD_BG = (17, 27, 46)         # #111B2E
CARD_ALT = (22, 34, 58)        # #16223A
BORDER = (36, 52, 82)          # #243452
BORDER_BRIGHT = (56, 82, 126)
CYAN = (56, 189, 248)          # #38BDF8
CYAN_DIM = (14, 116, 144)
EMERALD = (16, 185, 129)       # #10B981
EMERALD_DIM = (6, 95, 70)
AMBER = (245, 158, 11)         # #F59E0B
ROSE = (244, 63, 94)           # #F43F5E
VIOLET = (167, 139, 250)       # #A78BFA
TEXT_PRIMARY = (248, 250, 252) # #F8FAFC
TEXT_SECOND = (203, 213, 225)  # #CBD5E1
TEXT_MUTED = (148, 163, 184)   # #94A3B8


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


FONT_BOLD_PATH = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_REG_PATH = r"C:\Windows\Fonts\segoeui.ttf"
FONT_MONO_PATH = r"C:\Windows\Fonts\consolab.ttf"

F_HERO = load_font(FONT_BOLD_PATH, 62)
F_TITLE = load_font(FONT_BOLD_PATH, 38)
F_H2 = load_font(FONT_BOLD_PATH, 26)
F_H3 = load_font(FONT_BOLD_PATH, 21)
F_BODY = load_font(FONT_REG_PATH, 19)
F_SMALL = load_font(FONT_REG_PATH, 16)
F_TINY = load_font(FONT_REG_PATH, 14)
F_KPI = load_font(FONT_MONO_PATH, 34)
F_KPI_SM = load_font(FONT_MONO_PATH, 28)
F_MONO_LG = load_font(FONT_MONO_PATH, 22)
F_MONO = load_font(FONT_MONO_PATH, 18)
F_MONO_SM = load_font(FONT_MONO_PATH, 15)
F_MONO_XS = load_font(FONT_MONO_PATH, 13)


def hex_to_rgb(h: str) -> Tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def blend_rgb(c1: Tuple[int, int, int], c2: Tuple[int, int, int], t: float) -> Tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t),
    )


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def draw_rounded_panel(
    draw: ImageDraw.ImageDraw,
    box: Tuple[int, int, int, int],
    fill: Tuple[int, int, int] = CARD_BG,
    outline: Tuple[int, int, int] = BORDER,
    radius: int = 14,
    width: int = 2,
    accent_top: Tuple[int, int, int] | None = None,
) -> None:
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)
    if accent_top is not None:
        x0, y0, x1, _ = box
        draw.line([(x0 + radius, y0 + 1), (x1 - radius, y0 + 1)], fill=accent_top, width=4)


def draw_badge(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    text: str,
    fg: Tuple[int, int, int],
    bg: Tuple[int, int, int],
    border: Tuple[int, int, int] | None = None,
    font: ImageFont.FreeTypeFont = F_MONO_SM,
    pad_x: int = 14,
    pad_y: int = 6,
) -> int:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    w = tw + pad_x * 2
    h = th + pad_y * 2 + 2
    draw.rounded_rectangle(
        (x, y, x + w, y + h),
        radius=h // 2,
        fill=bg,
        outline=border or fg,
        width=1,
    )
    draw.text((x + pad_x, y + pad_y - 1), text, font=font, fill=fg)
    return w


def draw_wrapped_text(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    max_w: int,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: Tuple[int, int, int],
    line_gap: int = 6,
) -> int:
    words = text.split(" ")
    lines: List[str] = []
    cur = ""
    for word in words:
        candidate = word if not cur else f"{cur} {word}"
        bw = draw.textbbox((0, 0), candidate, font=font)[2]
        if bw <= max_w:
            cur = candidate
        else:
            if cur:
                lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)

    cur_y = y
    for line in lines:
        draw.text((x, cur_y), line, font=font, fill=fill)
        bh = draw.textbbox((0, 0), line, font=font)[3]
        cur_y += max(18, bh) + line_gap
    return cur_y


def create_blueprint_backdrop(stage_tag: str, heading: str, subheading: str) -> Image.Image:
    """Creates a clean static blueprint backdrop with top header band for a chapter."""
    img = Image.new("RGB", (WIDTH, HEIGHT), BG_DARK)
    draw = ImageDraw.Draw(img)

    # Architectural gridlines
    for gx in range(0, WIDTH, 48):
        col = (16, 26, 46) if gx % 192 != 0 else (22, 36, 62)
        draw.line([(gx, 76), (gx, HEIGHT - 76)], fill=col, width=1)
    for gy in range(76, HEIGHT - 76, 48):
        col = (16, 26, 46) if (gy - 76) % 192 != 0 else (22, 36, 62)
        draw.line([(0, gy), (WIDTH, gy)], fill=col, width=1)

    # Top persistent header strip
    draw.rectangle((0, 0, WIDTH, 74), fill=(9, 15, 27))
    draw.line([(0, 74), (WIDTH, 74)], fill=BORDER_BRIGHT, width=2)

    # Trident monogram mark
    draw.rounded_rectangle((36, 16, 78, 58), radius=8, fill=(14, 42, 72), outline=CYAN, width=2)
    draw.line([(57, 24), (57, 50)], fill=CYAN, width=3)
    draw.line([(45, 29), (45, 39), (57, 43), (69, 39), (69, 29)], fill=CYAN, width=2)

    draw.text((94, 15), "PROJECT TRIDENT", font=F_H3, fill=TEXT_PRIMARY)
    draw.text((94, 42), "BLUE SHIP SYNC LLC · 3-LEVEL AUTOMATED FULFILLMENT FACILITY", font=F_MONO_XS, fill=TEXT_MUTED)

    # Right stage badge
    bw = draw.textbbox((0, 0), stage_tag, font=F_MONO_SM)[2] + 30
    draw_badge(
        draw,
        WIDTH - 40 - bw,
        21,
        stage_tag,
        fg=CYAN,
        bg=(14, 40, 68),
        border=CYAN_DIM,
        font=F_MONO_SM,
    )

    # Chapter heading strip
    draw.text((48, 92), heading, font=F_TITLE, fill=TEXT_PRIMARY)
    draw.text((48, 138), subheading, font=F_BODY, fill=TEXT_MUTED)
    draw.line([(48, 172), (WIDTH - 48, 172)], fill=BORDER, width=2)
    return img


def stamp_timeline_footer(
    img: Image.Image, chapter_idx: int, global_sec: float, total_sec: float
) -> Image.Image:
    """Draws the bottom persistent 8-chapter progress bar and timecode."""
    draw = ImageDraw.Draw(img)
    y_top = HEIGHT - 70
    draw.rectangle((0, y_top, WIDTH, HEIGHT), fill=(9, 15, 27))
    draw.line([(0, y_top), (WIDTH, y_top)], fill=BORDER_BRIGHT, width=2)

    margin_x = 48
    bar_w = WIDTH - margin_x * 2 - 170
    seg_gap = 8
    seg_w = (bar_w - seg_gap * (len(CHAPTERS) - 1)) / len(CHAPTERS)

    cum_t = 0.0
    for idx, (_, short_label, _, dur) in enumerate(CHAPTERS):
        sx0 = int(margin_x + idx * (seg_w + seg_gap))
        sx1 = int(sx0 + seg_w)
        # Segment progress track
        draw.rounded_rectangle((sx0, y_top + 14, sx1, y_top + 24), radius=4, fill=(24, 37, 62))
        if global_sec >= cum_t + dur:
            fill_pct = 1.0
        elif global_sec > cum_t:
            fill_pct = (global_sec - cum_t) / dur
        else:
            fill_pct = 0.0
        if fill_pct > 0:
            fx1 = max(sx0 + 6, int(sx0 + (sx1 - sx0) * fill_pct))
            col = EMERALD if idx < chapter_idx else CYAN
            draw.rounded_rectangle((sx0, y_top + 14, fx1, y_top + 24), radius=4, fill=col)
        label_col = TEXT_PRIMARY if idx == chapter_idx else (EMERALD if idx < chapter_idx else TEXT_MUTED)
        draw.text((sx0 + 2, y_top + 32), short_label, font=F_MONO_XS, fill=label_col)
        cum_t += dur

    # Timecode right side
    tc = f"{int(global_sec // 60):02d}:{int(global_sec % 60):02d} / {int(total_sec // 60):02d}:{int(total_sec % 60):02d}"
    draw.text((WIDTH - margin_x - 142, y_top + 20), tc, font=F_MONO, fill=CYAN)
    return img


# ---------------------------------------------------------------------------
# 3D Isometric Projection Helpers (Chapters 1 & 2)
# ---------------------------------------------------------------------------
def iso_project(
    x: float,
    y: float,
    z: float,
    yaw_rad: float,
    pitch_rad: float,
    cx: float,
    cy: float,
    scale: float,
) -> Tuple[int, int]:
    """Projects centered building coordinates (ft) into screen pixels."""
    ca, sa = math.cos(yaw_rad), math.sin(yaw_rad)
    cp, sp = math.cos(pitch_rad), math.sin(pitch_rad)
    rx = x * ca - z * sa
    rz = x * sa + z * ca
    ry = y * cp - rz * sp
    return int(cx + rx * scale), int(cy - ry * scale)


def draw_iso_box_wire(
    draw: ImageDraw.ImageDraw,
    min_pt: Tuple[float, float, float],
    max_pt: Tuple[float, float, float],
    yaw: float,
    pitch: float,
    cx: float,
    cy: float,
    scale: float,
    outline: Tuple[int, int, int],
    fill_top: Tuple[int, int, int] | None = None,
    width: int = 2,
) -> None:
    x0, y0, z0 = min_pt
    x1, y1, z1 = max_pt
    corners = [
        (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1),
        (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1),
    ]
    pts = [iso_project(px, py, pz, yaw, pitch, cx, cy, scale) for px, py, pz in corners]
    if fill_top is not None:
        draw.polygon([pts[4], pts[5], pts[6], pts[7]], fill=fill_top)
    edges = [
        (0, 1), (1, 2), (2, 3), (3, 0),
        (4, 5), (5, 6), (6, 7), (7, 4),
        (0, 4), (1, 5), (2, 6), (3, 7),
    ]
    for a, b in edges:
        draw.line([pts[a], pts[b]], fill=outline, width=width)


# ---------------------------------------------------------------------------
# Stage 05.0 Exact Zoning Definitions (from src/zoning/facilityZoningDefaults.ts)
# ---------------------------------------------------------------------------
ZONE_COLORS: Dict[str, Tuple[str, Tuple[int, int, int], Tuple[int, int, int]]] = {
    "automated_rack_storage": ("ARS", hex_to_rgb("#bbf7d0"), hex_to_rgb("#15803d")),
    "induction_stations": ("IND", hex_to_rgb("#fed7aa"), hex_to_rgb("#c2410c")),
    "outbound_picking_stations": ("PCK", hex_to_rgb("#bae6fd"), hex_to_rgb("#0369a1")),
    "packing_consolidation": ("PAK", hex_to_rgb("#a5f3fc"), hex_to_rgb("#0e7490")),
    "internal_robot_highways": ("IHW", hex_to_rgb("#93c5fd"), hex_to_rgb("#1d4ed8")),
    "external_robot_highways": ("EHW", hex_to_rgb("#bfdbfe"), hex_to_rgb("#2563eb")),
    "inbound_staging": ("IST", hex_to_rgb("#fde68a"), hex_to_rgb("#b45309")),
    "outbound_staging": ("OST", hex_to_rgb("#c7d2fe"), hex_to_rgb("#4338ca")),
    "bulk_reserve_storage": ("BLK", hex_to_rgb("#d9f99d"), hex_to_rgb("#4d7c0f")),
    "vertical_transportation": ("VRC", hex_to_rgb("#ddd6fe"), hex_to_rgb("#6d28d9")),
    "charging_infrastructure": ("CHG", hex_to_rgb("#fef08a"), hex_to_rgb("#a16207")),
    "maintenance_recovery": ("MNT", hex_to_rgb("#cbd5e1"), hex_to_rgb("#334155")),
    "inventory_exception": ("EXC", hex_to_rgb("#fbcfe8"), hex_to_rgb("#be185d")),
    "office_employee_facilities": ("OFC", hex_to_rgb("#e2e8f0"), hex_to_rgb("#475569")),
    "pedestrian_circulation": ("PED", hex_to_rgb("#fecdd3"), hex_to_rgb("#be123c")),
    "building_services": ("SRV", hex_to_rgb("#e5e7eb"), hex_to_rgb("#374151")),
    "inbound_dock_doors": ("IDK", hex_to_rgb("#fdba74"), hex_to_rgb("#9a3412")),
    "outbound_dock_doors": ("ODK", hex_to_rgb("#fca5a5"), hex_to_rgb("#991b1b")),
    "truck_loading_unloading": ("TRK", hex_to_rgb("#fed7d7"), hex_to_rgb("#b91c1c")),
}


def build_core_zones() -> List[Tuple[str, str, int, int, int, int]]:
    return [
        ("pedestrian_circulation", "PED-W", 0, 100, 20, 400),
        ("bulk_reserve_storage", "BLK", 20, 100, 100, 300),
        ("maintenance_recovery", "MNT-SW", 20, 300, 100, 400),
        ("external_robot_highways", "EHW-N", 100, 100, 980, 115),
        ("external_robot_highways", "EHW-S", 100, 385, 980, 400),
        ("external_robot_highways", "EHW-E", 980, 100, 1000, 400),
        ("internal_robot_highways", "IHW-MID", 100, 240, 980, 260),
        ("internal_robot_highways", "IHW-N", 490, 115, 510, 240),
        ("internal_robot_highways", "IHW-S", 490, 260, 510, 385),
        ("vertical_transportation", "VRC M13", 220, 115, 280, 240),
        ("vertical_transportation", "VRC M18", 720, 115, 780, 240),
        ("vertical_transportation", "VRC M33", 220, 260, 280, 385),
        ("vertical_transportation", "VRC M38", 720, 260, 780, 385),
        ("automated_rack_storage", "ARS NW1", 100, 115, 220, 240),
        ("automated_rack_storage", "ARS NW2", 280, 115, 490, 240),
        ("automated_rack_storage", "ARS NE1", 510, 115, 720, 240),
        ("automated_rack_storage", "ARS NE2", 780, 115, 980, 240),
        ("automated_rack_storage", "ARS SW1", 100, 260, 220, 385),
        ("automated_rack_storage", "ARS SW2", 280, 260, 490, 385),
        ("automated_rack_storage", "ARS SE1", 510, 260, 720, 385),
        ("automated_rack_storage", "ARS SE2", 780, 260, 980, 385),
    ]


FLOOR_ZONES: Dict[str, List[Tuple[str, str, int, int, int, int]]] = {
    "L00": [
        ("building_services", "SRV", 0, 0, 100, 45),
        ("office_employee_facilities", "OFC", 0, 45, 100, 100),
        ("inbound_dock_doors", "INBOUND DOCKS", 100, 0, 900, 20),
        ("truck_loading_unloading", "INBOUND APRON", 100, 20, 900, 45),
        ("inbound_staging", "IST-N", 100, 45, 300, 100),
        ("induction_stations", "L00 PALLET INDUCTION", 300, 45, 700, 100),
        ("inventory_exception", "EXC-N", 700, 45, 900, 100),
        ("charging_infrastructure", "CHG-NE", 900, 0, 1000, 100),
        *build_core_zones(),
        ("charging_infrastructure", "CHG-SW", 0, 400, 100, 475),
        ("pedestrian_circulation", "PED-SW", 0, 475, 100, 500),
        ("outbound_picking_stations", "L00 PALLET OUTBOUND", 100, 400, 500, 455),
        ("packing_consolidation", "PAK-S", 500, 400, 700, 455),
        ("outbound_staging", "OST-S", 700, 400, 900, 455),
        ("truck_loading_unloading", "OUTBOUND APRON", 100, 455, 900, 480),
        ("outbound_dock_doors", "OUTBOUND DOCKS", 100, 480, 900, 500),
        ("maintenance_recovery", "MNT-SE", 900, 400, 1000, 500),
    ],
    "L01": [
        ("building_services", "SRV", 0, 0, 100, 45),
        ("office_employee_facilities", "OFC", 0, 45, 100, 100),
        ("pedestrian_circulation", "NORTH PED CATWALK", 100, 0, 900, 20),
        ("inbound_staging", "IST-N", 100, 20, 250, 100),
        ("induction_stations", "L01 CASE INDUCTION", 250, 20, 750, 100),
        ("inventory_exception", "EXC-N", 750, 20, 900, 100),
        ("charging_infrastructure", "CHG-NE", 900, 0, 1000, 100),
        *build_core_zones(),
        ("charging_infrastructure", "CHG-SW", 0, 400, 100, 480),
        ("pedestrian_circulation", "PED-SW", 0, 480, 100, 500),
        ("outbound_picking_stations", "L01 CASE PICKING", 100, 400, 500, 480),
        ("packing_consolidation", "MIXED PALLET", 500, 400, 700, 480),
        ("outbound_staging", "OST-S", 700, 400, 900, 480),
        ("pedestrian_circulation", "SOUTH PED EGRESS", 100, 480, 900, 500),
        ("maintenance_recovery", "MNT-SE", 900, 400, 1000, 500),
    ],
    "L02": [
        ("building_services", "SRV", 0, 0, 100, 45),
        ("office_employee_facilities", "OFC", 0, 45, 100, 100),
        ("pedestrian_circulation", "NORTH PED CATWALK", 100, 0, 900, 20),
        ("inbound_staging", "IST-N", 100, 20, 250, 100),
        ("induction_stations", "L02 EACH INDUCTION", 250, 20, 750, 100),
        ("inventory_exception", "EXC-N", 750, 20, 900, 100),
        ("charging_infrastructure", "CHG-NE", 900, 0, 1000, 100),
        *build_core_zones(),
        ("charging_infrastructure", "CHG-SW", 0, 400, 100, 480),
        ("pedestrian_circulation", "PED-SW", 0, 480, 100, 500),
        ("outbound_picking_stations", "L02 EACH PICK", 100, 400, 450, 480),
        ("packing_consolidation", "AUTO-BAG PACKOUT", 450, 400, 750, 480),
        ("outbound_staging", "OST-S", 750, 400, 900, 480),
        ("pedestrian_circulation", "SOUTH PED EGRESS", 100, 480, 900, 500),
        ("maintenance_recovery", "MNT-SE", 900, 400, 1000, 500),
    ],
}


# ---------------------------------------------------------------------------
# Chapter Renderers
# ---------------------------------------------------------------------------
def build_ch01_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "PHASE 01 -> PHASE 02 · STAGES 01–05.0",
        "PROJECT TRIDENT — Master Engineering Plan Demonstration",
        "Blue Ship Sync LLC · 1,000 × 500 ft Three-Level Automated Fulfillment Architecture",
    )
    draw = ImageDraw.Draw(base)
    draw_rounded_panel(draw, (1010, 200, 1872, 976), fill=(13, 21, 38), outline=BORDER_BRIGHT, accent_top=CYAN)
    draw.text((1040, 222), "3D STRUCTURAL & VRC WIREFRAME PROJECTION", font=F_MONO_SM, fill=CYAN)
    draw.text((1040, 248), "1,000 ft E-W × 500 ft N-S × 72 ft Columns · 3 Levels · 4 VRC Shafts", font=F_SMALL, fill=TEXT_MUTED)
    return base


def render_ch01(base: Image.Image, p: float) -> Image.Image:
    img = base.copy()
    draw = ImageDraw.Draw(img)

    # Left Hero + 4 KPI Tiles with staggered fade-in
    kpis = [
        ("GROSS FACILITY AREA", "1,500,000 sq ft", "500,000 sq ft per floor × 3 operational levels", CYAN),
        ("STRUCTURAL FRAMEWORK", "66 Cols / 50 Bays", "100 × 100 ft column grid (M01–M50) + 4 VRC shafts", EMERALD),
        ("FLEET & EQUIPMENT", "216 AMRs · 34 Stations", "11,022 zoned rack positions + 32 Chargers + 6 Maint bays", AMBER),
        ("ENGINEERING STATUS", "15/15 Suites · 65/65", "Stage 01 through Stage 05.0 verified (TypeScript + Vite build)", VIOLET),
    ]

    hero_t = ease_out_cubic(min(1.0, p / 0.25))
    draw.text((52, 208), "FROM CONCRETE SLAB", font=F_HERO, fill=blend_rgb(BG_DARK, TEXT_PRIMARY, hero_t))
    draw.text((52, 278), "TO ZONED WAREHOUSE", font=F_HERO, fill=blend_rgb(BG_DARK, CYAN, hero_t))
    draw_wrapped_text(
        draw,
        52,
        362,
        900,
        "Interactive 3D structural, navigation, AMR, station, compatibility remediation, and master operational zoning showcase for Blue Ship Sync LLC.",
        F_BODY,
        blend_rgb(BG_DARK, TEXT_SECOND, hero_t),
    )

    for idx, (lbl, val, desc, col) in enumerate(kpis):
        st = ease_out_cubic(max(0.0, (p - 0.08 * idx) / 0.22))
        col_i = idx % 2
        row_i = idx // 2
        x0 = 52 + col_i * 462
        y0 = 466 + row_i * 236
        x1 = x0 + 440
        y1 = y0 + 214
        draw_rounded_panel(draw, (x0, y0, x1, y1), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=col)
        draw.text((x0 + 26, y0 + 24), lbl, font=F_MONO_SM, fill=blend_rgb(CARD_BG, TEXT_MUTED, st))
        val_font = F_KPI if draw.textbbox((0, 0), val, font=F_KPI)[2] <= 388 else F_KPI_SM
        draw.text((x0 + 26, y0 + 66), val, font=val_font, fill=blend_rgb(CARD_BG, col, st))
        draw_wrapped_text(draw, x0 + 26, y0 + 128, 388, desc, F_SMALL, blend_rgb(CARD_BG, TEXT_SECOND, st))

    # Animated 3D isometric 3-level wireframe on right panel
    yaw = 0.58 + p * 0.45
    pitch = 0.44
    cx, cy, sc = 1410, 620, 0.54

    # 3 Slabs (scaled Z/Y visual separation: 0, 110, 220 in visual ft)
    levels = [
        ("L00 (+0 ft) PALLET", 0.0, (20, 62, 54), EMERALD),
        ("L01 (+27 ft) CASE", 110.0, (18, 52, 82), CYAN),
        ("L02 (+54 ft) EACH", 220.0, (56, 36, 92), VIOLET),
    ]
    for label, yy, fill_c, edge_c in levels:
        draw_iso_box_wire(
            draw, (-500, yy - 3, -250), (500, yy + 3, 250), yaw, pitch, cx, cy, sc, outline=edge_c, fill_top=fill_c, width=2
        )

    # 66 Columns (11 x 6 grid across -500..500, -250..250)
    col_top_vis = 290.0
    for ix in range(11):
        px = -500.0 + ix * 100.0
        for iz in range(6):
            pz = -250.0 + iz * 100.0
            p0 = iso_project(px, 0.0, pz, yaw, pitch, cx, cy, sc)
            p1 = iso_project(px, col_top_vis, pz, yaw, pitch, cx, cy, sc)
            draw.line([p0, p1], fill=(100, 132, 175), width=2)

    # 4 Reserved VRC Shafts (M13, M18, M33, M38)
    for sx, sz in [(-250, -100), (250, -100), (-250, 100), (250, 100)]:
        draw_iso_box_wire(
            draw, (sx - 12, 0.0, sz - 12), (sx + 12, 235.0, sz + 12), yaw, pitch, cx, cy, sc, outline=AMBER, width=2
        )

    # Clean non-overlapping level callouts aligned in right gutter
    for idx_l, (label, yy, _, edge_c) in enumerate(levels):
        anchor = iso_project(500, yy, -180, yaw, pitch, cx, cy, sc)
        tag_y = 690 - idx_l * 76
        tag_x = 1666
        draw.line([anchor, (tag_x - 8, tag_y + 13)], fill=edge_c, width=1)
        draw_badge(draw, tag_x, tag_y, label, edge_c, (11, 18, 32), border=edge_c, font=F_MONO_XS, pad_x=10, pad_y=4)

    draw_badge(draw, 1040, 916, "ACTIVE VIEW: 3D FACILITY WIREFRAME", CYAN, (14, 42, 72), font=F_MONO_XS)
    draw_badge(draw, 1410, 916, "AMBER CORES: 4 VRC SHAFTS", AMBER, (64, 38, 12), font=F_MONO_XS)
    return img


# ---------------------------------------------------------------------------
# Chapter 2 — Phase 01 Structural Architecture (Stages 01–02.3)
# ---------------------------------------------------------------------------
def build_ch02_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "PHASE 01 · STAGES 01–02.3",
        "Phase 01: Structural Grid, Framing Options & Floor Explorer",
        "66 Steel Columns · 50 Bays/Floor (100 × 100 ft) · 3 Elevated Framing Concepts · Composite Slabs",
    )
    draw = ImageDraw.Draw(base)
    draw_rounded_panel(draw, (48, 198, 930, 976), fill=(13, 21, 38), outline=BORDER_BRIGHT, accent_top=CYAN)
    draw.text((76, 222), "EXPLODED THREE-LEVEL STRUCTURAL ELEVATION", font=F_MONO_SM, fill=CYAN)
    draw.text((76, 248), "Datum L00 (+0 ft) · L01 (+27 ft FFE) · L02 (+54 ft FFE) · Column Top (+72 ft)", font=F_SMALL, fill=TEXT_MUTED)

    # Right 3 Framing System Comparison Cards + Composite Slab & Explorer Summary
    cards = [
        (
            "DSG · Conventional Deep Steel Girders",
            "Built-up Plate Girder (Placeholder) · Fast erection & shallow profile",
            "MEP Pass-Through: Moderate (web penetrations required)",
            CYAN,
        ),
        (
            "LST · Long-Span Steel Trusses",
            "Open-Web Warren Truss · Optimal strength-to-weight on 100 ft spans",
            "MEP Pass-Through: High (interstitial open-web routing)",
            EMERALD,
        ),
        (
            "HSC · Hybrid Steel-Concrete Framing",
            "Precast Concrete Stem + Steel Cap · High AMR vibration damping",
            "MEP Pass-Through: Low–Moderate (routed below soffit)",
            AMBER,
        ),
    ]
    for i, (title, sub1, sub2, col) in enumerate(cards):
        y0 = 198 + i * 184
        draw_rounded_panel(draw, (966, y0, 1872, y0 + 166), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=col)
        draw.text((996, y0 + 24), title, font=F_H2, fill=TEXT_PRIMARY)
        draw.text((996, y0 + 70), sub1, font=F_BODY, fill=TEXT_SECOND)
        draw.text((996, y0 + 108), sub2, font=F_MONO_SM, fill=col)

    # Bottom right card: Slabs + Floor/Section Explorer
    draw_rounded_panel(draw, (966, 750, 1872, 976), fill=CARD_ALT, outline=BORDER_BRIGHT, accent_top=VIOLET)
    draw.text((996, 774), "Composite Floor Slabs & Interactive Section Explorer", font=F_H2, fill=VIOLET)
    bullets = [
        "• Corrugated steel deck + composite reinforced slabs (independent L01/L02 thickness)",
        "• Floor Explorer: Isolate All / L00 / L01 / L02 slabs & trigger vertical Exploded View",
        "• Live Section Cuts: X-Axis & Z-Axis WebGL clippingPlanes slice steel, slabs & equipment",
        "• Reserved Vertical Shafts: Bays M13, M18, M33, M38 (20 × 20 ft) strictly unobstructed",
    ]
    for bi, b in enumerate(bullets):
        draw.text((996, 822 + bi * 34), b, font=F_SMALL, fill=TEXT_SECOND)
    return base


def render_ch02(base: Image.Image, p: float) -> Image.Image:
    img = base.copy()
    draw = ImageDraw.Draw(img)

    # Animate exploded separation along vertical axis
    explode = 0.25 + 0.75 * math.sin(min(1.0, p * 1.25) * math.pi * 0.5)
    yaw = 0.62
    pitch = 0.40
    cx, cy, sc = 490, 690, 0.56

    sep = 85.0 + explode * 105.0
    slab_specs = [
        ("L00 SLAB (+0 ft FFE)", 0.0, EMERALD, (16, 62, 52)),
        ("L01 COMPOSITE (+27 ft FFE)", sep, CYAN, (16, 48, 80)),
        ("L02 COMPOSITE (+54 ft FFE)", sep * 2.0, VIOLET, (48, 32, 86)),
    ]
    # Primary framing grid lines & floor slabs
    for lbl, yv, edge_c, fill_c in slab_specs:
        draw_iso_box_wire(draw, (-450, yv - 4, -225), (450, yv + 4, 225), yaw, pitch, cx, cy, sc, outline=edge_c, fill_top=fill_c, width=2)
        # Draw 100 ft structural girder bays on elevated levels
        if yv > 1:
            for gx in range(-450, 451, 90):
                a = iso_project(gx, yv - 6, -225, yaw, pitch, cx, cy, sc)
                b = iso_project(gx, yv - 6, 225, yaw, pitch, cx, cy, sc)
                draw.line([a, b], fill=edge_c, width=1)

    # Columns rising up to exploded height
    top_h = sep * 2.0 + 75.0
    for ix in range(11):
        px = -450.0 + ix * 90.0
        for iz in range(6):
            pz = -225.0 + iz * 90.0
            a = iso_project(px, 0.0, pz, yaw, pitch, cx, cy, sc)
            b = iso_project(px, top_h, pz, yaw, pitch, cx, cy, sc)
            draw.line([a, b], fill=(118, 146, 186), width=2)

    # Crisp dark-backed badges anchored cleanly to right corners
    for idx_s, (lbl, yv, edge_c, _) in enumerate(slab_specs):
        anchor = iso_project(450, yv, -120, yaw, pitch, cx, cy, sc)
        by_tag = 740 - idx_s * 120
        bx_tag = 680
        draw.line([anchor, (bx_tag - 8, by_tag + 13)], fill=edge_c, width=1)
        draw_badge(draw, bx_tag, by_tag, lbl, edge_c, (11, 18, 32), border=edge_c, font=F_MONO_XS, pad_x=10, pad_y=4)

    draw_badge(draw, 76, 916, f"EXPLODED SEPARATION: {int(explode * 100)}%", CYAN, (14, 42, 72), font=F_MONO_XS)
    draw_badge(draw, 390, 916, "BAY GRID: M01–M50 (100×100 ft)", EMERALD, (10, 56, 42), font=F_MONO_XS)
    return img


# ---------------------------------------------------------------------------
# Chapter 3 — Single-Lane Navigation & GPU Pipeline (Stages 02.4–02.5)
# ---------------------------------------------------------------------------
def build_ch03_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "STAGES 02.4–02.5 · NAVIGATION & GPU",
        "Single-Lane Navigation Optimization & GPU-First Engine",
        "60,000 Navigation Nodes (20,000/Floor) · 85/85 Seamless Bay Seams · Off-Main-Thread Compute",
    )
    draw = ImageDraw.Draw(base)
    draw_rounded_panel(draw, (48, 198, 968, 976), fill=(13, 21, 38), outline=BORDER_BRIGHT, accent_top=EMERALD)
    draw.text((76, 222), "5.0 ft SINGLE-LANE BAY NAVIGATION TOPOLOGY (LIVE SIM)", font=F_MONO_SM, fill=EMERALD)
    draw.text((76, 248), "20 × 20 Nodes per 100 × 100 ft Structural Bay · Dual-Deep Racks + Perimeter Buffers", font=F_SMALL, fill=TEXT_MUTED)

    # Legend inside left box bottom
    legends = [
        ("ST Storage", (21, 128, 61)),
        ("BF Buffer", (245, 158, 11)),
        ("HW Highway", (37, 99, 235)),
        ("TR Travel", (56, 189, 248)),
        ("RS Pillar/Shaft", (244, 63, 94)),
    ]
    lx = 76
    for name, col in legends:
        draw.rectangle((lx, 922, lx + 18, 940), fill=col)
        draw.text((lx + 26, 920), name, font=F_MONO_XS, fill=TEXT_SECOND)
        lx += 170

    # Right side cards
    kpis = [
        ("60,000", "TOTAL NAVIGATION NODES", "20,000 discrete 5 × 5 ft cells per floor across L00, L01, and L02.", CYAN),
        ("85 / 85", "SEAMLESS INTER-BAY SEAMS", "100% highway continuity across all 10×5 structural bay boundaries per floor.", EMERALD),
        ("3× INSTANCED", "GPU RENDERING ARCHITECTURE", "InstancedMesh batching + Spatial Section Chunks (A–E) + Far/Med/Close LODs.", VIOLET),
        ("WORKER THREAD", "OFF-MAIN-THREAD COMPUTE", "tridentCompute.worker.ts generates grids & occupancy off UI thread + on-demand frames.", AMBER),
    ]
    for i, (num, title, body, col) in enumerate(kpis):
        y0 = 198 + i * 198
        draw_rounded_panel(draw, (1004, y0, 1872, y0 + 180), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=col)
        draw.text((1034, y0 + 24), title, font=F_MONO_SM, fill=TEXT_MUTED)
        draw.text((1034, y0 + 54), num, font=F_KPI, fill=col)
        draw_wrapped_text(draw, 1034, y0 + 108, 800, body, F_BODY, TEXT_SECOND)
    return base


def render_ch03(base: Image.Image, p: float) -> Image.Image:
    img = base.copy()
    draw = ImageDraw.Draw(img)

    # Render a crisp 20x20 animated node bay grid + adjacent bay seam (26x20 view)
    ox, oy = 122, 324
    cell = 27
    cols_n, rows_n = 26, 20
    for r in range(rows_n):
        for c in range(cols_n):
            x0 = ox + c * cell
            y0 = oy + r * cell
            is_hw = r in (0, 19) or c in (0, 19, 25)
            is_pillar = (r in (0, 19) and c in (0, 19))
            is_aisle = (r % 3 == 1) and not is_hw
            is_buffer = (c in (1, 18, 20, 24)) and not is_hw and not is_aisle

            if is_pillar:
                fill = (244, 63, 94)
            elif is_hw:
                fill = (37, 99, 235)
            elif is_aisle:
                fill = (30, 86, 128)
            elif is_buffer:
                fill = (180, 118, 14)
            else:
                fill = (21, 118, 61)
            draw.rectangle((x0 + 2, y0 + 2, x0 + cell - 2, y0 + cell - 2), fill=fill)

    # Highlight bay seam line at column 19/20
    seam_x = ox + 20 * cell
    draw.line([(seam_x, oy - 8), (seam_x, oy + rows_n * cell + 8)], fill=AMBER, width=3)
    draw.text((seam_x - 75, oy - 30), "SEAM CONTINUITY", font=F_MONO_XS, fill=AMBER)

    # Animated AMR bots cruising loops on HW / TR lanes
    bots = [
        (ox + (p * 3.0 % 1.0) * (cols_n - 1) * cell + cell // 2, oy + cell // 2, CYAN),
        (ox + (1.0 - (p * 2.2 % 1.0)) * (cols_n - 1) * cell + cell // 2, oy + 19 * cell + cell // 2, EMERALD),
        (ox + 19 * cell + cell // 2, oy + (p * 2.8 % 1.0) * (rows_n - 1) * cell + cell // 2, AMBER),
        (ox + (p * 1.9 % 1.0) * (cols_n - 1) * cell + cell // 2, oy + 7 * cell + cell // 2, CYAN),
    ]
    for bx, by, bc in bots:
        draw.ellipse((bx - 10, by - 10, bx + 10, by + 10), fill=TEXT_PRIMARY, outline=bc, width=4)
    return img


# ---------------------------------------------------------------------------
# Chapter 4 — Parametric Equipment & AMR Library (Stages 03.1–04.5)
# ---------------------------------------------------------------------------
def build_ch04_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "STAGES 03.1–04.5 · EQUIPMENT LIBRARY",
        "Parametric Racks, AMRs, Induction, Outbound & Support Systems",
        "3 Rack Families · 2 Original AMR Prototypes · L00/L01/L02 Material Handling & Charging Stations",
    )
    draw = ImageDraw.Draw(base)

    # Column 1: Storage Racks (48..624)
    draw_rounded_panel(draw, (48, 198, 624, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=EMERALD)
    draw.text((76, 224), "1. STORAGE RACKS (STAGE 04.1)", font=F_H2, fill=EMERALD)
    racks = [
        ("MPU · L00 Pallet", "4.0 × 4.0 × 8.5 ft", "Max Load: 2,980 lbs", "Open-ended HPR drive-under tunnel", EMERALD),
        ("MCU · L01 Case", "3.8 × 3.8 × 8.0 ft", "Max Load: 1,695 lbs", "Multi-shelf case-flow rack bays", CYAN),
        ("MSU · L02 Each", "3.6 × 3.6 × 7.8 ft", "Max Load: 1,115 lbs", "High-density bin/tote pick matrix", VIOLET),
    ]
    for i, (name, dims, wt, note, col) in enumerate(racks):
        ry = 286 + i * 222
        draw.rounded_rectangle((76, ry, 596, ry + 202), radius=10, fill=CARD_ALT, outline=BORDER, width=1)
        # Rack elevation sketch
        draw.rectangle((96, ry + 24, 178, ry + 178), outline=col, width=3)
        for sy in range(ry + 52, ry + 146, 28):
            draw.line([(96, sy), (178, sy)], fill=col, width=2)
        draw.line([(106, ry + 144), (106, ry + 178)], fill=col, width=4)
        draw.line([(168, ry + 144), (168, ry + 178)], fill=col, width=4)
        draw.text((202, ry + 24), name, font=F_H2, fill=TEXT_PRIMARY)
        draw.text((202, ry + 64), dims, font=F_MONO_LG, fill=col)
        draw.text((202, ry + 102), wt, font=F_MONO, fill=TEXT_SECOND)
        draw_wrapped_text(draw, 202, ry + 136, 375, note, F_SMALL, TEXT_MUTED)

    # Column 2: Autonomous Mobile Robots (652..1268) — animated lift drawn dynamically
    draw_rounded_panel(draw, (652, 198, 1268, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=CYAN)
    draw.text((680, 224), "2. AMR FLEET PROTOTYPES (STAGE 04.2)", font=F_H2, fill=CYAN)

    # Column 3: Induction, Outbound & Charging/Maint (1296..1872)
    draw_rounded_panel(draw, (1296, 198, 1872, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=AMBER)
    draw.text((1324, 224), "3. STATIONS & CHARGING (04.3–04.5)", font=F_H2, fill=AMBER)
    stations = [
        ("INDUCTION STATIONS · 16 TOTAL", "4 L00 Pallet · 6 L01 Case · 6 L02 Each", "Approach, queue, rack presentation & departure floor barcodes + scale/dimensioners.", CYAN),
        ("OUTBOUND PICK & PACK · 18 TOTAL", "4 L00 Pallet · 6 L01 Case · 8 L02 Each", "Full-pallet wrap, mixed-pallet build, pick-to-light put-wall & parcel conveyors.", EMERALD),
        ("CHARGING & MAINT · 32 CHG / 6 MNT", "Off-Highway Queues & Diagnostic Bays", "Automatic contact docks (8 L00, 12 L01, 12 L02) + 2 service/recovery bays per floor.", AMBER),
    ]
    for i, (st_t, st_c, st_d, col) in enumerate(stations):
        sy = 286 + i * 222
        draw.rounded_rectangle((1324, sy, 1844, sy + 202), radius=10, fill=CARD_ALT, outline=BORDER, width=1)
        draw.text((1348, sy + 24), st_t, font=F_MONO_SM, fill=col)
        draw.text((1348, sy + 56), st_c, font=F_H3, fill=TEXT_PRIMARY)
        draw_wrapped_text(draw, 1348, sy + 98, 470, st_d, F_SMALL, TEXT_SECOND)

    return base


def render_ch04(base: Image.Image, p: float) -> Image.Image:
    img = base.copy()
    draw = ImageDraw.Draw(img)

    lift_offset = int(16 * (0.5 - 0.5 * math.cos(p * math.pi * 4)))
    amrs = [
        (
            "HPR-4000 · Heavy Pallet AMR",
            "3.10 × 3.80 × 1.35 ft · Payload: 3,500 lbs",
            "Battery: 4.80 kWh (3.12 usable @ 20–85%)",
            "Compatible: L00 MPU · Lifts at Z-pass tunnel",
            CYAN,
            286,
        ),
        (
            "RTR-2000 · Rack Transport AMR",
            "2.50 × 3.10 × 1.02 ft · Payload: 2,000 lbs",
            "Battery: 2.40 kWh (1.56 usable @ 20–85%)",
            "Compatible: L01 MCU & L02 MSU pod racks",
            AMBER,
            630,
        ),
    ]
    for title, dims, bat, compat, col, ay in amrs:
        draw.rounded_rectangle((680, ay, 1240, ay + 318), radius=10, fill=CARD_ALT, outline=BORDER, width=1)
        draw.text((704, ay + 20), title, font=F_H2, fill=TEXT_PRIMARY)
        draw.text((704, ay + 58), dims, font=F_MONO, fill=col)
        draw.text((704, ay + 90), bat, font=F_MONO_SM, fill=TEXT_SECOND)
        draw.text((704, ay + 120), compat, font=F_SMALL, fill=EMERALD)

        # Animated side-view AMR drawing with oscillating lift platen
        bx0, by0 = 780, ay + 218
        # Lift platen
        draw.rounded_rectangle((bx0 + 30, by0 - lift_offset - 12, bx0 + 310, by0 - lift_offset), radius=4, fill=col)
        draw.line([(bx0 + 170, by0 - lift_offset), (bx0 + 170, by0 + 8)], fill=TEXT_MUTED, width=8)
        # Industrial chassis
        draw.rounded_rectangle((bx0, by0 + 8, bx0 + 340, by0 + 52), radius=8, fill=(38, 56, 88), outline=col, width=2)
        # Status LED bar (alternating cyan/green)
        led_c = EMERALD if int(p * 6) % 2 == 0 else CYAN
        draw.rectangle((bx0 + 16, by0 + 18, bx0 + 324, by0 + 25), fill=led_c)
        # Drive & caster wheels
        for wx in (bx0 + 46, bx0 + 170, bx0 + 294):
            draw.ellipse((wx - 16, by0 + 44, wx + 16, by0 + 76), fill=(15, 23, 42), outline=TEXT_SECOND, width=3)
        draw.text((bx0 + 360, by0 + 18), f"LIFT +{lift_offset * 0.25:.1f}\"", font=F_MONO_XS, fill=col)

    return img


# ---------------------------------------------------------------------------
# Chapter 5 — Stages 04.6–04.7 Deployment & Engineering Remediation
# ---------------------------------------------------------------------------
def build_ch05_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "STAGES 04.6–04.7 · COMPATIBILITY REMEDIATION",
        "Integrated Deployment & Engineering Compatibility Remediation",
        "635 Turning Zones · 0 3D Tunnel Overlaps · Per-AMR Charge Acceptance · 9-Point Structural Register",
    )
    draw = ImageDraw.Draw(base)

    # Quadrant 1: Top Left — Turning Envelopes & Capacity
    draw_rounded_panel(draw, (48, 198, 944, 574), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=CYAN)
    draw.text((76, 222), "1. DEDICATED TURNING ENVELOPES & SHAFTS", font=F_H2, fill=CYAN)
    rows = [
        ("L00 (MPU+HPR)", "205 zones", "8.66 / 9.66 ft Ø", "8,958 avail slots"),
        ("L01 (MCU+RTR)", "213 zones", "7.94 / 9.24 ft Ø", "9,239 avail slots"),
        ("L02 (MSU+RTR)", "217 zones", "7.45 / 8.95 ft Ø", "9,223 avail slots"),
        ("TOTAL PRE-ZONE", "635 zones", "Bare 5 ft spin NO", "27,420 avail (24,045 placed)"),
    ]
    for i, (fl, zc, dia, cap) in enumerate(rows):
        ry = 282 + i * 64
        col = AMBER if i == 3 else TEXT_PRIMARY
        draw.rounded_rectangle((76, ry, 916, ry + 52), radius=8, fill=CARD_ALT)
        draw.text((96, ry + 14), fl, font=F_MONO_SM, fill=CYAN if i < 3 else AMBER)
        draw.text((280, ry + 14), zc, font=F_MONO_SM, fill=col)
        draw.text((430, ry + 14), dia, font=F_MONO_SM, fill=TEXT_SECOND)
        draw.text((640, ry + 14), cap, font=F_MONO_SM, fill=EMERALD)

    # Quadrant 2: Top Right — 3D Tunnel Compatibility Matrix
    draw_rounded_panel(draw, (976, 198, 1872, 574), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=EMERALD)
    draw.text((1004, 222), "2. 3D ROBOT × RACK TUNNEL COMPATIBILITY", font=F_H2, fill=EMERALD)
    draw.text((1004, 258), "Zero artificial shrinking — MPU knee-gussets relocated to x = ±1.88 ft", font=F_SMALL, fill=TEXT_MUTED)
    pairs = [
        ("HPR-4000 × MPU (L00)", "+520 lbs · +0.20 ft Open-Z · Aligned", "PASS", EMERALD),
        ("RTR-2000 × MCU (L01)", "+305 lbs · +0.70 ft Pass · Aligned", "PASS", EMERALD),
        ("RTR-2000 × MSU (L02)", "+885 lbs · +0.50 ft Pass · Aligned", "PASS", EMERALD),
        ("HPR × MCU / MSU & RTR × MPU", "Tunnel H / Insertion / Payload Fail", "FAIL", ROSE),
    ]
    for i, (pair, desc, status, col) in enumerate(pairs):
        ry = 300 + i * 62
        draw.rounded_rectangle((1004, ry, 1844, ry + 50), radius=8, fill=CARD_ALT)
        draw.text((1022, ry + 13), pair, font=F_MONO_SM, fill=TEXT_PRIMARY)
        draw.text((1350, ry + 14), desc, font=F_TINY, fill=TEXT_SECOND)
        draw_badge(draw, 1742, ry + 9, status, col, (28, 22, 34) if col == ROSE else (8, 48, 36), font=F_MONO_XS, pad_x=14, pad_y=4)

    # Quadrant 3: Bottom Left — Battery Charge Acceptance (Animated bars in render)
    draw_rounded_panel(draw, (48, 602, 944, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=AMBER)
    draw.text((76, 626), "3. PER-AMR BATTERY CHARGE ACCEPTANCE MODEL", font=F_H2, fill=AMBER)
    draw.text((76, 662), "20–85% Usable SoC Window · 1.5C BMS Cap · Charger Efficiency & Standby Draw", font=F_SMALL, fill=TEXT_MUTED)

    # Quadrant 4: Bottom Right — 9-Point Structural Validation Register
    draw_rounded_panel(draw, (976, 602, 1872, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=ROSE)
    draw.text((1004, 626), "4. 9-POINT STRUCTURAL REGISTER (STR-01–STR-09)", font=F_H2, fill=ROSE)
    regs = [
        ("STR-01..05 Loads & Dynamics", "11,518 tons elevated L01+L02 rack mass · 33–54.2 psi shoe bearing", TEXT_SECOND),
        ("STR-06..08 Deflect/Vib/Shaft", "L/360 = 3.30 in · L/240 = 5.00 in (100 ft spans) · 4 VRC cutouts", TEXT_SECOND),
        ("STR-09 Roof Clear Depth", "FLAG: 72.0 ft col top - 54.0 ft L02 = 0.0 ft framing w/ 18 ft clear", ROSE),
    ]
    for i, (rt, rd, col) in enumerate(regs):
        ry = 684 + i * 68
        draw.rounded_rectangle((1004, ry, 1844, ry + 56), radius=8, fill=CARD_ALT)
        draw.text((1024, ry + 8), rt, font=F_MONO_SM, fill=AMBER if i < 2 else ROSE)
        draw.text((1024, ry + 32), rd, font=F_TINY, fill=col)

    draw_badge(draw, 1004, 908, "STATUS: CONCEPTUAL NON-CERTIFIED (NO PE STAMP)", ROSE, (58, 16, 28), font=F_MONO_SM)
    return base


def render_ch05(base: Image.Image, p: float) -> Image.Image:
    img = base.copy()
    draw = ImageDraw.Draw(img)

    anim = ease_out_cubic(min(1.0, p * 1.6))
    bars = [
        ("HPR-4000 (9.6 kW × 15 min)", "Theoretical: 2.40 kWh", "Accepted: 1.80 kWh (+37.5% SoC · η=88%)", 2.40, 1.80, CYAN, 718),
        ("RTR-2000 (7.2 kW × 15 min)", "Theoretical: 1.80 kWh", "Accepted: 0.90 kWh (+37.5% SoC · η=90%)", 1.80, 0.90, EMERALD, 844),
    ]
    for title, theo_lbl, acc_lbl, theo_v, acc_v, col, by in bars:
        draw.text((76, by), title, font=F_H3, fill=TEXT_PRIMARY)
        draw.text((520, by + 2), theo_lbl, font=F_MONO_XS, fill=TEXT_MUTED)
        max_w = 836
        # Theoretical track
        draw.rounded_rectangle((76, by + 32, 76 + max_w, by + 56), radius=6, fill=(26, 40, 68))
        w_theo = int(max_w * (theo_v / 2.5) * anim)
        draw.rounded_rectangle((76, by + 32, 76 + max(10, w_theo), by + 56), radius=6, fill=(64, 86, 120))
        # Actual accepted overlay bar
        w_acc = int(max_w * (acc_v / 2.5) * anim)
        draw.rounded_rectangle((76, by + 32, 76 + max(10, w_acc), by + 56), radius=6, fill=col)
        draw.text((76, by + 64), acc_lbl, font=F_MONO_SM, fill=col)

    return img


# ---------------------------------------------------------------------------
# Chapter 6 — Stage 04.8.1 Unified Engineering Studio UI
# ---------------------------------------------------------------------------
def build_ch06_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "STAGE 04.8.1 · STUDIO UI ARCHITECTURE",
        "Unified Docked & Resizable Right Inspector Sidebar",
        "Single Scroll Container · 3 Independent Tabs · Stacked Metric Cards · Zero Horizontal Scrollbars",
    )
    draw = ImageDraw.Draw(base)

    # Left: Design Defect Fixes Checklist
    draw_rounded_panel(draw, (48, 198, 920, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=CYAN)
    draw.text((80, 228), "UI DEFECT REMEDIATION & LAYOUT SPEC", font=F_H2, fill=CYAN)

    specs = [
        ("Docked Resizable Drawer (280–520 px)", "Replaced competing stacked panels with one drag-resizable docked inspector pinned cleanly to the viewport edge.", EMERALD),
        ("3 Independent Active-Only Tabs", "Equipment · Performance · Engineering render strictly one tab at a time inside a single vertical scroll body.", CYAN),
        ("Responsive 2-Column MetricCard Grid", "Label, large comma-formatted KPI numeral, and muted supporting subtitle occupy separate lines (zero overlap).", AMBER),
        ("Collapsible Sections + Clean Buttons", "Unified button heights & states across Deployment, Inventory, Racks, Floor Utilization, and Compatibility sections.", VIOLET),
        ("Adaptive Full-Width GPU Readout", "Long WebGL GPU renderer strings wrap cleanly inside dedicated cards with zero clipping or horizontal scrollbars.", EMERALD),
    ]
    for i, (st, sd, col) in enumerate(specs):
        sy = 290 + i * 134
        draw.rounded_rectangle((80, sy, 888, sy + 116), radius=10, fill=CARD_ALT, outline=BORDER)
        draw.ellipse((100, sy + 20, 116, sy + 36), fill=col)
        draw.text((130, sy + 16), st, font=F_H3, fill=TEXT_PRIMARY)
        draw_wrapped_text(draw, 130, sy + 48, 730, sd, F_SMALL, TEXT_SECOND)

    # Right: Interactive 3D Viewport + Sidebar Mockup Container
    draw_rounded_panel(draw, (956, 198, 1872, 976), fill=(12, 20, 34), outline=BORDER_BRIGHT, accent_top=VIOLET)
    draw.text((988, 224), "LIVE INSPECTOR MOCKUP (CYCLING ACTIVE TAB)", font=F_MONO_SM, fill=VIOLET)
    # 3D canvas preview on left side of mockup
    draw.rounded_rectangle((988, 266, 1364, 944), radius=10, fill=(10, 17, 30), outline=BORDER)
    draw.text((1012, 288), "TRIDENT 3D VIEWPORT", font=F_MONO_XS, fill=TEXT_MUTED)
    for gy in range(360, 880, 56):
        draw.line([(1012, gy), (1340, gy)], fill=(22, 36, 62), width=1)
    for gx in range(1030, 1340, 56):
        draw.line([(gx, 340), (gx, 890)], fill=(22, 36, 62), width=1)
    draw.rounded_rectangle((1036, 440, 1316, 780), radius=6, fill=(16, 48, 72), outline=CYAN, width=2)
    draw.text((1064, 594), "LIVE 3D SCENE UNCLIPPED", font=F_MONO_SM, fill=CYAN)

    return base


def render_ch06(base: Image.Image, p: float) -> Image.Image:
    img = base.copy()
    draw = ImageDraw.Draw(img)

    # Cycle highlighted tab: 0=Equipment, 1=Performance, 2=Engineering
    tab_idx = min(2, int(p * 3.0))
    tab_names = ["Equipment", "Performance", "Engineering"]

    sx0, sy0, sx1, sy1 = 1384, 266, 1840, 944
    draw.rounded_rectangle((sx0, sy0, sx1, sy1), radius=10, fill=(17, 27, 46), outline=CYAN, width=2)
    # Sticky Header
    draw.text((sx0 + 18, sy0 + 16), "TRIDENT INSPECTOR (380 px)", font=F_MONO_SM, fill=TEXT_PRIMARY)
    # Tab bar
    tw = (sx1 - sx0 - 36) // 3
    for ti, tn in enumerate(tab_names):
        tx0 = sx0 + 18 + ti * tw
        active = ti == tab_idx
        draw.rounded_rectangle(
            (tx0, sy0 + 50, tx0 + tw - 6, sy0 + 84),
            radius=6,
            fill=(20, 62, 102) if active else (24, 35, 56),
            outline=CYAN if active else BORDER,
        )
        draw.text((tx0 + 12, sy0 + 58), tn, font=F_MONO_XS, fill=CYAN if active else TEXT_MUTED)

    # Stacked Metric Cards for active tab
    tab_cards = [
        [
            ("ZONED RACK SLOTS", "11,022", "3,674/flr across L00–L02"),
            ("ACTIVE AMR FLEET", "216 Units", "48 HPR · 168 RTR AMRs"),
            ("INDUCTION / OUTBOUND", "16 / 18", "32 Chargers · 6 Maint"),
            ("COMPATIBILITY AUDIT", "3 / 3 PASS", "0 3D tunnel conflicts"),
        ],
        [
            ("RENDER FPS", "60.0 FPS", "On-demand WebGL frames"),
            ("DRAW CALLS", "38 Calls", "Instanced spatial chunks"),
            ("WORKER BUILD", "70.5 ms", "60,000 nodes generated"),
            ("ACTIVE GPU TRIANGLES", "418,200", "Far/Med/Close LOD active"),
        ],
        [
            ("MASTER ZONING", "107 Zones", "500,000 sq ft/flr exact"),
            ("TURNING ZONES", "635 Zones", "L00–L02 envelopes OK"),
            ("BATTERY ACCEPTED", "1.80 kWh", "HPR 1.5C BMS capped"),
            ("STRUCTURAL REG", "9 Topics", "Non-certified conceptual"),
        ],
    ][tab_idx]

    for ci, (lbl, val, sub) in enumerate(tab_cards):
        col_i = ci % 2
        row_i = ci // 2
        cx0 = sx0 + 18 + col_i * 214
        cy0 = sy0 + 106 + row_i * 150
        draw.rounded_rectangle((cx0, cy0, cx0 + 202, cy0 + 134), radius=8, fill=CARD_ALT, outline=BORDER)
        draw.text((cx0 + 14, cy0 + 12), lbl, font=F_MONO_XS, fill=TEXT_MUTED)
        draw.text((cx0 + 14, cy0 + 40), val, font=F_H2, fill=CYAN)
        draw_wrapped_text(draw, cx0 + 14, cy0 + 82, 174, sub, F_TINY, TEXT_SECOND)

    # Collapsible accordion list at bottom of drawer
    sections = [
        ("v  Deployment & Zoning Controls", True),
        (">  Equipment Inventory Breakdown", False),
        (">  Floor Space Schedule (500,000 sq ft)", False),
        (">  GPU Renderer & Hardware Capabilities", False),
    ]
    for si, (stxt, is_open) in enumerate(sections):
        acy = sy0 + 420 + si * 58
        draw.rounded_rectangle((sx0 + 18, acy, sx1 - 18, acy + 46), radius=6, fill=(22, 34, 58), outline=BORDER)
        draw.text((sx0 + 32, acy + 13), stxt, font=F_MONO_XS, fill=TEXT_PRIMARY if is_open else TEXT_SECOND)

    return img


# ---------------------------------------------------------------------------
# Chapter 7 — Stage 05.0 Master Facility Zoning Architecture (Exact Plans!)
# ---------------------------------------------------------------------------
FLOOR_META = {
    "L00": ("L00 · GROUND FLOOR (+0 ft FFE) — PALLET FULFILLMENT + DOCKS", "37 Zones · 19 Zone Types (Incl. Inbound/Outbound Docks & Truck Aprons)", "MPU Racks · 3,674 Slots"),
    "L01": ("L01 · LEVEL 01 (+27 ft FFE) — CASE FULFILLMENT", "35 Zones · 16 Multi-Floor Zone Types (North/South Pedestrian Catwalks)", "MCU Racks · 3,674 Slots"),
    "L02": ("L02 · LEVEL 02 (+54 ft FFE) — EACH FULFILLMENT & PACKOUT", "35 Zones · 16 Multi-Floor Zone Types (Auto-Bagging & Parcel Sorter)", "MSU Racks · 3,674 Slots"),
}


def draw_zoning_plan_base(floor_id: str) -> Image.Image:
    base = create_blueprint_backdrop(
        f"STAGE 05.0 · MASTER ZONING ({floor_id})",
        "Stage 05.0: Master Operational Facility Zoning Architecture",
        "1,500,000 sq ft Fully Allocated (500,000 sq ft/Floor Exact) · Continuous AMR Highways · Isolated Pedestrians",
    )
    draw = ImageDraw.Draw(base)

    # Left Map Canvas (1220x610 exact 2:1 scale for 1,000 x 500 ft building)
    draw_rounded_panel(draw, (48, 198, 1344, 976), fill=(13, 21, 38), outline=BORDER_BRIGHT, accent_top=CYAN)
    title_f, sub_f, rack_f = FLOOR_META[floor_id]
    draw.text((76, 218), title_f, font=F_H2, fill=CYAN)
    draw.text((76, 250), sub_f, font=F_SMALL, fill=TEXT_MUTED)

    map_x0, map_y0 = 86, 294
    scale = 1.22  # 1000 * 1.22 = 1220 px wide, 500 * 1.22 = 610 px tall -> bottom 904
    for ztype, zlabel, minx, miny, maxx, maxy in FLOOR_ZONES[floor_id]:
        code, fill_c, stroke_c = ZONE_COLORS[ztype]
        rx0 = int(map_x0 + minx * scale)
        ry0 = int(map_y0 + miny * scale)
        rx1 = int(map_x0 + maxx * scale)
        ry1 = int(map_y0 + maxy * scale)
        # Soften bright pastel hex fill slightly for legible dark-mode blueprint aesthetic
        toned_fill = blend_rgb(fill_c, (24, 34, 52), 0.16)
        draw.rectangle((rx0, ry0, rx1, ry1), fill=toned_fill, outline=stroke_c, width=2)

        w_px, h_px = rx1 - rx0, ry1 - ry0
        if w_px >= 64 and h_px >= 24:
            txt = zlabel if w_px >= 135 else code
            tb = draw.textbbox((0, 0), txt, font=F_MONO_XS)
            tw, th = tb[2] - tb[0], tb[3] - tb[1]
            if tw <= w_px - 8 and th <= h_px - 4:
                tx = rx0 + (w_px - tw) // 2
                ty = ry0 + (h_px - th) // 2 - 1
                draw.text((tx, ty), txt, font=F_MONO_XS, fill=(15, 23, 42))

    # Overlay subtle 100x100 ft structural bay dashed ticks + 66 columns
    for ix in range(11):
        cx = int(map_x0 + ix * 100 * scale)
        draw.line([(cx, map_y0), (cx, int(map_y0 + 500 * scale))], fill=(15, 23, 42), width=1)
        for iy in range(6):
            cy = int(map_y0 + iy * 100 * scale)
            draw.rectangle((cx - 3, cy - 3, cx + 3, cy + 3), fill=(15, 23, 42))

    # Cardinal scale footer inside map panel
    draw.text((86, 924), "SCALE 1,000 × 500 ft · M01–M50 BAYS · NORTH (Y=0) -> SOUTH (Y=500)", font=F_MONO_XS, fill=TEXT_MUTED)
    draw_badge(draw, 894, 918, rack_f, EMERALD, (10, 56, 42), font=F_MONO_XS)

    # Right Panel: Exact 500,000 sq ft Engineering Area Schedule & Validation
    draw_rounded_panel(draw, (1376, 198, 1872, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=EMERALD)
    draw.text((1404, 222), f"{floor_id} AREA SCHEDULE", font=F_H2, fill=EMERALD)

    sched = [
        ("Allocated Zones", "495,000 sq ft", "99.00%", CYAN),
        ("Structural Cols (66)", "5,000 sq ft", "1.00%", TEXT_MUTED),
        ("Unallocated Space", "0 sq ft", "0.00%", EMERALD),
        ("FLOOR TOTAL EXACT", "500,000 sq ft", "100.00%", TEXT_PRIMARY),
    ]
    for si, (sl, sa, sp, col) in enumerate(sched):
        sy = 276 + si * 58
        draw.rounded_rectangle((1404, sy, 1844, sy + 48), radius=8, fill=CARD_ALT, outline=col if si == 3 else BORDER)
        draw.text((1420, sy + 14), sl, font=F_MONO_XS, fill=col)
        draw.text((1644, sy + 13), sa, font=F_MONO_SM, fill=col)
        draw.text((1776, sy + 14), sp, font=F_MONO_XS, fill=TEXT_MUTED)

    # Zoned Rack Capacity Card
    draw.rounded_rectangle((1404, 526, 1844, 676), radius=10, fill=(14, 38, 56), outline=CYAN, width=1)
    draw.text((1424, 542), "ZONED STORAGE RECALCULATION", font=F_MONO_XS, fill=CYAN)
    draw.text((1424, 570), "3,674 Slots / Flr", font=F_KPI, fill=TEXT_PRIMARY)
    draw.text((1424, 616), "11,022 Total across 555,000 sq ft ARS", font=F_MONO_SM, fill=EMERALD)
    draw.text((1424, 644), "185,000 sq ft gross ARS / floor (net of aisles/turns)", font=F_TINY, fill=TEXT_MUTED)

    # Continuous Validation Badges
    checks = [
        "ZERO OVERLAPS ACROSS ZONES",
        "EXACT 500,000 SQ FT AUDIT PASS",
        "ROBOT HIGHWAY BFS CONTINUOUS",
        "PEDESTRIAN / AMR SEPARATED",
    ]
    for ci, ck in enumerate(checks):
        cy = 700 + ci * 56
        draw.rounded_rectangle((1404, cy, 1844, cy + 44), radius=8, fill=(9, 44, 34), outline=EMERALD)
        draw.text((1422, cy + 12), f"PASS · {ck}", font=F_MONO_XS, fill=EMERALD)

    draw.text((1404, 932), "Interactive Layout Editor: Split · Merge · Presets · JSON", font=F_TINY, fill=TEXT_MUTED)
    return base


def render_ch07(bases: Dict[str, Image.Image], p: float) -> Image.Image:
    floor_id = "L00" if p < 0.34 else ("L01" if p < 0.68 else "L02")
    img = bases[floor_id].copy()
    draw = ImageDraw.Draw(img)

    # Floor switcher pill indicator at top right of map
    px = 1094
    for fid in ("L00", "L01", "L02"):
        active = fid == floor_id
        draw.rounded_rectangle(
            (px, 218, px + 68, 250),
            radius=6,
            fill=CYAN if active else (24, 36, 58),
            outline=CYAN,
        )
        draw.text((px + 18, 224), fid, font=F_MONO_SM, fill=(11, 18, 32) if active else TEXT_MUTED)
        px += 78

    # Animate AMR flow particles moving along continuous EHW / IHW highway loop
    map_x0, map_y0, scale = 86, 294, 1.22
    t = (p * 4.0) % 1.0
    paths = [
        ((110, 107), (985, 107)),
        ((990, 110), (990, 390)),
        ((980, 392), (110, 392)),
        ((110, 250), (980, 250)),
        ((500, 115), (500, 385)),
    ]
    for idx, ((x0, y0), (x1, y1)) in enumerate(paths):
        for k in range(3):
            u = (t + k * 0.33 + idx * 0.13) % 1.0
            ax = int(map_x0 + (x0 + (x1 - x0) * u) * scale)
            ay = int(map_y0 + (y0 + (y1 - y0) * u) * scale)
            draw.ellipse((ax - 6, ay - 6, ax + 6, ay + 6), fill=AMBER, outline=(15, 23, 42), width=2)

    return img


# ---------------------------------------------------------------------------
# Chapter 8 — Verification Scorecard & Next Steps
# ---------------------------------------------------------------------------
def build_ch08_base() -> Image.Image:
    base = create_blueprint_backdrop(
        "VERIFIED DELIVERY · STAGE 05.0 COMPLETE",
        "Engineering Verification Scorecard & Stage 05+ Roadmap",
        "Blue Ship Sync LLC · Automated Regression, TypeScript & Production Vite Bundle Verified",
    )
    draw = ImageDraw.Draw(base)

    # Top 4 KPI verification badges
    verifs = [
        ("AUTOMATED TEST SUITE", "15 / 15 Suites", "65 / 65 Vitest assertions PASS", EMERALD),
        ("STRICT TYPECHECK", "tsc --noEmit", "Exit Code 0 · Zero type errors", CYAN),
        ("PRODUCTION BUILD", "vite build OK", "691 modules · GPU worker bundled", VIOLET),
        ("MASTER ZONING AUDIT", "1,500,000 sq ft", "107 zones · 0 overlaps · 0 unalloc", AMBER),
    ]
    for i, (t, v, s, col) in enumerate(verifs):
        x0 = 48 + i * 462
        draw_rounded_panel(draw, (x0, 206, x0 + 438, 396), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=col)
        draw.text((x0 + 24, 228), t, font=F_MONO_SM, fill=TEXT_MUTED)
        draw.text((x0 + 24, 266), v, font=F_KPI, fill=col)
        draw.text((x0 + 24, 330), s, font=F_BODY, fill=TEXT_SECOND)

    # Bottom Left: Completed Milestone Ledger
    draw_rounded_panel(draw, (48, 426, 944, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=EMERALD)
    draw.text((80, 452), "COMPLETED MILESTONES (STAGE 01 -> 05.0)", font=F_H2, fill=EMERALD)
    milestones = [
        "Stage 01–02.3: 1,000×500 ft 3-level slab, 66 cols, 3 framing systems & Explorer",
        "Stage 02.4–02.5: 60,000 single-lane nodes (85/85 seams) & GPU Worker pipeline",
        "Stage 03.1–04.5: MPU/MCU/MSU racks, HPR/RTR AMRs, Induction/Outbound & Chargers",
        "Stage 04.6–04.7: 3-level deployment, 635 turning zones, BMS model & 9-topic register",
        "Stage 04.8.1: Unified docked 3-tab Right Inspector Sidebar (zero scroll/overlap)",
        "Stage 05.0: 19/16-type Master Zoning, Facility Layout Editor & 500k/flr schedules",
    ]
    for mi, mtxt in enumerate(milestones):
        my = 514 + mi * 72
        draw.rounded_rectangle((80, my, 912, my + 56), radius=8, fill=CARD_ALT, outline=BORDER)
        draw_badge(draw, 94, my + 12, "DONE", EMERALD, (9, 46, 34), font=F_MONO_XS, pad_x=10, pad_y=4)
        draw.text((178, my + 16), mtxt, font=F_SMALL, fill=TEXT_PRIMARY)

    # Bottom Right: Stage 05+ Roadmap & Non-Certification Note
    draw_rounded_panel(draw, (976, 426, 1872, 976), fill=CARD_BG, outline=BORDER_BRIGHT, accent_top=CYAN)
    draw.text((1008, 452), "STAGE 05+ OPERATIONAL ROADMAP", font=F_H2, fill=CYAN)
    road = [
        ("1. Discrete-Event Fleet Simulation", "Simulate 216+ AMRs, intersection congestion, charging duty cycles & throughput rates inside approved Stage 05.0 highway loops."),
        ("2. Final Equipment Re-Deployment", "Place permanent racks, workstations & charger banks directly inside approved Stage 05.0 zone boundaries (11,022 target slots)."),
        ("3. PE Structural & Fire Code Stamp", "Submit conceptual 9-point register demands (11,518 tons L01+L02 load & STR-09 roof allowance) for licensed structural engineering certification."),
    ]
    for ri, (rt, rd) in enumerate(road):
        ry = 516 + ri * 116
        draw.rounded_rectangle((1008, ry, 1840, ry + 100), radius=8, fill=CARD_ALT, outline=BORDER)
        draw.text((1028, ry + 14), rt, font=F_H3, fill=CYAN)
        draw_wrapped_text(draw, 1028, ry + 44, 788, rd, F_SMALL, TEXT_SECOND)

    return base


def render_ch08(base: Image.Image, p: float) -> Image.Image:
    # Subtle pulse matching exact badge dimensions
    img = base.copy()
    draw = ImageDraw.Draw(img)
    pulse = 0.5 + 0.5 * math.sin(p * math.pi * 4)
    border_c = blend_rgb(EMERALD_DIM, EMERALD, pulse)
    draw_badge(
        draw,
        1008,
        902,
        "PROJECT TRIDENT · READY FOR CLIENT REVIEW",
        EMERALD,
        (9, 46, 34),
        border=border_c,
        font=F_MONO_SM,
    )
    return img


# ---------------------------------------------------------------------------
# Main Video Assembly Pipeline
# ---------------------------------------------------------------------------
def main() -> None:
    t0 = time.perf_counter()
    OUT_VIDEO.parent.mkdir(parents=True, exist_ok=True)
    KEYFRAME_DIR.mkdir(parents=True, exist_ok=True)

    print("Building cached chapter base canvases...")
    ch01_base = build_ch01_base()
    ch02_base = build_ch02_base()
    ch03_base = build_ch03_base()
    ch04_base = build_ch04_base()
    ch05_base = build_ch05_base()
    ch06_base = build_ch06_base()
    ch07_bases = {fid: draw_zoning_plan_base(fid) for fid in ("L00", "L01", "L02")}
    ch08_base = build_ch08_base()

    def render_chapter(idx: int, local_p: float) -> Image.Image:
        if idx == 0:
            return render_ch01(ch01_base, local_p)
        if idx == 1:
            return render_ch02(ch02_base, local_p)
        if idx == 2:
            return render_ch03(ch03_base, local_p)
        if idx == 3:
            return render_ch04(ch04_base, local_p)
        if idx == 4:
            return render_ch05(ch05_base, local_p)
        if idx == 5:
            return render_ch06(ch06_base, local_p)
        if idx == 6:
            return render_ch07(ch07_bases, local_p)
        return render_ch08(ch08_base, local_p)

    chapter_frames = [int(round(dur * FPS)) for _, _, _, dur in CHAPTERS]
    total_frames = sum(chapter_frames)
    total_sec = total_frames / FPS

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(OUT_VIDEO), fourcc, FPS, (WIDTH, HEIGHT))
    if not writer.isOpened():
        raise RuntimeError(f"Failed to open OpenCV VideoWriter for {OUT_VIDEO}")

    # Save exact QA keyframes before streaming frames
    qa_specs = [
        ("ch01.png", 0, 0.65, 4.5),
        ("ch02.png", 1, 0.55, 12.5),
        ("ch03.png", 2, 0.50, 21.5),
        ("ch04.png", 3, 0.45, 30.5),
        ("ch05.png", 4, 0.70, 42.0),
        ("ch06.png", 5, 0.50, 50.0),
        ("ch07_L00.png", 6, 0.16, 56.0),
        ("ch07_L01.png", 6, 0.50, 59.5),
        ("ch07_L02.png", 6, 0.84, 63.0),
        ("ch08.png", 7, 0.50, 68.5),
    ]
    for fname, cidx, cp, gsec in qa_specs:
        kf = stamp_timeline_footer(render_chapter(cidx, cp), cidx, gsec, total_sec)
        kf.save(KEYFRAME_DIR / fname)
    print(f"Saved {len(qa_specs)} QA keyframes to {KEYFRAME_DIR}")

    global_frame = 0
    for cidx, n_frames in enumerate(chapter_frames):
        for f_in_ch in range(n_frames):
            local_p = f_in_ch / max(1, n_frames - 1)
            global_sec = global_frame / FPS
            frame_img = render_chapter(cidx, local_p)

            # Smooth crossfade from previous chapter during initial TRANSITION_FRAMES
            if cidx > 0 and f_in_ch < TRANSITION_FRAMES:
                alpha = f_in_ch / TRANSITION_FRAMES
                prev_img = render_chapter(cidx - 1, 1.0)
                frame_img = Image.blend(prev_img, frame_img, alpha)

            frame_img = stamp_timeline_footer(frame_img, cidx, global_sec, total_sec)
            bgr = cv2.cvtColor(np.asarray(frame_img), cv2.COLOR_RGB2BGR)
            writer.write(bgr)
            global_frame += 1

        print(f"Rendered Chapter {cidx + 1}/{len(CHAPTERS)} ({CHAPTERS[cidx][1]}) [{global_frame}/{total_frames}]")

    writer.release()
    elapsed = time.perf_counter() - t0
    size_mb = OUT_VIDEO.stat().st_size / (1024 * 1024)
    print(f"Done! Wrote {OUT_VIDEO} ({size_mb:.2f} MB, {global_frame} frames, {total_sec:.1f}s) in {elapsed:.1f}s")


if __name__ == "__main__":
    main()
