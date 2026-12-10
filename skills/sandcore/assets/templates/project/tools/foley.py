# python3 tools/foley.py <frames dir> <out.wav> [fps]
# Sand on glass: a granular hiss whose loudness follows how much sand moved in each frame
# (frame-to-frame change), plus a faint room tone. No samples; everything is synthesised.
import sys, os, wave
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
fps = float(sys.argv[3]) if len(sys.argv) > 3 else 24
files = sorted(f for f in os.listdir(src) if f.endswith('.jpg'))
prev, act = None, []
for f in files:
    a = np.asarray(Image.open(os.path.join(src, f)).convert('L').resize((240, 135)), dtype=np.float32) / 255
    if prev is None: act.append(0.0)
    else:
        d = np.abs(a - prev)
        # many small local changes = sand moving; a whole-frame shift (camera, light) is mostly uniform
        act.append(float(np.mean(d > 0.04)) - 0.6 * float(np.mean(d > 0.004) > 0.9))
    prev = a
act = np.clip(np.array(act), 0, None)
act = act / (np.percentile(act, 97) + 1e-6)
act = np.clip(act, 0, 1.4) ** 0.7

sr = 48000
n = int(len(files) / fps * sr)
t = np.arange(n) / sr
env = np.interp(t, np.arange(len(act)) / fps, act)
k = int(sr * 0.06); env = np.convolve(env, np.ones(k) / k, mode='same')
rng = np.random.default_rng(7)

def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr)
    X *= np.exp(-((np.log(f + 1) - np.log((lo * hi) ** 0.5)) / np.log(hi / lo) * 2.2) ** 2)
    return np.fft.irfft(X, len(x))

hiss = band(rng.standard_normal(n), 1800, 9000)
grains = band((rng.random(n) < 0.004 + 0.03 * env) * rng.standard_normal(n), 2500, 12000)
rub = band(rng.standard_normal(n), 300, 1400)
room = band(rng.standard_normal(n), 60, 400)
sig = (hiss / hiss.std() * 0.55 + grains / (grains.std() + 1e-9) * 0.5) * env + rub / rub.std() * 0.18 * env ** 1.5 + room / room.std() * 0.012
fade = np.minimum(1, np.minimum(t / 0.5, (t[-1] - t) / 1.5))
sig *= fade
sig = np.tanh(sig * 0.6) * 0.5
st = np.stack([sig, np.roll(sig, 31) * 0.96], 1)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
print(out, f'{n / sr:.1f}s', 'peak', float(np.abs(st).max()))
