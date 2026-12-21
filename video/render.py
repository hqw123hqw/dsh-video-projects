#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《一帧画面的旅行》程序化视频渲染器。
保留原旁白主线（七道坎），把电影级实拍画面改为代码可渲染的程序化视觉。
无配音，中文字幕烧录进画面；配套极简电子氛围音。
用法：
  python3 render.py --preview 12.5      # 导出 12.5 秒处的单帧 PNG
  python3 render.py                     # 渲染全片并合成 MP4
"""
import os
import sys
import math
import wave
import struct
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1280, 720
FPS = 24
TOTAL = 140.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "一帧画面的旅行.mp4")
AUDIO = os.path.join(HERE, "bgm.wav")

# ---- 字体 ----
FONTS = [
    "/system/fonts/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
]
FONT = next((p for p in FONTS if os.path.exists(p)), None)
if FONT is None:
    raise SystemExit("找不到中文字体 NotoSansCJK-Regular.ttc")
f_sub = ImageFont.truetype(FONT, 40)
f_big = ImageFont.truetype(FONT, 52)
f_small = ImageFont.truetype(FONT, 24)

# ---- 颜色 ----
BLUE = (92, 168, 255)
CYAN = (130, 220, 255)
GOLD = (255, 186, 82)
GREEN = (86, 255, 152)
RED = (255, 96, 96)
WHITE = (232, 240, 252)

# ---- 背景：深蓝黑径向渐变 + 暗角 ----
_y, _x = np.mgrid[0:H, 0:W]
rad = np.sqrt(((_x - W * 0.44) / (W * 0.9)) ** 2 + ((_y - H * 0.5) / (H * 1.15)) ** 2)
vig = np.clip(1.0 - rad * 0.5, 0.18, 1.0)
BG = np.empty((H, W, 3), dtype=np.uint8)
BG[:, :, 0] = (7 * vig).astype(np.uint8)
BG[:, :, 1] = (13 * vig).astype(np.uint8)
BG[:, :, 2] = (26 * vig).astype(np.uint8)


def make_stamp(size=256):
    y, x = np.mgrid[0:size, 0:size]
    d = np.sqrt((x - size / 2) ** 2 + (y - size / 2) ** 2) / (size / 2)
    m = np.clip(1.0 - d, 0.0, 1.0) ** 2.2
    return Image.fromarray((m * 255).astype(np.uint8))


STAMP = make_stamp()


def glow(img, cx, cy, r, color, alpha=190):
    s = max(6, int(r * 2))
    st = STAMP.resize((s, s))
    if alpha < 255:
        st = st.point(lambda v: int(v * alpha / 255))
    patch = Image.new("RGB", (s, s), color)
    img.paste(patch, (int(cx - r), int(cy - r)), st)


def line_glow(img, pts, color, width=3, alpha=150):
    tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    d.line(pts, fill=color + (alpha,), width=width * 3)
    tmp = tmp.filter(ImageFilter.GaussianBlur(6))
    img.paste(tmp.convert("RGB"), (0, 0), tmp.getchannel("A"))
    ImageDraw.Draw(img).line(pts, fill=color, width=width)


def particles(img, n, seed, t, kind, color, cx=W * 0.5, cy=H * 0.5, spread=1.0):
    rng = np.random.default_rng(seed)
    px = rng.uniform(0, W, n)
    py = rng.uniform(0, H, n)
    sp = rng.uniform(0.3, 1.4, n)
    sz = rng.uniform(1, 3.5, n)
    if kind == "out":
        ang = rng.uniform(0, 2 * math.pi, n)
        dist = (t * 260 * sp) % 380
        px = cx + np.cos(ang) * dist
        py = cy + np.sin(ang) * dist * 0.6
    elif kind == "stream":
        px = (px - t * 420 * sp) % W
    elif kind == "up":
        py = (py - t * 300 * sp) % H
    elif kind == "down":
        py = (py + t * 260 * sp) % H
    dr = ImageDraw.Draw(img)
    for i in range(n):
        x, y = float(px[i]), float(py[i])
        glow(img, x, y, sz[i] * 3, color, 120)
        dr.ellipse((x - sz[i], y - sz[i], x + sz[i], y + sz[i]), fill=color)


def frame_base():
    return Image.fromarray(BG.copy())


def text_center(img, text, y, font, color=WHITE, stroke=3):
    dr = ImageDraw.Draw(img)
    box = dr.textbbox((0, 0), text, font=font)
    x = (W - (box[2] - box[0])) / 2
    dr.text((x, y), text, font=font, fill=color,
            stroke_width=stroke, stroke_fill=(0, 0, 0))


def iris(img, cx, cy, r, lt, warm=False):
    glow(img, cx, cy, r * 2.1, (255, 190, 110) if warm else BLUE, 60)
    dr = ImageDraw.Draw(img)
    base = (120, 78, 42) if warm else (26, 58, 104)
    for i in range(8, 0, -1):
        rr = r * i / 8
        c = tuple(min(255, int(base[k] + i * (6 if warm else 5))) for k in range(3))
        dr.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=c)
    for a in range(0, 360, 9):
        th = math.radians(a)
        dr.line((cx + math.cos(th) * r * 0.32, cy + math.sin(th) * r * 0.32,
                 cx + math.cos(th) * r * 0.98, cy + math.sin(th) * r * 0.98),
                fill=(60, 40, 26) if warm else (10, 30, 60), width=2)
    pr = r * (0.44 - 0.06 * lt)
    dr.ellipse((cx - pr, cy - pr, cx + pr, cy + pr), fill=(3, 5, 12))
    return pr


# ---- 镜头定义：(起, 止, kind, 字幕) ----
SHOTS = [
    (0, 3, "pupil", "你不知道的是——"),
    (3, 6, "pupil_cam", "你家的摄像头，有一大半时间根本没在看你"),
    (6, 10, "cmos", "我是摄像头拍下的第一帧画面"),
    (10, 15, "birth", "我的任务，是走到你的手机上"),
    (15, 20, "stream", "看起来很近，其实要过七道坎"),
    (20, 25, "gates", "第一道坎 · 算力"),
    (25, 30, "river", "算力 = 厨师"),
    (30, 36, "engine", "带宽 = 传菜速度"),
    (36, 42, "jam", "再快的算力，也会被带宽卡住"),
    (42, 47, "glass", "第二道坎 · 视频"),
    (47, 53, "glitch", "能出图 ≠ 能一直出图"),
    (53, 60, "freeze", "演示时卡一下，笑一笑就过去了"),
    (60, 66, "room", "出差一周，它已经卡了三天"),
    (66, 72, "scale", "第三道坎 · 成本"),
    (72, 78, "parts", "BOM：每一样都要钱"),
    (78, 84, "tip", "你多花的钱，用户凭什么替你付？"),
    (84, 89, "gimbal", "第四道坎 · 结构"),
    (89, 95, "caliper", "能转 ≠ 能一直转得一样"),
    (95, 100, "catmatrix", "第五道坎 · 数据"),
    (100, 106, "marks", "测试集好 ≠ 真实场景好"),
    (106, 111, "chains", "第六道坎 · 安全"),
    (111, 117, "scan", "安全不是加分项，是前提"),
    (117, 123, "factory", "跑一万次不出错，才叫产品"),
    (123, 128, "screen", "这个项目最后没有做成"),
    (128, 134, "phone", "原型 = 我能做到｜产品 = 它能一直工作"),
    (134, 140, "pupil_warm", "硬件不允许你停留在“差一点”"),
]


def cat_face(dr, cx, cy, s, color):
    dr.ellipse((cx - s, cy - s, cx + s, cy + s), outline=color, width=3)
    dr.polygon([(cx - s, cy - s * 0.4), (cx - s * 0.8, cy - s * 1.5),
                (cx - s * 0.2, cy - s * 0.8)], outline=color)
    dr.polygon([(cx + s, cy - s * 0.4), (cx + s * 0.8, cy - s * 1.5),
                (cx + s * 0.2, cy - s * 0.8)], outline=color)
    dr.line((cx - s * 0.5, cy - s * 0.1, cx - s * 0.1, cy - s * 0.1), fill=color, width=3)
    dr.line((cx + s * 0.1, cy - s * 0.1, cx + s * 0.5, cy - s * 0.1), fill=color, width=3)
    dr.line((cx, cy + s * 0.1, cx, cy + s * 0.5), fill=color, width=2)


def draw_scene(img, kind, lt, t):
    dr = ImageDraw.Draw(img)
    cx, cy = W * 0.44, H * 0.5

    if kind == "pupil":
        r = 200 + 26 * lt
        pr = iris(img, cx, cy, r, lt)
        glow(img, cx, cy, 40 + 60 * lt, CYAN, int(60 + 150 * lt))
        dr.ellipse((cx - 6, cy - 6, cx + 6, cy + 6), fill=(210, 240, 255))

    elif kind == "pupil_cam":
        r = 205
        pr = iris(img, cx, cy, r, 0.4)
        cr = 46
        dr.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=(16, 28, 48), outline=CYAN, width=3)
        dr.ellipse((cx - cr * 0.6, cy - cr * 0.6, cx + cr * 0.6, cy + cr * 0.6), fill=(6, 12, 26))
        glow(img, cx - cr * 0.25, cy - cr * 0.25, 20, WHITE, 200)

    elif kind == "cmos":
        for i in range(9):
            x = 120 + i * 130
            dr.line((x, 140, x, H - 120), fill=(24, 52, 92), width=2)
        for j in range(5):
            y = 150 + j * 105
            dr.line((110, y, W - 110, y), fill=(24, 52, 92), width=2)
        for i in range(9):
            for j in range(5):
                x, y = 120 + i * 130, 150 + j * 105
                dr.rectangle((x - 6, y - 6, x + 6, y + 6), fill=(30, 66, 112))
        for k in range(14):
            x = (120 + (k * 97) % (W - 220)) + math.sin(t * 1.5 + k) * 20
            y = 150 + (k * 83) % (H - 300)
            glow(img, x, y, 16, CYAN, 190)

    elif kind == "birth":
        glow(img, cx, cy, 120 + 90 * lt, BLUE, 120)
        particles(img, 70, 4, lt, "out", BLUE, cx, cy)
        bw, bh = 150, 92
        dr.rectangle((cx - bw, cy - bh, cx + bw, cy + bh), fill=(20, 58, 110),
                     outline=BLUE, width=4)
        dr.rectangle((cx - bw, cy - bh, cx + bw, cy + bh), outline=GREEN, width=2)
        for x0, y0 in [(cx - bw, cy - bh), (cx + bw, cy - bh),
                       (cx - bw, cy + bh), (cx + bw, cy + bh)]:
            dr.line((x0 - 18, y0, x0 + 18, y0), fill=GREEN, width=4)
            dr.line((x0, y0 - 18, x0, y0 + 18), fill=GREEN, width=4)

    elif kind == "stream":
        particles(img, 120, 5, t, "stream", BLUE)
        glow(img, cx, cy, 90, BLUE, 110)
        bw, bh = 130, 80
        dr.rectangle((cx - bw, cy - bh, cx + bw, cy + bh), fill=(22, 60, 112),
                     outline=CYAN, width=4)
        dr.rectangle((cx - bw, cy - bh, cx + bw, cy + bh), outline=GREEN, width=2)
        glow(img, cx - 40, cy, 34, GREEN, 150)

    elif kind == "gates":
        for i in range(7):
            z = i / 6
            gx = cx
            gy = H * 0.72 - z * 210
            gw = 250 - z * 175
            gh = 300 - z * 190
            lit = lt > (i / 8)
            col = GOLD if lit else (36, 72, 120)
            if lit:
                glow(img, gx, gy - gh * 0.4, gw * 0.6, BLUE, 70)
            dr.arc((gx - gw, gy - gh, gx + gw, gy + gh), 180, 360, fill=col, width=4)
            dr.line((gx - gw, gy, gx - gw, gy - gh * 0.5), fill=col, width=4)
            dr.line((gx + gw, gy, gx + gw, gy - gh * 0.5), fill=col, width=4)
        glow(img, cx, H * 0.74, 60, BLUE, 160)
        dr.rectangle((cx - 46, H * 0.70, cx + 46, H * 0.70 + 30),
                     fill=(20, 60, 110), outline=CYAN, width=2)

    elif kind == "river":
        for i in range(8):
            y = 180 + i * 60
            dr.line((60, y, W - 60, y), fill=(20, 44, 78), width=2)
        pts = []
        for k in range(60):
            x = 40 + k * (W - 80) / 59
            y = H * 0.5 + math.sin(k * 0.16 + t) * 90
            pts.append((x, y))
        line_glow(img, pts, BLUE, width=6, alpha=120)
        particles(img, 40, 6, t, "stream", CYAN)

    elif kind == "engine":
        ecx, ecy = W * 0.62, H * 0.46
        for rr, wd in [(120, 14), (86, 8), (50, 6)]:
            dr.ellipse((ecx - rr, ecy - rr, ecx + rr, ecy + rr),
                       outline=GOLD, width=wd)
        for a in range(0, 360, 30):
            th = math.radians(a + t * 40)
            dr.line((ecx + math.cos(th) * 50, ecy + math.sin(th) * 50,
                     ecx + math.cos(th) * 118, ecy + math.sin(th) * 118),
                    fill=GOLD, width=6)
        glow(img, ecx, ecy, 150, GOLD, 80)
        particles(img, 45, 7, t, "up", (180, 150, 120))

    elif kind == "jam":
        pts = []
        for k in range(60):
            x = 40 + k * (W - 80) / 59
            y = H * 0.5 + math.sin(k * 0.16) * (90 - 55 * math.sin(math.pi * k / 59))
            pts.append((x, y))
        line_glow(img, pts, BLUE, width=5, alpha=110)
        jx = W * 0.5
        for i in range(70):
            a = np.random.default_rng(9 + i)
            gx = jx + a.uniform(-120, 120)
            gy = H * 0.5 + a.uniform(-60, 60)
            glow(img, gx, gy, 12, GOLD, 170)
        glow(img, jx, H * 0.5, 130, GOLD, 90)

    elif kind == "glass":
        particles(img, 55, 10, t, "out", CYAN, cx, cy)
        dr.rectangle((cx - 52, cy - 32, cx + 52, cy + 32), outline=CYAN, width=3)
        rng = np.random.default_rng(11)
        for i in range(22):
            gx = rng.uniform(120, W - 120)
            gy = rng.uniform(120, H - 120)
            s = rng.uniform(20, 70)
            poly = [(gx, gy - s), (gx + s * 0.8, gy + s * 0.3),
                    (gx - s * 0.5, gy + s * 0.7)]
            dr.polygon(poly, outline=(120, 190, 235), width=1)
        glow(img, cx, cy, 80, BLUE, 100)

    elif kind == "glitch":
        dr.rectangle((cx - 52, cy - 32, cx + 52, cy + 32),
                     fill=(24, 64, 116), outline=CYAN, width=3)
        rng = np.random.default_rng(12 + int(t * 6))
        for i in range(14):
            y = rng.uniform(120, H - 120)
            x0 = rng.uniform(60, W - 260)
            w = rng.uniform(60, 260)
            c = [BLUE, CYAN, RED, GREEN][i % 4]
            dr.rectangle((x0, y, x0 + w, y + rng.uniform(3, 16)), fill=c)
            dr.rectangle((x0 + rng.uniform(-30, 30), y + 4, x0 + w, y + 10),
                         outline=WHITE, width=1)
        for y in range(0, H, 4):
            dr.line((0, y, W, y), fill=(10, 24, 44), width=1)
        glow(img, cx, cy, 70, BLUE, 90)

    elif kind == "freeze":
        pts = [(cx - 420, H * 0.82), (cx + 420, H * 0.82),
               (cx + 120, H * 0.34), (cx - 120, H * 0.34)]
        dr.line(pts + [pts[0]], fill=(40, 84, 138), width=3)
        dr.rectangle((cx - 56, cy - 34, cx + 56, cy + 34), outline=CYAN, width=3)
        ang = t * 240 % 360
        dr.arc((cx - 40, cy - 40, cx + 40, cy + 40), ang, ang + 280, fill=GOLD, width=6)
        if int(t * 2) % 4 == 0:
            dr.rectangle((cx - 260, cy + 90, cx + 260, cy + 120), fill=(30, 60, 100))
        glow(img, cx, cy, 70, BLUE, 80)

    elif kind == "room":
        # 窗外昼夜变化
        day = max(0.0, 1.0 - lt)
        wc = (int(30 + 120 * day), int(40 + 130 * day), int(70 + 140 * day))
        dr.rectangle((W * 0.62, 130, W - 90, H - 150), fill=wc)
        dr.line((W * 0.62, 130, W * 0.62, H - 150), fill=(60, 80, 110), width=6)
        dr.line((W * 0.62, H / 2, W - 90, H / 2), fill=(60, 80, 110), width=4)
        # 桌上摄像头
        bx, by = cx - 30, H * 0.62
        dr.rectangle((bx - 55, by, bx + 55, by + 90), fill=(26, 34, 48))
        dr.ellipse((bx - 22, by - 22, bx + 22, by + 22), fill=(14, 20, 32))
        glow(img, bx, by, 26, RED, 220)
        dr.ellipse((bx - 4, by - 4, bx + 4, by + 4), fill=RED)
        dr.line((bx - 70, by + 90, bx + 70, by + 90), fill=(50, 62, 80), width=6)

    elif kind in ("scale", "parts", "tip"):
        sx, sy = cx, H * 0.42
        tilt = (lt - 0.5) * 22 if kind == "tip" else 0
        dr.polygon([(sx - 12, sy + 130), (sx + 12, sy + 130), (sx, sy)],
                   fill=GOLD)
        angle = math.radians(tilt)
        half = 300
        lx = sx - half * math.cos(angle)
        ly = sy - half * math.sin(angle)
        rx = sx + half * math.cos(angle)
        ry = sy + half * math.sin(angle)
        dr.line((lx, ly, rx, ry), fill=GOLD, width=8)
        dr.line((lx, ly, lx, ly + 16), fill=GOLD, width=3)
        dr.line((rx, ry, rx, ry + 16), fill=GOLD, width=3)
        # 光片在左盘
        dr.rectangle((lx - 52, ly - 34, lx + 52, ly + 34),
                     fill=(20, 60, 112), outline=CYAN, width=3)
        if kind == "parts":
            names = ["传感器", "存储", "无线", "电源", "外壳", "结构"]
            for i in range(6):
                if lt < i / 7:
                    continue
                dy = int((lt - i / 7) * 180)
                px = rx - 40 + (i % 3) * 40
                py = min(ry - 20, 130 + dy)
                dr.rectangle((px - 16, py - 12, px + 16, py + 12), fill=GOLD)
                text_center(img, names[i], py - 46, f_small, GOLD, 1)
        if kind == "tip":
            for i in range(14):
                a = np.random.default_rng(20 + i)
                tx = a.uniform(100, W - 100)
                ty = (a.uniform(80, H - 80) - lt * 120) % H
                dr.text((tx, ty), "$", font=f_small, fill=GOLD)

    elif kind in ("gimbal", "caliper"):
        gx, gy = cx, H * 0.5
        rot = t * 30
        for rr, wd in [(150, 10), (105, 7), (62, 5)]:
            dr.ellipse((gx - rr, gy - rr, gx + rr, gy + rr), outline=(70, 130, 190), width=wd)
        for a in range(0, 360, 45):
            th = math.radians(a + rot)
            dr.line((gx, gy, gx + math.cos(th) * 150, gy + math.sin(th) * 150),
                    fill=(90, 150, 205), width=4)
        glow(img, gx, gy, 60, CYAN, 90)
        if kind == "caliper":
            for i in range(16):
                x = 140 + i * 60
                h = 22 if i % 2 == 0 else 12
                dr.line((x, H - 90, x, H - 90 - h), fill=CYAN, width=2)
            dr.rectangle((gx - 150, gy - 8, gx - 80, gy + 8), outline=GOLD, width=3)

    elif kind in ("catmatrix", "marks"):
        rng = np.random.default_rng(30)
        cols, rows = 6, 4
        for i in range(cols):
            for j in range(rows):
                mx = 190 + i * 160
                my = 190 + j * 135
                col = CYAN if (i + j) % 2 == 0 else BLUE
                cat_face(dr, mx, my, 30, col)
                glow(img, mx, my, 36, col, 60)
                if kind == "marks":
                    ok = rng.random() > 0.42
                    mark = GREEN if ok else RED
                    dr.line((mx + 30, my + 30, mx + 46, my + 48), fill=mark, width=5)
                    dr.line((mx + 46, my + 48, mx + 74, my + 12), fill=mark, width=5)
                    if not ok:
                        dr.line((mx + 26, my + 12, mx + 74, my + 48), fill=RED, width=5)

    elif kind == "chains":
        dr.rectangle((cx - 54, cy - 34, cx + 54, cy + 34),
                     fill=(20, 60, 112), outline=CYAN, width=3)
        for i in range(5):
            rr = 80 + i * 26
            dr.ellipse((cx - rr, cy - rr * 0.62, cx + rr, cy + rr * 0.62),
                       outline=BLUE, width=4)
            a = t * 40 + i * 30
            hx = cx + math.cos(math.radians(a)) * rr
            hy = cy + math.sin(math.radians(a)) * rr * 0.62
            glow(img, hx, hy, 16, GREEN, 180)
        particles(img, 40, 40, t, "out", BLUE, cx, cy)

    elif kind == "scan":
        for i in range(4):
            gx = 220 + i * 250
            dr.line((gx, 150, gx, H - 150), fill=(40, 90, 140), width=5)
            dr.line((gx - 40, 150, gx + 40, 150), fill=(40, 90, 140), width=5)
            if lt > i / 5:
                glow(img, gx, H / 2, 70, GREEN, 80)
        scan_y = 160 + (lt * 1.0 % 1.0) * (H - 320)
        dr.line((160, scan_y, W - 160, scan_y), fill=GREEN, width=4)
        glow(img, cx, scan_y, 60, GREEN, 120)
        dr.rectangle((cx - 48, cy - 30, cx + 48, cy + 30), outline=CYAN, width=3)

    elif kind == "factory":
        for i in range(9):
            z = i / 9
            fx = cx + (i - 4) * 40
            fy = H * 0.74 - z * 250
            s = 60 - z * 45
            dr.rectangle((fx - s, fy - s * 0.6, fx + s, fy + s * 0.6),
                         fill=(20, 60, 110), outline=CYAN, width=2)
        for side in (-1, 1):
            ax = cx + side * 330
            dr.line((ax, 200, ax, H - 160), fill=(50, 96, 140), width=8)
            dr.line((ax, 320, ax + side * 120, 360), fill=(50, 96, 140), width=6)
        acx, acy = W * 0.72, 190
        dr.ellipse((acx - 80, acy - 80, acx + 80, acy + 80), outline=GOLD, width=4)
        th = t * 60
        dr.line((acx, acy, acx + math.cos(th) * 74, acy + math.sin(th) * 74),
                fill=GOLD, width=5)
        dr.line((acx, acy, acx + math.cos(th + 2.1) * 50, acy + math.sin(th + 2.1) * 50),
                fill=GOLD, width=4)
        particles(img, 50, 50, t, "stream", GOLD)

    elif kind == "screen":
        sx0, sy0, sx1, sy1 = W * 0.28, 150, W * 0.78, H - 150
        bright = int(30 + 180 * lt)
        dr.rectangle((sx0, sy0, sx1, sy1), fill=(bright // 3, bright // 2, bright),
                     outline=CYAN, width=4)
        glow(img, (sx0 + sx1) / 2, (sy0 + sy1) / 2, 200 * lt + 40, BLUE, int(60 + 120 * lt))
        dr.rectangle((cx - 50, cy - 30, cx + 50, cy + 30),
                     outline=GREEN, width=3)

    elif kind == "phone":
        px, py = cx, H * 0.5
        dr.rounded_rectangle((px - 150, py - 260, px + 150, py + 260),
                             radius=28, fill=(12, 18, 30), outline=(70, 110, 160), width=4)
        dr.rounded_rectangle((px - 130, py - 220, px + 130, py + 220),
                             radius=12, fill=(26, 44, 70))
        glow(img, px, py - 40, 180, GOLD, 90)
        dr.rounded_rectangle((px - 110, py - 120, px + 110, py - 20),
                             radius=14, fill=(40, 60, 92), outline=GOLD, width=2)
        dr.ellipse((px - 92, py - 92, px - 52, py - 52), fill=GOLD)
        dr.line((px - 30, py - 82, px + 80, py - 82), fill=WHITE, width=8)
        dr.line((px - 30, py - 56, px + 50, py - 56), fill=(150, 180, 215), width=6)

    elif kind == "pupil_warm":
        r = 205
        pr = iris(img, cx, cy, r, 0.2, warm=True)
        glow(img, cx, cy, 56, (255, 210, 150), 200)
        dr.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=(255, 240, 210))

    return img


def render_frame(t):
    img = frame_base()
    shot = None
    for s in SHOTS:
        if s[0] <= t < s[1]:
            shot = s
            break
    if shot is None:
        shot = SHOTS[-1]
    start, end, kind, subtitle = shot
    lt = (t - start) / max(0.001, (end - start))
    draw_scene(img, kind, lt, t)

    # 顶部卷标
    dr = ImageDraw.Draw(img)
    dr.text((60, 46), "一帧画面的旅行", font=f_small, fill=(120, 160, 205))

    # 字幕：内容密集的猫脸矩阵镜头把底图元素上移，字幕放更低的干净区域
    if kind in ("catmatrix", "marks"):
        text_center(img, subtitle, H - 62, f_sub, WHITE, 4)
    else:
        text_center(img, subtitle, H - 118, f_sub, WHITE, 3)
    if t >= 138.5:
        dr.text((W - 300, H - 46), "本视频部分由AI生成", font=f_small,
                fill=(150, 170, 200), stroke_width=2, stroke_fill=(0, 0, 0))
    return img


def make_audio():
    sr = 44100
    n = int(TOTAL * sr)
    t = np.arange(n) / sr
    pad = (0.5 * np.sin(2 * math.pi * 55 * t)
           + 0.3 * np.sin(2 * math.pi * 110 * t)
           + 0.18 * np.sin(2 * math.pi * 164.81 * t))
    env = 0.55 + 0.45 * np.sin(2 * math.pi * 0.045 * t)
    audio = pad * env * 0.09
    for gt in [0, 20, 42, 66, 84, 95, 106, 117, 123, 134]:
        i0 = int(gt * sr)
        i1 = min(n, i0 + int(0.18 * sr))
        seg = i1 - i0
        if seg > 0:
            audio[i0:i1] += 0.16 * np.sin(2 * math.pi * 880 * t[i0:i1]) * np.hanning(seg)
    audio[:sr] *= np.linspace(0, 1, sr)
    audio[-2 * sr:] *= np.linspace(1, 0, 2 * sr)
    audio = np.clip(audio, -1, 1)
    pcm = (audio * 32767).astype("<i2").tobytes()
    with wave.open(AUDIO, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm)


def preview(t):
    out = os.path.join(HERE, "preview.png")
    render_frame(t).save(out)
    print("preview:", out)


def main():
    make_audio()
    cmd = ["ffmpeg", "-y", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", AUDIO,
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
           "-shortest", OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total_frames = int(TOTAL * FPS)
    for i in range(total_frames):
        t = i / FPS
        proc.stdin.write(render_frame(t).tobytes())
        if i % (FPS * 10) == 0:
            print(f"render {i}/{total_frames} ({t:.1f}s)", flush=True)
    proc.stdin.close()
    rc = proc.wait()
    print("ffmpeg exit:", rc)
    print("output:", OUT, os.path.getsize(OUT) if os.path.exists(OUT) else 0, "bytes")


if __name__ == "__main__":
    if "--preview" in sys.argv:
        preview(float(sys.argv[sys.argv.index("--preview") + 1]))
    else:
        main()
