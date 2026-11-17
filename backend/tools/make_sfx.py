"""Makes the Easy Go sound library with code: every sound is synthesized here, so there is no licence to worry about.
Run:  python3 make_sfx.py <output folder>
Writes mono 44.1 kHz 16-bit wav files (peak about -3 dBFS; the video mixer sets the real level per kind of sound)."""
import sys
import wave
from pathlib import Path

import numpy as np
from scipy import signal

SR = 44100
rng = np.random.default_rng(20261005)


def t_axis(sec):
    return np.arange(int(sec * SR)) / SR


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def sos_filter(x, kind, freq, order=4):
    freq = np.atleast_1d(freq)
    sos = signal.butter(order, freq if len(freq) > 1 else freq[0], btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def env_ad(sec, attack, decay_tau):
    t = t_axis(sec)
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-np.maximum(t - attack, 0) / decay_tau)


def fade(x, fin=0.01, fout=0.03):
    n = len(x)
    i, o = int(fin * SR), int(fout * SR)
    if i:
        x[:i] *= np.linspace(0, 1, i)
    if o:
        x[-o:] *= np.linspace(1, 0, o)
    return x


def normalize(x, peak_db=-3.0):
    x = x - np.mean(x)
    m = np.max(np.abs(x)) or 1.0
    return x * (10 ** (peak_db / 20) / m)


