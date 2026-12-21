#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《一帧画面的旅行》—— Vibe 知识风渲染器（第三版）。
综合：猫学长 auto-motion 的比喻可视化 + Disney 动画原则 + 电影感排版。
每帧状态是时间的纯函数；镜头缓推；元素有预备/发力/落定；辉光+颗粒+暗角。
"""
import os, sys, math, wave, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from script_v3 import SHOTS

W, H = 1280, 720
FPS = 24
TOTAL = 140.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "一帧画面的旅行_Vibe版.mp4")
AUDIO = os.path.join(HERE, "bgm_v3.wav")

FONT = "/system/fonts/MiSansVF.ttf"
if not os.path.exists(FONT):
    FONT = "/system/fonts/NotoSansCJK-Regular.ttc"


def F(size, weight="Light", tracking=0):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f, tracking


F_MAIN = F(52, "Light", 1)
F_MAIN_B = F(54, "Medium", 1)
F_LABEL = F(21, "Regular", 3)
F_EN = F(18, "Light", 5)
F_TINY = F(15, "Regular", 2)

PALETTE = {
    "cyan": (104, 206, 255),
    "violet": (172, 142, 255),
    "gold": (255, 205, 120),
    "mint": (122, 232, 190),
    "white": (236, 242, 250),
    "muted": (128, 144, 168),
}
INK = PALETTE["white"]
SUB = PALETTE["muted"]

# ---- 背景与后期：预计算 ----
_y, _x = np.mgrid[0:H, 0:W]
_r = np.sqrt(((_x - W/2)/(W*0.85))**2 + ((_y - H/2)/(H*0.95))**2)
_k = np.clip(1 - _r, 0, 1) ** 1.5
BG = np.empty((H, W, 3), dtype=np.uint8)
for c, (a, b) in enumerate([(14, 7), (19, 10), (31, 18)]):
    BG[:, :, c] = (b + (a - b) * _k).astype(np.uint8)
BG_IMG = Image.fromarray(BG)
VIG = np.clip(1 - (_r ** 2.2) * 0.42, 0.5, 1.0).astype(np.float32)
GRAINS = []
for gi in range(4):
    g = np.random.default_rng(7+gi).normal(0, 2.4, (H, W, 3)).astype(np.float32)
    GRAINS.append(g)

# 背景景深光斑：缓慢漂移的柔光点，给画面纵深层次
_rng_bokeh = np.random.default_rng(21)
BOKEH = [(float(_rng_bokeh.uniform(0, W)), float(_rng_bokeh.uniform(0, H)),
          float(_rng_bokeh.uniform(10, 34)), float(_rng_bokeh.uniform(0.15, 0.5)))
         for _ in range(14)]


def ease(p):
    p = max(0.0, min(1.0, p))
    return p * p * (3 - 2 * p)


def ease_out(p):
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def ease_in(p):
    p = max(0.0, min(1.0, p))
    return p * p * p


def breath(t, s=1.0):
    return 0.5 + 0.5 * math.sin(t * s)


def lerp(a, b, p):
    return a + (b - a) * p


def mix(c1, c2, p):
    return tuple(int(lerp(c1[i], c2[i], p)) for i in range(3))


def alpha(c, a):
    return c + (int(a),)


def tracking_text(dr, text, x, y, font, ft, color, anchor="la"):
    """逐字绘制实现字距。返回总宽度。"""
    f, sp = font, ft
    widths = [dr.textlength(ch, font=f) for ch in text]
    total = sum(widths) + sp * max(0, len(text) - 1)
    if anchor == "la":
        pass
    elif anchor == "ma":
        x -= total / 2
    elif anchor == "ra":
        x -= total
    for ch, w in zip(text, widths):
        dr.text((x, y), ch, font=f, fill=color)
        x += w + sp
    return total


def scene_layer():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def glow_line(dr, pts, color, width=2, a=180):
    dr.line(pts, fill=alpha(color, a), width=width)


def ring(dr, cx, cy, r, color, width=2, a=200, start=0, end=360):
    dr.arc((cx-r, cy-r, cx+r, cy+r), start, end, fill=alpha(color, a), width=width)


def disc(dr, cx, cy, r, color, a=255):
    dr.ellipse((cx-r, cy-r, cx+r, cy+r), fill=alpha(color, a))


def part_field(dr, t, n, seed, color, speed=90, size=2.0, direction=-1, spread=1.0):
    rng = np.random.default_rng(seed)
    xs = rng.uniform(0, W, n)
    ys = rng.uniform(0, H, n)
    sp = rng.uniform(0.5, 1.6, n)
    sz = rng.uniform(0.8, size, n)
    for i in range(n):
        x = (xs[i] + direction * t * speed * sp[i]) % W
        y = ys[i] + math.sin(t * 0.8 + i) * 6 * spread
        a = int(70 + 150 * (sz[i] / size))
        disc(dr, x, y, sz[i], color, a)


def frame_rect(dr, cx, cy, w, h, color, a=255, width=3):
    dr.rectangle((cx-w/2, cy-h/2, cx+w/2, cy+h/2), outline=alpha(color, a), width=width)


# ---------- 镜头绘制：每个都是 t 的纯函数 ----------
def draw_scene(kind, p, t, accent):
    L = scene_layer()
    d = ImageDraw.Draw(L)
    C = PALETTE[accent]
    cx, cy = W*0.5, H*0.46
    e = ease(p)
    eo = ease_out(p)

    if kind == "iris_open":
        r = lerp(70, 210, eo)
        ring(d, cx, cy, r, C, 2, 120)
        ring(d, cx, cy, r*0.72, C, 1, 80)
        for i in range(36):
            a0 = math.radians(i*10 + t*4)
            d.line((cx+math.cos(a0)*r*0.42, cy+math.sin(a0)*r*0.42,
                    cx+math.cos(a0)*r*0.95, cy+math.sin(a0)*r*0.95),
                   fill=alpha(mix(C, (30,50,80), 0.55), 90), width=2)
        pr = lerp(48, 22, eo)
        disc(d, cx, cy, pr, (6, 9, 18), 255)
        disc(d, cx, cy, 5, C, int(120 + 120*breath(t, 3)))
        part_field(d, t, 40, 1, C, 26, 1.6)

    elif kind == "iris_lens":
        ring(d, cx, cy, 205, C, 2, 110)
        ring(d, cx, cy, 150, C, 1, 70)
        disc(d, cx, cy, 118, (8, 12, 22), 255)
        ring(d, cx, cy, 118, C, 2, 150)
        ring(d, cx, cy, 74, mix(C, INK, 0.3), 2, 180)
        ring(d, cx, cy, 44, C, 1, 90)
        gx = cx + math.cos(t*0.8)*40
        gy = cy + math.sin(t*0.8)*40
        disc(d, gx, gy, 9, INK, 180)

    elif kind == "cmos":
        cols, rows = 13, 8
        cw, ch = 58, 52
        x0 = cx - cols*cw/2
        y0 = cy - rows*ch/2
        wave = (t*3.2) % (cols+6)
        for i in range(cols):
            for j in range(rows):
                dist = abs(i - wave + 2)
                lit = max(0.0, 1 - dist/2.2)
                a = int(35 + 190*lit)
                col = mix((32,54,84), C, lit)
                d.rectangle((x0+i*cw+6, y0+j*ch+6, x0+i*cw+cw-8, y0+j*ch+ch-8),
                            fill=alpha(col, a), outline=alpha(C, int(40+120*lit)), width=1)
        part_field(d, t, 30, 2, C, 40, 1.4)

    elif kind == "born":
        glow = ease_out(min(1, p*2))
        cc = lerp(40, 150, glow)
        disc(d, cx, cy, cc, C, int(40*glow))
        w = lerp(20, 96, eo)
        h = lerp(12, 60, eo)
        frame_rect(d, cx, cy, w*2, h*2, C, 230, 3)
        # 四角扫描标
        for sx in (-1, 1):
            for sy in (-1, 1):
                x = cx + sx*w
                y = cy + sy*h
                d.line((x-sx*22, y, x+sx*22, y), fill=alpha(INK, 200), width=3)
                d.line((x, y-sy*22, x, y+sy*22), fill=alpha(INK, 200), width=3)
        # 粒子向内汇聚
        rng = np.random.default_rng(3)
        for i in range(70):
            ang = rng.uniform(0, 2*math.pi)
            rr = lerp(rng.uniform(180, 360), 70, eo)
            x = cx + math.cos(ang)*rr
            y = cy + math.sin(ang)*rr*0.7
            disc(d, x, y, rng.uniform(0.8, 2.2), C, int(120*eo))

    elif kind == "stream":
        part_field(d, t, 130, 4, C, 210, 2.2)
        for k in range(5):
            y = cy - 90 + k*45
            off = (t*160 + k*70) % (W+300)
            d.line((off-300, y, off, y), fill=alpha(C, 60), width=2)
        rot = math.sin(t*0.9)*6
        d.rectangle((cx-66, cy-40, cx+66, cy+40), outline=alpha(C, 220), width=3)
        d.rectangle((cx-66, cy-40, cx+66, cy+40), outline=alpha(MIX_GREEN(), 150), width=1)

    elif kind == "gates":
        for i in range(7):
            z = i/6
            gw = lerp(300, 90, z)
            gh = lerp(330, 110, z)
            gx = cx
            gy = cy + 150 - z*130
            passed = p > (i+0.5)/8
            col = C if passed else mix((40,60,90), C, 0.25)
            a = 230 if passed else 90
            d.arc((gx-gw, gy-gh, gx+gw, gy+gh), 180, 360, fill=alpha(col, a), width=3)
            d.line((gx-gw, gy, gx-gw, gy-gh*0.5), fill=alpha(col, a), width=3)
            d.line((gx+gw, gy, gx+gw, gy-gh*0.5), fill=alpha(col, a), width=3)
            if passed:
                disc(d, gx, gy-20, 4, INK, 200)
        # 光片穿过第一道门
        fx = cx - lerp(0, 260, e)
        d.rectangle((fx-50, cy+108, fx+50, cy+140), outline=alpha(C, 220), width=2)

    elif kind == "pipeline":
        # 传送带上的光包流动
        yy = cy + 20
        d.line((120, yy+70, W-120, yy+70), fill=alpha(SUB, 70), width=3)
        for i in range(11):
            x = 150 + ((i*118 - t*130) % (W-260))
            lit = 0.5 + 0.5*math.sin(i*1.3 + t*2)
            col = mix(C, GOLD_HINT(), lit*0.4)
            d.rectangle((x-20, yy+30, x+20, yy+66), fill=alpha(col, 120), outline=alpha(col, 200), width=2)
        # 厨师节点（处理核心）
        ring(d, cx, cy-70, 62, C, 3, 200)
        ring(d, cx, cy-70, 40, C, 1, 120)
        for i in range(6):
            a0 = math.radians(i*60 + t*60)
            d.line((cx+math.cos(a0)*40, cy-70+math.sin(a0)*40,
                    cx+math.cos(a0)*58, cy-70+math.sin(a0)*58), fill=alpha(C, 180), width=3)

    elif kind == "bottleneck":
        yy = cy
        # 漏斗形管道
        d.line((120, yy-80, cx-70, yy-26), fill=alpha(C, 120), width=3)
        d.line((120, yy+80, cx-70, yy+26), fill=alpha(C, 120), width=3)
        d.line((cx-70, yy-26, cx-70, yy+26), fill=alpha(C, 180), width=3)
        d.line((cx+70, yy-14, W-120, yy-70), fill=alpha(C, 120), width=3)
        d.line((cx+70, yy+14, W-120, yy+70), fill=alpha(C, 120), width=3)
        # 堆积的金色光粒
        rng = np.random.default_rng(5)
        for i in range(90):
            x = rng.uniform(cx-250, cx-80)
            y = yy + rng.uniform(-22, 22)
            jit = math.sin(t*4 + i)*3
            disc(d, x+jit, y, rng.uniform(1.2, 3.0), GOLD_HINT(), 170)
        for i in range(14):
            x = cx + ((i*40 + t*90) % (W-260-cx))
            disc(d, cx+90+x*0.4, yy+math.sin(i)*10, 2, C, 150)

    elif kind == "video":
        frame_rect(d, cx, cy, 260, 150, C, 230, 3)
        for k in range(9):
            y = cy - 60 + k*15
            d.line((cx-118, y, cx+118, y), fill=alpha(mix(C, (20,40,70), 0.6), 70), width=1)
        scan = cy - 75 + (t*70 % 150)
        d.line((cx-130, scan, cx+130, scan), fill=alpha(C, 160), width=2)
        part_field(d, t, 30, 6, C, 50, 1.5)

    elif kind == "tear":
        # 三段撕裂错位
        for k in range(3):
            y = cy - 50 + k*50
            off = math.sin(t*3 + k*2) * 26 * (1 if k!=1 else -1)
            d.rectangle((cx-140+off, y-22, cx+140+off, y+22),
                        outline=alpha(C, 200), width=2)
        # 色差条
        for i in range(6):
            y = cy - 70 + ((i*47 + t*90) % 150)
            d.line((cx-150, y, cx+150+math.sin(t+i)*30, y),
                   fill=alpha(mix(C, PALETTE["violet"], (i%2)*0.7), 90), width=2)

    elif kind == "freeze":
        # 量化时间：卡住→跳一下
        qt = math.floor(t*2)/2 if (int(t*2) % 5) < 3 else t
        frame_rect(d, cx, cy, 240, 140, C, 220, 3)
        for k in range(7):
            x = cx - 100 + ((k*38 + qt*60) % 210)
            d.rectangle((x, cy-50, x+16, cy+50), fill=alpha(mix(C,(20,40,70),0.5), 80))
        ring(d, cx, cy, 44, SUB, 3, 150, qt*180 % 360, qt*180 % 360 + 230)
        if int(t*2) % 5 == 4:
            d.rectangle((cx-150, cy-90, cx+150, cy-76), fill=alpha(PALETTE["gold"], 90))

    elif kind == "night":
        # 窗：昼→夜渐变
        day = 1 - ease(min(1, p*1.2))
        wc = mix((16, 24, 44), (120, 150, 190), day)
        d.rectangle((cx+30, cy-120, cx+250, cy+120), fill=alpha(wc, 255), outline=alpha(SUB, 80), width=2)
        d.line((cx+140, cy-120, cx+140, cy+120), fill=alpha(SUB, 70), width=2)
        # 摄像头红灯
        bx, by = cx-90, cy+60
        d.rectangle((bx-46, by-8, bx+46, by+40), fill=alpha((22,30,44), 255), outline=alpha(SUB, 70), width=1)
        blink = 1 if (t % 2) < 0.12 else 0
        if blink:
            disc(d, bx, by+14, 10, (255, 90, 90), 200)
        disc(d, bx, by+14, 4, (255,120,120), 120)

    elif kind == "balance":
        bx, by = cx, cy+80
        d.polygon([(bx-16, by+120), (bx+16, by+120), (bx, by)], fill=alpha(C, 200))
        a = math.sin(t*1.2)*0.06
        half = 240
        lx = bx - half*math.cos(a); ly = by - half*math.sin(a)
        rx = bx + half*math.cos(a); ry = by + half*math.sin(a)
        d.line((lx, ly, rx, ry), fill=alpha(C, 220), width=4)
        d.line((lx, ly, lx, ly+18), fill=alpha(C, 160), width=2)
        d.line((rx, ry, rx, ry+18), fill=alpha(C, 160), width=2)
        d.rectangle((lx-46, ly-30, lx+46, ly+18), outline=alpha(C, 210), width=2)

    elif kind == "bom":
        bx, by = cx, cy+80
        d.line((bx, by, bx, by+120), fill=alpha(C, 180), width=3)
        d.line((bx-240, by, bx+240, by), fill=alpha(C, 200), width=3)
        names = ["传感器", "存储", "无线", "电源", "外壳"]
        rng = np.random.default_rng(8)
        for i in range(5):
            if p < i/7: continue
            lp = (p - i/7) / (1 - i/7)
            fall = ease_in(min(1, lp*3))
            y = lerp(cy-190, by-16, fall)
            x = bx + 120 - (i%2)*40
            if fall >= 1:
                # 落地反弹
                y = by-16 - abs(math.sin((lp-0.33)*14))*14*math.exp(-(lp-0.33)*6)
            d.rectangle((x-18, y-12, x+18, y+12), fill=alpha(GOLD_HINT(), 170), outline=alpha(GOLD_HINT(), 220), width=2)

    elif kind == "tip":
        bx, by = cx, cy+70
        tilt = ease(p)*0.28
        d.line((bx, by, bx, by+130), fill=alpha(C, 180), width=3)
        half = 240
        lx = bx - half*math.cos(tilt); ly = by - half*math.sin(tilt)
        rx = bx + half*math.cos(tilt); ry = by + half*math.sin(tilt)
        d.line((lx, ly, rx, ry), fill=alpha(C, 220), width=4)
        d.rectangle((lx-50, ly-34, lx+50, ly+16), outline=alpha(C, 210), width=2)
        rng = np.random.default_rng(9)
        for i in range(20):
            x = rng.uniform(180, W-180)
            y = (rng.uniform(90, H-90) - ease(p)*120) % H
            d.text((x, y), "¥", font=F_TINY[0], fill=alpha(GOLD_HINT(), 150))

    elif kind == "gimbal":
        gx, gy = cx, cy
        for r, w, sp in [(150, 3, 18), (108, 2, -28), (66, 3, 40)]:
            ring(d, gx, gy, r, C, w, 170, t*sp % 360, t*sp % 360 + 250)
        for i in range(4):
            a0 = math.radians(i*90 + t*18)
            d.line((gx+math.cos(a0)*66, gy+math.sin(a0)*66,
                    gx+math.cos(a0)*148, gy+math.sin(a0)*148), fill=alpha(C, 130), width=3)
        disc(d, gx, gy, 12, C, 200)

    elif kind == "precision":
        gx, gy = cx, cy-20
        ring(d, gx, gy, 96, C, 2, 150)
        wob = math.sin(t*5)*3
        ring(d, gx+wob, gy, 62, C, 3, 190, 0, 360)
        ring(d, gx+wob, gy, 34, C, 1, 110)
        for i in range(17):
            x = cx-180+i*22
            h = 16 if i%2 else 26
            d.line((x, cy+150, x, cy+150-h), fill=alpha(SUB, 150), width=2)
        d.line((cx-190, cy+150, cx+190, cy+150), fill=alpha(SUB, 100), width=2)

    elif kind == "matrix":
        rng = np.random.default_rng(10)
        for i in range(6):
            for j in range(4):
                x = cx - 220 + i*88
                y = cy - 120 + j*76
                if p < (i+j)/14: continue
                a = ease((p-(i+j)/14)*8)
                ring(d, x, y, 24, C, 2, int(40+160*a))
                disc(d, x, y, 5, mix(C, (20,40,70), 0.4), int(150*a))

    elif kind == "generalize":
        rng = np.random.default_rng(11)
        for i in range(6):
            for j in range(4):
                x = cx - 220 + i*88
                y = cy - 120 + j*76
                ring(d, x, y, 24, C, 2, 120)
                ok = rng.random() > 0.38
                a = ease((p - (i+j)/16)*6)
                if ok:
                    d.line((x+14, y+14, x+22, y+24), fill=alpha(PALETTE["mint"], int(200*a)), width=3)
                    d.line((x+22, y+24, x+38, y+2), fill=alpha(PALETTE["mint"], int(200*a)), width=3)
                else:
                    d.line((x+12, y+4, x+34, y+26), fill=alpha((230,120,120), int(200*a)), width=3)
                    d.line((x+34, y+4, x+12, y+26), fill=alpha((230,120,120), int(200*a)), width=3)

    elif kind == "chain":
        frame_rect(d, cx, cy, 110, 66, C, 220, 3)
        for i in range(4):
            r = 92 + i*30
            ang = t*30 + i*24
            ring(d, cx, cy, r, C, 2, 110, ang % 360, ang % 360 + 210)
        rng = np.random.default_rng(12)
        for i in range(40):
            x = rng.uniform(cx-260, cx+260)
            y = rng.uniform(cy-180, cy+180)
            disc(d, x, y, 1.6, C, 110)

    elif kind == "scan":
        for i in range(5):
            x = cx - 240 + i*120
            d.line((x, cy-110, x, cy+110), fill=alpha(SUB, 80), width=2)
            if p > i/6:
                d.line((x, cy-110, x, cy-110-ease((p-i/6)*4)*60), fill=alpha(C, 170), width=3)
        sy = cy - 110 + ease(p)*220
        d.line((cx-280, sy, cx+280, sy), fill=alpha(C, 200), width=3)
        for k in range(8):
            d.line((cx-260+k*70, sy-6, cx-260+k*70, sy+6), fill=alpha(C, 120), width=2)

    elif kind == "mass":
        for row in range(3):
            y = cy - 70 + row*70
            for i in range(7):
                x = cx - 260 + ((i*80 - t*70) % 560)
                d.rectangle((x-24, y-18, x+24, y+18), outline=alpha(C, 150), width=2)
        ring(d, cx+250, cy-150, 44, GOLD_HINT(), 2, 160)
        a = t*140
        d.line((cx+250, cy-150, cx+250+math.cos(a)*36, cy-150+math.sin(a)*36),
               fill=alpha(GOLD_HINT(), 200), width=3)

    elif kind == "replicate":
        n = int(1 + ease(p)*40)
        rng = np.random.default_rng(13)
        for i in range(n):
            x = cx + rng.uniform(-280, 280)
            y = cy + rng.uniform(-170, 170)
            s = rng.uniform(10, 24)
            d.rectangle((x-s, y-s*0.6, x+s, y+s*0.6), outline=alpha(C, 150), width=1)
        ring(d, cx, cy-160, 36, GOLD_HINT(), 2, 140)
        a = t*160
        d.line((cx, cy-160, cx+math.cos(a)*30, cy-160+math.sin(a)*30),
               fill=alpha(GOLD_HINT(), 180), width=3)

    elif kind == "screen":
        bright = ease(p)
        w = lerp(120, 320, bright)
        h = lerp(70, 190, bright)
        col = mix((20, 34, 58), C, bright*0.5)
        d.rectangle((cx-w, cy-h, cx+w, cy+h), fill=alpha(col, 230), outline=alpha(C, 200), width=3)
        for k in range(8):
            y = cy - h + k*(2*h/8)
            d.line((cx-w+20, y, cx+w-20, y), fill=alpha(mix(C,(10,20,40),0.55), 60), width=1)

    elif kind == "phone":
        px, py = cx, cy
        d.rounded_rectangle((px-96, py-210, px+96, py+210), radius=22,
                            outline=alpha(SUB, 140), width=2)
        # 通知卡片滑入
        slide = ease_out(min(1, p*2.2))
        nx = px - 76 + (1-slide)*120
        d.rounded_rectangle((nx, py-40, nx+152, py+30), radius=12,
                            fill=alpha(mix((30,46,70), C, 0.18), 235), outline=alpha(C, 180), width=2)
        disc(d, nx+28, py-5, 14, GOLD_HINT(), 200)
        d.line((nx+52, py-14, nx+132, py-14), fill=alpha(INK, 180), width=4)
        d.line((nx+52, py+4, nx+108, py+4), fill=alpha(SUB, 150), width=3)

    elif kind == "iris_warm":
        r = lerp(210, 120, ease(p))
        ring(d, cx, cy, r, C, 2, 130)
        for i in range(36):
            a0 = math.radians(i*10 + t*2)
            d.line((cx+math.cos(a0)*r*0.45, cy+math.sin(a0)*r*0.45,
                    cx+math.cos(a0)*r*0.95, cy+math.sin(a0)*r*0.95),
                   fill=alpha(mix(C, (60,40,30), 0.4), 80), width=2)
        disc(d, cx, cy, 30, (10, 8, 12), 255)
        disc(d, cx, cy, 6, C, 220)

    return L


def GOLD_HINT():
    return PALETTE["gold"]


def MIX_GREEN():
    return PALETTE["mint"]


def render_frame(t):
    shot = SHOTS[-1]
    for s in SHOTS:
        if s[0] <= t < s[1]:
            shot = s
            break
    start, end, kind, sub, en, chapter, accent = shot
    p = (t - start) / max(0.001, end - start)
    C = PALETTE[accent]

    base = BG_IMG.copy()

    # 背景景深：漂移的柔光斑，营造空间纵深
    bd = ImageDraw.Draw(base)
    for bi, (bx, by, br, ba) in enumerate(BOKEH):
        dx = math.sin(t * 0.12 + bi) * 26
        dy = math.cos(t * 0.09 + bi * 1.7) * 18
        col = mix(C, (20, 34, 56), 0.72)
        bd.ellipse((bx+dx-br, by+dy-br, bx+dx+br, by+dy+br),
                   fill=alpha(col, int(7 * ba)))
    base = base.filter(ImageFilter.GaussianBlur(5))

    # 主体层（含辉光）
    L = draw_scene(kind, p, t, accent)

    # 贯穿主角：一枚小光片在画面中下部缓缓横移，串起整段旅程
    if kind not in ("born", "stream", "gates", "matrix", "generalize"):
        ld = ImageDraw.Draw(L)
        fx = W * (0.18 + 0.64 * ((t / TOTAL) % 1.0))
        fy = H * 0.60 + math.sin(t * 0.7) * 8
        fw, fh = 16, 10
        ld.rectangle((fx-fw, fy-fh, fx+fw, fy+fh), outline=alpha(C, 130), width=2)
        ld.ellipse((fx-2, fy-2, fx+2, fy+2), fill=alpha(C, 190))
    rgb = L.convert("RGB")
    glow = rgb.filter(ImageFilter.GaussianBlur(16))
    base = ImageChops.add(base, glow, scale=2)
    base = Image.alpha_composite(base.convert("RGBA"), L).convert("RGB")

    # 后期：暗角 + 颗粒
    arr = np.asarray(base).astype(np.float32)
    arr *= VIG[..., None]
    g = GRAINS[int(t * FPS) % len(GRAINS)]
    arr += g
    base = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))

    d = ImageDraw.Draw(base)

    # 顶部：章节 + 进度计数
    tracking_text(d, "一帧画面的旅行 / " + chapter, 64, 48, F_LABEL[0], F_LABEL[1], SUB)
    idx = SHOTS.index(shot) + 1
    tracking_text(d, f"{idx:02d} / {len(SHOTS):02d}", W-150, 50, F_TINY[0], F_TINY[1], SUB)

    # 顶部进度条
    d.line((64, 84, 64 + (W-128) * (t/TOTAL), 84), fill=alpha(C, 150), width=2)
    d.line((64, 84, W-64, 84), fill=alpha(SUB, 45), width=1)

    # 主字幕：逐句淡入 + 微上浮
    ap = ease(min(1, p*5))
    ay = H - 150 + (1-ap)*14
    main_font = F_MAIN_B if len(sub) <= 14 else F_MAIN
    tracking_text(d, sub, W/2, ay, main_font[0], main_font[1],
                  alpha(INK, int(255*ap)), "ma")

    # 英文术语
    eap = ease(min(1, max(0, (p-0.12)*5)))
    tracking_text(d, en, W/2, H-80, F_EN[0], F_EN[1],
                  alpha(C, int(210*eap)), "ma")

    if t >= TOTAL-2.5:
        tracking_text(d, "本视频部分由 AI 生成", W-300, H-44, F_TINY[0], F_TINY[1], SUB)

    return base


def make_audio():
    sr = 44100
    n = int(TOTAL*sr)
    t = np.arange(n)/sr
    # 氛围 pad：小三和弦 + 低音
    pad = (0.42*np.sin(2*math.pi*110*t) + 0.28*np.sin(2*math.pi*164.81*t)
           + 0.16*np.sin(2*math.pi*261.63*t))
    env = 0.5 + 0.5*np.sin(2*math.pi*0.06*t)
    audio = pad*env*0.075
    # 每镜头起点轻提示音
    for s in SHOTS:
        gt = s[0]
        i0 = int(gt*sr); i1 = min(n, i0+int(0.16*sr))
        seg = i1-i0
        if seg > 0:
            audio[i0:i1] += 0.12*np.sin(2*math.pi*720*t[i0:i1])*np.hanning(seg)
    audio[:sr] *= np.linspace(0, 1, sr)
    audio[-3*sr:] *= np.linspace(1, 0, 3*sr)
    with wave.open(AUDIO, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(audio,-1,1)*32767).astype("<i2").tobytes())


def preview(t):
    render_frame(t).save(os.path.join(HERE, f"vibe_{t}.png"))
    print("preview", t)


def main():
    make_audio()
    cmd = ["ffmpeg","-y","-loglevel","error",
           "-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
           "-i",AUDIO,"-c:v","libx264","-preset","veryfast","-crf","22",
           "-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-shortest",OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total = int(TOTAL*FPS)
    for i in range(total):
        proc.stdin.write(render_frame(i/FPS).tobytes())
        if i % (FPS*10) == 0:
            print("render", i, "/", total, flush=True)
    proc.stdin.close()
    print("ffmpeg", proc.wait())
    print("out", OUT, os.path.getsize(OUT) if os.path.exists(OUT) else 0)


if __name__ == "__main__":
    if "--preview" in sys.argv:
        preview(float(sys.argv[sys.argv.index("--preview")+1]))
    else:
        main()
