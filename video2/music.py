#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""为《一个失败的 AI 摄像头》生成原创配乐（96 BPM 左右的温暖电子氛围）。
纯合成：pad + 拨弦琶音 + 低音 + 轻鼓 + 转场 whoosh；不依赖任何外部素材。
"""
import math
import wave
import numpy as np

SR = 44100
DUR = 136.0
N = int(DUR * SR)
rng = np.random.default_rng(20261221)

L = np.zeros(N, dtype=np.float32)
R = np.zeros(N, dtype=np.float32)


def mtof(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def add(arr, start, pan=0.0, gain=1.0):
    i0 = int(round(start * SR))
    if i0 >= N:
        return
    if i0 < 0:
        arr = arr[-i0:]
        i0 = 0
    i1 = min(N, i0 + len(arr))
    seg = np.asarray(arr[: i1 - i0], dtype=np.float32) * gain
    gl = math.cos((pan + 1.0) * math.pi / 4.0)
    gr = math.sin((pan + 1.0) * math.pi / 4.0)
    L[i0:i1] += seg * gl * 1.4142
    R[i0:i1] += seg * gr * 1.4142


def pluck(freq, dur=1.2, bright=1.0):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    x = (
        np.sin(2 * math.pi * freq * t)
        + 0.42 * bright * np.sin(2 * math.pi * freq * 2.0 * t) * np.exp(-t * 3.0)
        + 0.18 * bright * np.sin(2 * math.pi * freq * 3.0 * t) * np.exp(-t * 5.0)
    )
    env = np.minimum(1.0, t / 0.004) * np.exp(-t * 2.6)
    return x * env


def bell(freq, dur=2.4):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    x = (
        np.sin(2 * math.pi * freq * t) * np.exp(-t * 1.8)
        + 0.5 * np.sin(2 * math.pi * freq * 2.01 * t) * np.exp(-t * 3.0)
        + 0.25 * np.sin(2 * math.pi * freq * 3.0 * t) * np.exp(-t * 4.0)
    )
    env = np.minimum(1.0, t / 0.008)
    return x * env


def pad(freq, dur=2.8, detune=0.0):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    f = freq * (1.0 + detune)
    x = (
        0.55 * np.sin(2 * math.pi * f * t)
        + 0.30 * np.sin(2 * math.pi * f * 2.0 * t + 0.4)
        + 0.14 * np.sin(2 * math.pi * f * 3.0 * t + 1.1)
        + 0.08 * np.sin(2 * math.pi * f * 4.0 * t + 2.0)
    )
    env = np.minimum(1.0, t / 0.9) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.9))
    return x * env


def bass(freq, dur=0.8):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    x = np.sin(2 * math.pi * freq * t) + 0.25 * np.sin(2 * math.pi * freq * 2.0 * t)
    env = np.minimum(1.0, t / 0.012) * np.exp(-t * 2.2)
    return x * env


def kick(dur=0.42):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    f = 45.0 + 95.0 * np.exp(-t * 26.0)
    ph = 2 * math.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 8.5)
    return x


def hat(dur=0.09, bright=1.0):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    n = rng.standard_normal(len(t)).astype(np.float32)
    n = np.append(n[0], np.diff(n))
    return n * np.exp(-t * 55.0) * (0.5 + 0.5 * bright)


def snare(dur=0.22):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    n = rng.standard_normal(len(t)).astype(np.float32)
    n = n - np.convolve(n, np.ones(24) / 24.0, mode="same")
    x = n * np.exp(-t * 18.0) + 0.35 * np.sin(2 * math.pi * 185 * t) * np.exp(-t * 22.0)
    return x


def whoosh(dur=0.8):
    t = np.arange(int(dur * SR), dtype=np.float32) / SR
    n = rng.standard_normal(len(t)).astype(np.float32)
    # 简单低通（滑动平均）做柔和扫频感
    k = 60
    n = np.convolve(n, np.ones(k) / k, mode="same")
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    sweep = np.sin(2 * math.pi * (200 + 700 * t / dur) * t) * 0.25
    return (n * 0.8 + sweep) * env


CHORDS = {
    "F": [53, 57, 60, 65],
    "Fmaj7": [53, 57, 60, 64],
    "C": [48, 55, 60, 64],
    "G": [55, 59, 62, 67],
    "Am": [57, 60, 64, 69],
    "Am7": [57, 60, 64, 67],
    "Dm7": [50, 57, 60, 65],
    "Bb": [46, 53, 58, 62],
    "Em7": [52, 59, 62, 67],
}
CHORD_ROOTS = {
    "F": 41, "Fmaj7": 41, "C": 36, "G": 43, "Am": 45, "Am7": 45, "Dm7": 38, "Bb": 34, "Em7": 40,
}
SECTIONS = [
    # start, end, chords, arp(0..1), pad, bass, drums(0/1/2), bells, lush
    (0, 10, ["Fmaj7", "Am7"], 0.55, 0.050, 0.55, 0, 0, 1.0),
    (10, 21, ["Fmaj7", "G", "Am7", "C"], 0.95, 0.042, 0.85, 1, 0, 0.9),
    (21, 27, ["Dm7", "Am7"], 0.35, 0.055, 0.60, 0, 0, 1.15),
    (27, 40, ["Dm7", "Bb", "F", "C"], 0.95, 0.036, 0.90, 2, 0, 0.9),
    (40, 52, ["F", "C", "G", "Am7"], 1.0, 0.034, 0.90, 2, 0, 0.9),
    (52, 65, ["Dm7", "Bb", "F", "C"], 0.92, 0.036, 0.90, 2, 0, 0.95),
    (65, 77, ["F", "G", "Am7", "C"], 0.95, 0.034, 0.90, 2, 0, 0.9),
    (77, 89, ["Am7", "F", "C", "G"], 0.95, 0.036, 0.90, 2, 1, 1.0),
    (89, 100, ["F", "C", "G", "Am7"], 1.0, 0.034, 0.92, 2, 0, 0.9),
    (100, 115, ["Fmaj7", "C", "Dm7", "Bb"], 0.55, 0.046, 0.55, 0, 0, 1.0),
    (115, 126, ["F", "G", "Am7", "C"], 1.0, 0.036, 0.95, 2, 0, 0.95),
    (126, 136, ["Fmaj7", "C", "Fmaj7", "C"], 0.45, 0.052, 0.45, 0, 0, 1.05),
]

BAR = 2.4  # 100 BPM, 4/4

for (s0, s1, chords, arp_amt, pad_amp, bass_amt, drums, bells, lush) in SECTIONS:
    nbars = int(math.ceil((s1 - s0) / BAR))
    for b in range(nbars):
        t0 = s0 + b * BAR
        if t0 >= s1:
            break
        chord = chords[b % len(chords)]
        notes = CHORDS[chord]
        root = CHORD_ROOTS[chord]
        bar_end = min(s1, t0 + BAR)
        # Pad: 左右各一层微失谐
        for m in notes:
            f = mtof(m)
            add(pad(f, 2.9, 0.0008), t0, pan=-0.38, gain=pad_amp * lush)
            add(pad(f, 2.9, -0.0008), t0, pan=0.38, gain=pad_amp * lush)
        # Bass
        if bass_amt > 0:
            add(bass(mtof(root), 0.9), t0, pan=0.0, gain=0.085 * bass_amt)
            add(bass(mtof(root), 0.55), t0 + 1.2, pan=0.0, gain=0.060 * bass_amt)
            if drums >= 1:
                add(bass(mtof(root + 7), 0.4), t0 + 1.8, pan=0.0, gain=0.035 * bass_amt)
        # Arp 8 分音符
        pattern = [0, 1, 2, 3, 2, 1, 2, 3]
        if arp_amt > 0:
            for k in range(8):
                tt = t0 + k * 0.3
                if tt >= bar_end - 0.02:
                    break
                mm = notes[pattern[k % 8]] + (12 if k in (3, 7) else 0)
                a = 0.055 * arp_amt * (1.0 if k % 2 == 0 else 0.72)
                add(pluck(mtof(mm), 1.0, 0.9), tt, pan=(-0.35 if k % 2 == 0 else 0.35), gain=a)
                if k == 4:
                    add(pluck(mtof(mm + 12), 0.7, 0.7), tt + 0.02, pan=0.0, gain=a * 0.45)
        # 鼓
        if drums >= 1:
            for beat in range(4):
                bt = t0 + beat * 0.6
                if bt >= bar_end - 0.02:
                    break
                if drums == 2 or (beat in (1, 3)):
                    add(snare(), bt, pan=0.05, gain=0.030)
                add(kick(), bt, pan=0.0, gain=0.085 if beat in (0, 2) else 0.060)
            for k in range(8):
                ht = t0 + k * 0.3
                if ht >= bar_end - 0.02:
                    break
                add(hat(0.08, 0.6 if k % 2 else 1.0), ht, pan=(0.22 if k % 2 else -0.22), gain=0.018 if drums == 1 else 0.026)
        # 铃声点缀
        if bells:
            if b % 2 == 0:
                mm = notes[2] + 24
                add(bell(mtof(mm), 2.6), t0 + 0.6, pan=0.3, gain=0.020)
            else:
                mm = notes[3] + 24
                add(bell(mtof(mm), 2.2), t0 + 1.5, pan=-0.3, gain=0.016)

# 转场 whoosh
for cut in [0, 10, 21, 27, 40, 52, 65, 77, 89, 100, 115, 126]:
    add(whoosh(0.85), cut - 0.42, pan=-0.15, gain=0.070)
    add(whoosh(0.85), cut - 0.42, pan=0.15, gain=0.070)
# 若干轻柔点击（对应卡片 / 章节进度）
for cut in [10, 21, 27, 40, 52, 65, 77, 89, 100, 115, 126]:
    add(pluck(mtof(84), 0.6, 0.6), cut + 0.02, pan=0.0, gain=0.028)
    add(pluck(mtof(88), 0.6, 0.6), cut + 0.10, pan=0.0, gain=0.020)

# 主处理：去直流、软限幅、淡入淡出
mixL = L.astype(np.float64)
mixR = R.astype(np.float64)
mixL -= np.mean(mixL)
mixR -= np.mean(mixR)
# 简单高频滚降 + 暖声（一阶低通）
def lowpass_once(x, a=0.22):
    y = np.empty_like(x)
    acc = 0.0
    # 向量化近似：一阶 IIR 不好向量化，用卷积核替代
    k = a
    kernel = (1 - k) * (k ** np.arange(48))
    kernel /= kernel.sum()
    return np.convolve(x, kernel, mode="same")
mixL = lowpass_once(mixL, 0.30)
mixR = lowpass_once(mixR, 0.30)
# 轻微空间感：交错延迟
delay1 = int(0.21 * SR)
delay2 = int(0.37 * SR)
L2 = mixL.copy(); R2 = mixR.copy()
L2[delay1:] += mixR[:-delay1] * 0.14
R2[delay2:] += mixL[:-delay2] * 0.11
# 淡入淡出
fade_in = int(0.9 * SR)
fade_out = int(2.6 * SR)
env = np.ones(N)
env[:fade_in] = np.linspace(0, 1, fade_in) ** 0.7
env[-fade_out:] = np.linspace(1, 0, fade_out) ** 1.2
L2 *= env; R2 *= env
# 归一化
peak = max(np.max(np.abs(L2)), np.max(np.abs(R2)))
if peak > 0:
    L2 *= 0.86 / peak; R2 *= 0.86 / peak
# 软限幅
L2 = np.tanh(L2 * 1.05) / 1.05
R2 = np.tanh(R2 * 1.05) / 1.05
stereo = np.stack([L2, R2], axis=1)
pcm = np.clip(stereo * 32767.0, -32768, 32767).astype("<i2")
with wave.open("bgm.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
rms = float(np.sqrt(np.mean(stereo ** 2)))
print("bgm.wav written", N / SR, "s, peak", float(np.max(np.abs(stereo))), "rms", rms)
