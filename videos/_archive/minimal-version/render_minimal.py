#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《一帧画面的旅行》—— 极简版（苹果发布会式视觉）。
设计原则：深色留白 / 细线几何 / 大号细体排版 / 单一克制强调色 / 无粒子无荧光无大面积发光。
用法：
  python3 render_minimal.py --preview 12.5
  python3 render_minimal.py
"""
import os, sys, math, wave, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
FPS = 24
TOTAL = 140.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "一帧画面的旅行_极简版.mp4")
AUDIO = os.path.join(HERE, "bgm.wav")

FONT = "/system/fonts/MiSansVF.ttf"
if not os.path.exists(FONT):
    FONT = "/system/fonts/NotoSansCJK-Regular.ttc"


def F(size, weight="Light"):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


f_sub = F(46, "Light")
f_big = F(64, "Thin")
f_label = F(22, "Regular")
f_note = F(24, "Light")

# ---- 配色：苹果式克制 ----
INK = (245, 245, 247)
SUB = (134, 134, 139)
BLUE = (41, 151, 255)
GOLD = (232, 176, 84)
DIM = (60, 66, 78)

# ---- 柔和深色径向背景 ----
_y, _x = np.mgrid[0:H, 0:W]
d = np.sqrt(((_x - W/2)/(W*0.78))**2 + ((_y - H*0.46)/(H*0.9))**2)
k = np.clip(1.0 - d, 0.0, 1.0) ** 1.6
BG = np.empty((H, W, 3), dtype=np.uint8)
for c, (a, b) in enumerate([(22, 9), (26, 11), (35, 16)]):
    BG[:, :, c] = (b + (a - b) * k).astype(np.uint8)


def soft_glow(img, cx, cy, r, color, alpha=40):
    """极淡的柔光，绝不刺眼。"""
    s = max(8, int(r * 2))
    yy, xx = np.mgrid[0:s, 0:s]
    dd = np.sqrt((xx - s/2)**2 + (yy - s/2)**2) / (s/2)
    m = np.clip(1 - dd, 0, 1) ** 2.5
    layer = Image.new("RGBA", (s, s), color + (0,))
    layer.putalpha(Image.fromarray((m * alpha).astype(np.uint8)))
    img.paste(layer.convert("RGB"), (int(cx - r), int(cy - r)), layer.getchannel("A"))


def center_text(img, text, y, font, color=INK, spacing=0):
    dr = ImageDraw.Draw(img)
    if spacing:
        # 手工字距
        widths = [dr.textlength(ch, font=font) for ch in text]
        total = sum(widths) + spacing * (len(text) - 1)
        x = (W - total) / 2
        for ch, w in zip(text, widths):
            dr.text((x, y), ch, font=font, fill=color)
            x += w + spacing
    else:
        box = dr.textbbox((0, 0), text, font=font)
        dr.text(((W - (box[2]-box[0]))/2, y), text, font=font, fill=color)


def line(img, pts, color=SUB, width=2):
    ImageDraw.Draw(img).line(pts, fill=color, width=width)


def ring(img, cx, cy, r, color=SUB, width=2):
    ImageDraw.Draw(img).ellipse((cx-r, cy-r, cx+r, cy+r), outline=color, width=width)


def dot(img, cx, cy, r, color=INK):
    ImageDraw.Draw(img).ellipse((cx-r, cy-r, cx+r, cy+r), fill=color)


def rounded(img, box, color, fill=None, width=2, radius=18):
    dr = ImageDraw.Draw(img)
    if fill:
        dr.rounded_rectangle(box, radius=radius, fill=fill, outline=color, width=width)
    else:
        dr.rounded_rectangle(box, radius=radius, outline=color, width=width)


def arrow(img, x, y, color=INK):
    dr = ImageDraw.Draw(img)
    dr.line((x, y, x, y+34), fill=color, width=2)
    dr.line((x-6, y+28, x, y+34), fill=color, width=2)
    dr.line((x+6, y+28, x, y+34), fill=color, width=2)


# ---- 镜头：(起,止,类型,主字幕,小注解,章节标签,强调色) ----
SHOTS = [
    (0,3,"eye_open","你不知道的是——","A FRAME'S JOURNEY","01  引子",BLUE),
    (3,6,"eye_reflect","你家的摄像头，有一大半时间根本没在看你","","02  引子",BLUE),
    (6,10,"sensor","我是摄像头拍下的第一帧画面","","03  引子",BLUE),
    (10,15,"born","我的任务，是走到你的手机上","","04  引子",BLUE),
    (15,20,"flow","看起来很近，其实要过七道坎","SEVEN GATES","05  引子",BLUE),
    (20,25,"gates","第一道坎 · 算力","COMPUTE","06  算力",BLUE),
    (25,30,"river","算力 = 厨师","","07  算力",BLUE),
    (30,36,"engine","带宽就是传菜速度","BANDWIDTH","08  算力",BLUE),
    (36,42,"narrow","再快的算力，也会被带宽卡住","","09  算力",BLUE),
    (42,47,"glass","第二道坎 · 视频","VIDEO","10  视频",BLUE),
    (47,53,"static","能出图 ≠ 能一直出图","","11  视频",BLUE),
    (53,60,"freeze","演示时卡一下，笑一笑就过去了","","12  视频",BLUE),
    (60,66,"empty","出差一周，它已经卡了三天","","13  视频",BLUE),
    (66,72,"scale","第三道坎 · 成本","COST","14  成本",GOLD),
    (72,78,"bom","BOM：每一样都要钱","","15  成本",GOLD),
    (78,84,"tipping","你多花的钱，用户凭什么替你付？","","16  成本",GOLD),
    (84,89,"gimbal","第四道坎 · 结构","MECHANICS","17  结构",BLUE),
    (89,95,"precision","能转 ≠ 能一直转得一样","","18  结构",BLUE),
    (95,100,"data","第五道坎 · 数据","DATA","19  数据",BLUE),
    (100,106,"generalize","测试集好 ≠ 真实场景好","","20  数据",BLUE),
    (106,111,"security","第六道坎 · 安全","SECURITY","21  安全",BLUE),
    (111,117,"verify","安全不是加分项，是前提","","22  安全",BLUE),
    (117,123,"mass","跑一万次不出错，才叫产品","PRODUCTION","23  量产",BLUE),
    (123,128,"screen","这个项目最后没有做成","","24  终章",BLUE),
    (128,134,"phone","原型 = 我能做到｜产品 = 它能一直工作","","25  终章",GOLD),
    (134,140,"eye_close","硬件不允许你停留在“差一点”","","26  终章",GOLD),
]


def draw_visual(img, kind, lt, t, accent):
    """每个镜头一个极简核心视觉。"""
    dr = ImageDraw.Draw(img)
    cx, cy = W/2, H*0.42

    if kind in ("eye_open", "eye_close"):
        soft_glow(img, cx, cy, 120, accent, 26 + 24*lt)
        ring(img, cx, cy, 92, DIM, 2)
        ring(img, cx, cy, 66, SUB, 2)
        pr = 18 + 10*lt if kind == "eye_open" else 20
        dot(img, cx, cy, pr, (12, 14, 20))
        soft_glow(img, cx, cy, 22, accent if kind == "eye_open" else GOLD, 150)
        dot(img, cx, cy, 4, INK)

    elif kind == "eye_reflect":
        ring(img, cx, cy, 92, DIM, 2)
        ring(img, cx, cy, 66, SUB, 2)
        dot(img, cx, cy, 30, (12, 14, 20))
        ring(img, cx, cy, 20, accent, 2)
        dot(img, cx-6, cy-6, 3, INK)

    elif kind == "sensor":
        # 简洁网格，一个光点移过
        for i in range(7):
            x = cx - 210 + i*70
            line(img, [(x, cy-105), (x, cy+105)], (38, 44, 56), 1)
        for j in range(4):
            y = cy - 105 + j*70
            line(img, [(cx-210, y), (cx+210, y)], (38, 44, 56), 1)
        px = cx - 210 + ((t*70) % 420)
        soft_glow(img, px, cy-35, 34, accent, 90)
        dot(img, px, cy-35, 4, INK)

    elif kind == "born":
        soft_glow(img, cx, cy, 150, accent, 20 + 30*lt)
        w = 74 + 46*lt
        h = 44 + 26*lt
        rounded(img, (cx-w, cy-h, cx+w, cy+h), accent, fill=(18,30,48), width=2)
        # 四角极短描边
        for sx in (-1, 1):
            for sy in (-1, 1):
                x, y = cx+sx*w, cy+sy*h
                line(img, [(x-sx*14, y), (x+sx*14, y)], accent, 2)
                line(img, [(x, y-sy*14), (x, y+sy*14)], accent, 2)

    elif kind == "flow":
        for i in range(4):
            y = cy - 66 + i*44
            off = ((t*90 + i*30) % 120)
            line(img, [(cx-300+off, y), (cx+300, y)], (34, 42, 56), 2)
        soft_glow(img, cx, cy, 90, accent, 45)
        rounded(img, (cx-70, cy-40, cx+70, cy+40), accent, fill=(18,30,48), width=2)

    elif kind == "gates":
        for i in range(7):
            x = cx - 270 + i*90
            lit = lt > (i/9)
            c = accent if lit else (42, 48, 60)
            if lit:
                soft_glow(img, x, cy, 40, accent, 50)
            line(img, [(x, cy-90), (x, cy+90)], c, 2)
            line(img, [(x, cy-90), (x+10, cy-90)], c, 2)

    elif kind == "river":
        pts = [(cx-320 + k*640/48, cy + math.sin(k*0.22+t)*46) for k in range(49)]
        line(img, pts, (44, 54, 70), 2)
        seg = pts[int(lt*40):int(lt*40)+9]
        if len(seg) > 1:
            line(img, seg, accent, 4)
            soft_glow(img, seg[0][0], seg[0][1], 30, accent, 70)

    elif kind == "engine":
        ring(img, cx, cy, 96, DIM, 2)
        ring(img, cx, cy, 62, accent, 2)
        for a in range(0, 360, 45):
            th = math.radians(a + t*22)
            line(img, [(cx+math.cos(th)*62, cy+math.sin(th)*62),
                       (cx+math.cos(th)*92, cy+math.sin(th)*92)], DIM, 3)
        soft_glow(img, cx, cy, 70, accent, 28)

    elif kind == "narrow":
        pts = [(cx-320 + k*640/48, cy + math.sin(k*0.22)*46*(0.5+0.5*abs(k-24)/24)) for k in range(49)]
        line(img, pts, (44, 54, 70), 2)
        line(img, pts[20:29], GOLD, 5)
        soft_glow(img, cx, cy, 56, GOLD, 55)

    elif kind == "glass":
        for i in range(5):
            x = cx - 240 + i*120
            line(img, [(x-30, cy+90), (x, cy-90), (x+30, cy+90)], DIM, 2)
        soft_glow(img, cx, cy, 80, accent, 26)
        rounded(img, (cx-54, cy-32, cx+54, cy+32), accent, fill=(18,30,48), width=2)

    elif kind == "static":
        rounded(img, (cx-72, cy-42, cx+72, cy+42), accent, fill=(18,30,48), width=2)
        for i in range(3):
            y = cy - 20 + i*20
            off = (math.sin(t*3+i)*14)
            line(img, [(cx-60+off, y), (cx+60+off, y)], (48, 58, 74), 2)

    elif kind == "freeze":
        ring(img, cx, cy, 70, DIM, 2)
        ang = int((t*120) % 360)
        dr.arc((cx-70, cy-70, cx+70, cy+70), ang, ang+140, fill=accent, width=3)
        # 冻结符号
        for i in range(4):
            a = math.radians(45 + i*90)
            line(img, [(cx+math.cos(a)*12, cy+math.sin(a)*12),
                       (cx+math.cos(a)*26, cy+math.sin(a)*26)], SUB, 2)

    elif kind == "empty":
        day = 1 - lt
        wc = (int(30+90*day), int(36+100*day), int(48+120*day))
        rounded(img, (cx+40, cy-110, cx+230, cy+90), (50,58,72), fill=wc, width=2)
        line(img, [(cx+135, cy-110), (cx+135, cy+90)], (50,58,72), 2)
        rounded(img, (cx-90, cy+40, cx-10, cy+90), DIM, fill=(20,24,32), width=2)
        soft_glow(img, cx-50, cy+58, 18, (255,90,90), 120)
        dot(img, cx-50, cy+58, 3, (255,110,110))

    elif kind in ("scale", "bom", "tipping"):
        sx, sy = cx, cy+70
        tilt = (lt-0.5)*18 if kind == "tipping" else 0
        a = math.radians(tilt)
        dr.line((sx, sy, sx, sy+96), fill=DIM, width=2)
        half = 200
        lx, ly = sx-half*math.cos(a), sy-half*math.sin(a)
        rx, ry = sx+half*math.cos(a), sy+half*math.sin(a)
        line(img, [(lx, ly), (rx, ry)], accent, 2)
        line(img, [(lx, ly), (lx, ly+14)], accent, 2)
        line(img, [(rx, ry), (rx, ry+14)], accent, 2)
        rounded(img, (lx-40, ly-22, lx+40, ly+22), accent, fill=(18,30,48), width=2)
        if kind == "bom":
            for i in range(4):
                if lt < i/5: continue
                dy = int((lt-i/5)*120)
                x = rx - 30 + (i%2)*36
                y = min(ry-10, cy-120+dy)
                dr.rectangle((x-12, y-10, x+12, y+10), fill=accent)
        if kind == "tipping":
            for i in range(7):
                x = cx-260+i*80
                y = cy-120 - int(lt*40) + (i%2)*16
                dr.text((x, y), "¥", font=f_note, fill=accent)

    elif kind in ("gimbal", "precision"):
        for r, c in [(110, DIM), (76, SUB), (44, accent)]:
            ring(img, cx, cy, r, c, 2)
        for i in range(6):
            a = math.radians(i*60 + t*20)
            line(img, [(cx+math.cos(a)*44, cy+math.sin(a)*44),
                       (cx+math.cos(a)*108, cy+math.sin(a)*108)], DIM, 2)
        if kind == "precision":
            for i in range(9):
                x = cx-150+i*38
                h = 12 if i%2 else 20
                line(img, [(x, cy+150), (x, cy+150-h)], SUB, 2)

    elif kind in ("data", "generalize"):
        # 极简：少量圆点矩阵（3x4），不是24个猫脸
        for i in range(4):
            for j in range(3):
                x = cx-135+i*90
                y = cy-70+j*70
                ring(img, x, y, 20, DIM, 2)
                dot(img, x, y, 4, SUB)
                if kind == "generalize":
                    mark = (i+j) % 3 != 0
                    if mark:
                        line(img, [(x+20, y+20), (x+30, y+32)], (150, 160, 175), 2)
                        line(img, [(x+30, y+32), (x+46, y+10)], (150, 160, 175), 2)
                    else:
                        line(img, [(x+18, y+10), (x+46, y+34)], (96, 102, 114), 2)
                        line(img, [(x+46, y+10), (x+18, y+34)], (96, 102, 114), 2)

    elif kind == "security":
        for i in range(3):
            ring(img, cx, cy, 56+i*28, accent if i==1 else DIM, 2)
        dot(img, cx, cy, 8, accent)

    elif kind == "verify":
        for i in range(4):
            x = cx-210+i*140
            line(img, [(x, cy-80), (x, cy+80)], DIM, 2)
        sy = cy-80 + (lt*(160))
        line(img, [(cx-230, sy), (cx+230, sy)], accent, 3)
        soft_glow(img, cx, sy, 40, accent, 40)

    elif kind == "mass":
        for i in range(6):
            z = i/5
            x = cx + (i-2.5)*34
            y = cy + 70 - z*120
            w, h = 46-z*28, 28-z*16
            rounded(img, (x-w, y-h, x+w, y+h), accent if i<3 else DIM,
                    fill=(18,30,48) if i<3 else None, width=2)
        ring(img, cx+230, cy-110, 40, DIM, 2)
        a = t*50
        line(img, [(cx+230, cy-110), (cx+230+math.cos(a)*34, cy-110+math.sin(a)*34)], accent, 2)

    elif kind == "screen":
        b = 18 + int(150*lt)
        rounded(img, (cx-200, cy-130, cx+200, cy+130), accent,
                fill=(b//3, b//2, b), width=2)
        soft_glow(img, cx, cy, 170, accent, int(10+40*lt))
        rounded(img, (cx-40, cy-24, cx+40, cy+24), DIM, width=2)

    elif kind == "phone":
        rounded(img, (cx-120, cy-230, cx+120, cy+230), DIM, fill=(16,20,28), width=2, radius=24)
        rounded(img, (cx-96, cy-96, cx+96, cy-16), accent, fill=(26,32,44), width=2, radius=14)
        ring(img, cx-62, cy-56, 14, accent, 2)
        line(img, [(cx-34, cy-66), (cx+60, cy-66)], SUB, 3)
        line(img, [(cx-34, cy-46), (cx+40, cy-46)], (90,96,108), 2)


def render_frame(t):
    img = Image.fromarray(BG.copy())
    shot = SHOTS[-1]
    for s in SHOTS:
        if s[0] <= t < s[1]:
            shot = s
            break
    start, end, kind, subtitle, note, label, accent = shot
    lt = (t - start) / max(0.001, end - start)
    draw_visual(img, kind, lt, t, accent)

    dr = ImageDraw.Draw(img)
    # 顶部章节标签（苹果式小字）
    dr.text((72, 62), label, font=f_label, fill=SUB)
    # 底部主字幕：大号细体，居中，字距舒展
    center_text(img, subtitle, H-150, f_sub, INK, spacing=1)
    if note:
        center_text(img, note, H-72, f_note, SUB, spacing=4)
    if t >= 138.5:
        dr.text((W-300, H-42), "本视频部分由 AI 生成", font=f_label, fill=SUB)
    return img


def make_audio():
    sr = 44100
    n = int(TOTAL*sr)
    t = np.arange(n)/sr
    pad = (0.5*np.sin(2*math.pi*55*t) + 0.3*np.sin(2*math.pi*110*t)
           + 0.18*np.sin(2*math.pi*164.81*t))
    env = 0.55 + 0.45*np.sin(2*math.pi*0.045*t)
    audio = pad*env*0.08
    for gt in [0,20,42,66,84,95,106,117,123,134]:
        i0 = int(gt*sr); i1 = min(n, i0+int(0.18*sr))
        seg = i1-i0
        if seg > 0:
            audio[i0:i1] += 0.14*np.sin(2*math.pi*660*t[i0:i1])*np.hanning(seg)
    audio[:sr] *= np.linspace(0,1,sr)
    audio[-2*sr:] *= np.linspace(1,0,2*sr)
    with wave.open(AUDIO,"wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(audio,-1,1)*32767).astype("<i2").tobytes())


def preview(t):
    out = os.path.join(HERE, "preview_min.png")
    render_frame(t).save(out)
    print("preview:", out)


def main():
    make_audio()
    cmd = ["ffmpeg","-y","-loglevel","error",
           "-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
           "-i",AUDIO,"-c:v","libx264","-preset","veryfast","-crf","22",
           "-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-shortest",OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total = int(TOTAL*FPS)
    for i in range(total):
        p.stdin.write(render_frame(i/FPS).tobytes())
        if i % (FPS*10)==0:
            print(f"render {i}/{total}", flush=True)
    p.stdin.close()
    print("ffmpeg exit:", p.wait())
    print("output:", OUT, os.path.getsize(OUT) if os.path.exists(OUT) else 0)


if __name__ == "__main__":
    if "--preview" in sys.argv:
        preview(float(sys.argv[sys.argv.index("--preview")+1]))
    else:
        main()
