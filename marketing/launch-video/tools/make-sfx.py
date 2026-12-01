"""Synthesizes the film's sound effects from arithmetic (no third-party audio, so no licence).
Same recipes as the saas-product-demo-video skill's make-sfx.sh, in numpy.
Usage: python tools/make-sfx.py public/audio/sfx"""
import sys, os
import numpy as np, soundfile as sf
SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(SR * d)) / SR
def fade_out(x, start, dur):
    t = t_(len(x) / SR); g = np.clip(1 - (t - start) / dur, 0, 1); return x * np.where(t < start, 1, g)
def lowpass(x, f):
    a = np.exp(-2 * np.pi * f / SR); y = np.zeros_like(x); p = 0.0
    for i, v in enumerate(x): p = (1 - a) * v + a * p; y[i] = p
    return y
def highpass(x, f): return x - lowpass(x, f)
def noise(n): return rng.uniform(-1, 1, n)
def save(name, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.92
    sf.write(os.path.join(out, name + '.wav'), x.astype(np.float32), SR, subtype='PCM_16')
    peak = np.argmax(np.abs(x)); print(f"{name}.wav {len(x)/SR:.2f}s lead {peak/SR:.3f}s")

t = t_(0.7)
save('thump', fade_out(lowpass(0.9 * np.sin(2*np.pi*52*t) * np.exp(-8*t) + 0.35 * noise(len(t)) * np.exp(-35*t), 900), 0.55, 0.15))
t = t_(0.9)
save('ping', fade_out(0.55*np.sin(2*np.pi*1760*t)*np.exp(-5*t) + 0.25*np.sin(2*np.pi*2637*t)*np.exp(-8*t), 0.6, 0.3))
t = t_(0.1)
save('click', highpass(0.7*noise(len(t))*np.exp(-260*t) + 0.4*np.sin(2*np.pi*1400*t)*np.exp(-90*t), 1200))