def save(folder, name, x):
    x = np.clip(normalize(x), -1, 1)
    with wave.open(str(folder / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


# ---------------------------------------------------------------- building blocks
def sweep_noise(sec, f_start, f_end, width=1.2, peak_at=0.55, bands=14, shape="gauss"):
    """Noise whose centre frequency moves from f_start to f_end: the classic whoosh."""
    base = noise(sec)
    t = t_axis(sec)
    prog = t / sec
    freqs = np.geomspace(150, 9000, bands * 2)
    out = np.zeros_like(base)
    centre = np.exp(np.log(f_start) + (np.log(f_end) - np.log(f_start)) * prog)       # moving centre, per sample
    for f in freqs:
        band = sos_filter(base, "bandpass", [f / 1.35, min(f * 1.35, SR / 2 - 100)], 2)
        gain = np.exp(-0.5 * ((np.log(f) - np.log(centre)) / (width * 0.28)) ** 2)
        out += band * gain
    amp = np.sin(np.pi * np.clip(prog / (2 * peak_at), 0, 0.5 * 2)) ** 2 if False else None
    # loudness: slow rise to the peak, quicker fall
    rise = np.clip(prog / peak_at, 0, 1) ** 1.6
    fall = np.clip((1 - prog) / (1 - peak_at), 0, 1) ** 1.3
    return out * rise * fall


def sine_decay(freq, sec, tau, phase=0.0):
    t = t_axis(sec)
    return np.sin(2 * np.pi * freq * t + phase) * np.exp(-t / tau)


def chirp_sine(f0, f1, sec, tau):
    t = t_axis(sec)
    f = f0 + (f1 - f0) * (t / sec)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.exp(-t / tau)


def place(dst, src, at):
    i = int(at * SR)
    if i >= len(dst):
        return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n]


def loopable(x, xfade=0.4):
    """Make a bed loop without a click: the end is cross-faded into the start."""
    n = int(xfade * SR)
    head, tail = x[:n].copy(), x[-n:].copy()
    ramp = np.linspace(0, 1, n)
    y = x[:-n].copy()
    y[:n] = head * ramp + tail * (1 - ramp)
    return y


# ---------------------------------------------------------------- the sounds
def whoosh_soft():
    return fade(sweep_noise(0.75, 300, 3200, 1.3, 0.55), 0.02, 0.08)


def whoosh_fast():
    return fade(sweep_noise(0.42, 500, 5500, 1.1, 0.5), 0.01, 0.05)


def whoosh_rise():
    return fade(sweep_noise(0.9, 200, 6500, 1.0, 0.8), 0.02, 0.04)


def whoosh_down():
    return fade(sweep_noise(0.7, 4500, 250, 1.2, 0.35), 0.01, 0.1)


def pop_in():
    return fade(chirp_sine(380, 950, 0.18, 0.05) + 0.25 * sos_filter(noise(0.18), "highpass", 2500) * env_ad(0.18, 0.001, 0.01), 0.002, 0.04)


def impact():
    sec = 1.3
    boom = chirp_sine(95, 38, sec, 0.35)
    body = sos_filter(noise(sec), "lowpass", 220) * env_ad(sec, 0.002, 0.18)
    click = sos_filter(noise(sec), "bandpass", [1500, 5000], 2) * env_ad(sec, 0.0005, 0.02) * 0.25
    return fade(boom * 1.0 + body * 0.9 + click, 0.001, 0.15)


def thump():
    sec = 0.5
    return fade(chirp_sine(120, 55, sec, 0.12) + 0.4 * sos_filter(noise(sec), "lowpass", 300) * env_ad(sec, 0.001, 0.06), 0.001, 0.08)


def ding():
    sec = 1.6
    x = sine_decay(1318, sec, 0.45) + 0.5 * sine_decay(1318 * 2.76, sec, 0.25) + 0.25 * sine_decay(1318 * 5.4, sec, 0.12)
    return fade(x, 0.001, 0.2)


def shimmer():
    sec = 1.8
    x = np.zeros(int(sec * SR))
    for k, f in enumerate([2093, 2637, 3136, 3951, 4699, 5588]):
        place(x, sine_decay(f, 1.0, 0.25) * (0.8 - 0.08 * k), 0.07 * k)
    return fade(x, 0.001, 0.3)


def sparkle():
    sec = 1.0
    x = np.zeros(int(sec * SR))
    for k in range(9):
        f = rng.choice([2349, 2794, 3136, 3520, 4186, 4699])
        place(x, sine_decay(f, 0.25, 0.06) * rng.uniform(0.4, 1.0), rng.uniform(0, 0.7))
    return fade(x, 0.001, 0.15)


def blips():
    sec = 1.1
    x = np.zeros(int(sec * SR))
    at = 0.0
    for _ in range(7):
        f = rng.uniform(900, 2600)
        beep = np.sin(2 * np.pi * f * t_axis(0.045)) * np.hanning(int(0.045 * SR))
        place(x, beep, at)
        at += rng.uniform(0.07, 0.16)
    return fade(x, 0.001, 0.05)


def typing():
    sec = 1.6
    x = np.zeros(int(sec * SR))
    at = 0.02
    while at < sec - 0.1:
        click = sos_filter(noise(0.03), "bandpass", [1800, 6500], 2) * env_ad(0.03, 0.0004, 0.006)
        click += 0.5 * sine_decay(rng.uniform(180, 320), 0.03, 0.008)
        place(x, click * rng.uniform(0.5, 1.0), at)
        at += rng.uniform(0.06, 0.15)
    return fade(x, 0.001, 0.05)


def tick():
    return fade(sos_filter(noise(0.08), "bandpass", [2000, 7000], 2) * env_ad(0.08, 0.0003, 0.008) + 0.4 * sine_decay(1800, 0.08, 0.01), 0.0005, 0.02)


def alarm():
    sec = 1.3
    x = np.zeros(int(sec * SR))
    for k in range(4):
        f = 880 if k % 2 == 0 else 660
        tone = np.sign(np.sin(2 * np.pi * f * t_axis(0.22))) * 0.4 + np.sin(2 * np.pi * f * t_axis(0.22))
        place(x, tone * np.hanning(len(tone)) ** 0.5, 0.3 * k)
    return fade(x, 0.002, 0.08)


def sonar():
    sec = 2.0
    return fade(sine_decay(1046, sec, 0.55) * 0.9 + 0.2 * sine_decay(2093, sec, 0.3), 0.003, 0.3)


def zap():
    sec = 0.9
    t = t_axis(sec)
    burst = noise(sec)
    gate = (rng.random(int(sec / 0.004)) > 0.35).astype(float)             # random on/off every 4 ms = crackle
    gate = np.repeat(gate, int(0.004 * SR) + 1)[: len(t)]
    gate = np.pad(gate, (0, len(t) - len(gate)))
    crack = sos_filter(burst, "highpass", 1800) * gate * env_ad(sec, 0.002, 0.16)
    buzz_f = 160 * np.exp(-t / 0.5) + 60
    buzz = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(buzz_f) / SR)) * env_ad(sec, 0.003, 0.28)
    snap = sos_filter(noise(sec), "bandpass", [3000, 9000], 2) * env_ad(sec, 0.0005, 0.02)
    return fade(0.9 * crack + 0.6 * buzz + 0.8 * snap, 0.0005, 0.15)


def crackle_short():
    sec = 1.5
    x = np.zeros(int(sec * SR))
    for _ in range(40):
        a = rng.uniform(0.0, sec - 0.05)
        pulse = sos_filter(noise(0.04), "bandpass", [rng.uniform(900, 2500), rng.uniform(3500, 8000)], 2) * env_ad(0.04, 0.0003, rng.uniform(0.003, 0.012))
        place(x, pulse * rng.uniform(0.2, 1.0), a)
    return fade(x, 0.002, 0.2)


def drip():
    sec = 0.7
    x = chirp_sine(750, 1900, 0.12, 0.035)
    out = np.zeros(int(sec * SR))
    place(out, x, 0.0)
    place(out, chirp_sine(600, 1400, 0.1, 0.03) * 0.35, 0.27)
    place(out, sine_decay(2600, 0.1, 0.01) * 0.2, 0.002)
    return fade(out, 0.001, 0.1)


def bubbles():
    sec = 1.6
    x = np.zeros(int(sec * SR))
    for _ in range(11):
        f0 = rng.uniform(300, 1100)
        place(x, chirp_sine(f0, f0 * rng.uniform(1.6, 2.4), 0.12, 0.03) * rng.uniform(0.3, 1.0), rng.uniform(0, sec - 0.2))
    return fade(x, 0.001, 0.2)


def splash():
    sec = 1.0
    body = sos_filter(noise(sec), "bandpass", [400, 4500], 2) * env_ad(sec, 0.003, 0.14)
    x = body.copy()
    for _ in range(8):
        f0 = rng.uniform(500, 1500)
        place(x, chirp_sine(f0, f0 * 2, 0.1, 0.03) * rng.uniform(0.15, 0.45), rng.uniform(0.02, 0.5))
    return fade(x, 0.001, 0.2)


def thunder():
    sec = 4.0
    x = sos_filter(noise(sec), "lowpass", 170, 4)
    env = np.zeros_like(x)
    t = t_axis(sec)
    for start, amp, tau in [(0.05, 1.0, 0.5), (0.55, 0.7, 0.6), (1.2, 0.8, 0.8), (2.0, 0.4, 0.9)]:
        env += amp * np.clip((t - start) / 0.12, 0, 1) * np.exp(-np.maximum(t - start, 0) / tau)
    crack = sos_filter(noise(sec), "bandpass", [800, 3500], 2) * env_ad(sec, 0.001, 0.07) * 0.5
    return fade(x * env + crack, 0.002, 0.8)


def bed_wind():
    sec = 10.0
    a, b = sos_filter(noise(sec), "bandpass", [200, 700], 2), sos_filter(noise(sec), "bandpass", [600, 1800], 2)
    t = t_axis(sec)
    lfo1, lfo2 = 0.55 + 0.45 * np.sin(2 * np.pi * 0.17 * t + 1), 0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + 4)
    return loopable(a * lfo1 + 0.6 * b * lfo2)


def bed_rain():
    sec = 10.0
    x = sos_filter(noise(sec), "highpass", 1200, 2) * 0.6 + sos_filter(noise(sec), "bandpass", [4000, 9000], 2) * 0.5
    for _ in range(220):
        a = rng.uniform(0, sec - 0.03)
        place(x, sos_filter(noise(0.02), "highpass", 2500) * env_ad(0.02, 0.0003, 0.004) * rng.uniform(0.3, 1.0) * 1.5, a)
    return loopable(x)


def bed_water():
    sec = 10.0
    t = t_axis(sec)
    x = sos_filter(noise(sec), "bandpass", [250, 2200], 2)
    wob = 0.7 + 0.3 * np.sin(2 * np.pi * 0.8 * t) * np.sin(2 * np.pi * 0.23 * t + 2)
    x = x * wob
    for _ in range(60):
        f0 = rng.uniform(500, 1500)
        place(x, chirp_sine(f0, f0 * 1.8, 0.08, 0.02) * rng.uniform(0.1, 0.5) * 0.6, rng.uniform(0, sec - 0.12))
    return loopable(x)


def bed_hum():
    sec = 10.0
    t = t_axis(sec)
    x = sum(np.sin(2 * np.pi * 50 * k * t + k) / k for k in range(1, 9))
    x = x * (0.8 + 0.2 * np.sin(2 * np.pi * 0.6 * t)) + 0.05 * sos_filter(noise(sec), "bandpass", [2000, 6000], 2)
    return loopable(x)


def bed_machine():
    sec = 10.0
    t = t_axis(sec)
    saw = signal.sawtooth(2 * np.pi * 70 * t)
    x = sos_filter(saw, "lowpass", 600, 2) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.3 * t)) + 0.15 * sos_filter(noise(sec), "bandpass", [300, 1200], 2)
    for k in range(int(sec / 0.3)):
        place(x, sos_filter(noise(0.02), "bandpass", [1500, 4500], 2) * env_ad(0.02, 0.0003, 0.005) * 0.5, k * 0.3)
    return loopable(x)


def bed_space():
    sec = 10.0
    t = t_axis(sec)
    x = sos_filter(noise(sec), "lowpass", 400, 2) * 0.5
    x += 0.5 * np.sin(2 * np.pi * 110 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.1 * t))
    x += 0.35 * np.sin(2 * np.pi * 164.8 * t + 1) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t + 2))
    return loopable(x)


SOUNDS = {
    # name: (function, kind)   kind: cut = used on picture changes, event = one short sound, bed = quiet loop under a whole scene
    "whoosh_soft": whoosh_soft, "whoosh_fast": whoosh_fast, "whoosh_rise": whoosh_rise, "whoosh_down": whoosh_down,
    "pop_in": pop_in, "impact": impact, "thump": thump, "ding": ding, "shimmer": shimmer, "sparkle": sparkle,
    "blips": blips, "typing": typing, "tick": tick, "alarm": alarm, "sonar": sonar, "zap": zap, "crackle": crackle_short,
    "drip": drip, "bubbles": bubbles, "splash": splash, "thunder": thunder,
    "bed_wind": bed_wind, "bed_rain": bed_rain, "bed_water": bed_water, "bed_hum": bed_hum, "bed_machine": bed_machine,
    "bed_space": bed_space,
}


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, fn in SOUNDS.items():
        save(out, name, fn())
        print("made", name)
