"""
Generates Visibloom's sound assets from scratch (pure synthesis, no samples).

Because every sample is computed here, the output is original work owned by
the project -- no third-party licence or attribution needed.

  public/audio/ambient.mp3  -- ~48s seamless warm ambient loop (background music)
  public/audio/win.mp3      -- ~3s celebratory "you won!" fanfare (tour's last step)

Run:  python3 scripts/gen_audio.py   (needs numpy + ffmpeg with libmp3lame)
"""
import os
import subprocess
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
rng = np.random.default_rng(7)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def adsr(n, a, d, s, r):
    """Envelope of n samples; a/d/r in seconds, s = sustain level."""
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    sus = max(n - a - d - r, 0)
    env = np.concatenate([
        np.linspace(0, 1, a, endpoint=False),
        np.linspace(1, s, d, endpoint=False),
        np.full(sus, s),
        np.linspace(s, 0, r),
    ])
    return np.pad(env, (0, max(0, n - len(env))))[:n]


def onepole_lp(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def reverb(x, seconds=2.6, mix=0.35, seed=0):
    """Convolution reverb with a decaying-noise impulse response (per channel)."""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros((x.shape[0] + n, 2))
    for ch in range(2):
        ir = r.standard_normal(n) * np.exp(-t * 6.0 / seconds)
        ir = onepole_lp(ir, 5000)
        ir /= np.sqrt(np.sum(ir ** 2))
        L = x.shape[0] + n
        size = 1 << int(np.ceil(np.log2(L)))
        wet = np.fft.irfft(np.fft.rfft(x[:, ch], size) * np.fft.rfft(ir, size), size)[:L]
        out[:, ch] = wet * mix
        out[: x.shape[0], ch] += x[:, ch] * (1 - mix)
    return out


def place(buf, sig, start, pan=0.0):
    """Mix mono sig into stereo buf at sample `start`, wrapping (for seamless loops)."""
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    idx = (np.arange(len(sig)) + start) % buf.shape[0]
    np.add.at(buf[:, 0], idx, sig * l)
    np.add.at(buf[:, 1], idx, sig * r)


def write_mp3(name, stereo, kbps=128):
    stereo = stereo / (np.max(np.abs(stereo)) + 1e-9) * 0.89
    pcm = (stereo * 32767).astype(np.int16)
    wav_path = os.path.join(OUT, name + ".wav")
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    mp3 = os.path.join(OUT, name + ".mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path,
                    "-codec:a", "libmp3lame", "-b:a", f"{kbps}k", mp3], check=True)
    os.remove(wav_path)
    print("wrote", os.path.relpath(mp3), f"{len(stereo) / SR:.1f}s")


# --------------------------------------------------------------------------
# Ambient loop: 72 bpm, 16 bars of 4/4, warm major-7 progression in D.
# --------------------------------------------------------------------------
def ambient():
    bpm = 72
    beat = 60 / bpm
    bar = 4 * beat
    bars = 16
    n = int(bars * bar * SR)
    buf = np.zeros((n, 2))

    # (root for bass, chord tones) -- Dmaj9, Bm9, Gmaj9, A6sus  (x2 bars each, twice)
    prog = [
        (38, [62, 66, 69, 73, 76]),
        (35, [59, 62, 66, 69, 73]),
        (31, [55, 62, 66, 69, 71]),
        (33, [57, 62, 64, 66, 69]),
    ]

    # Pad: soft additive tones, detuned pairs, long attack/release, wrapped for looping.
    for b in range(0, bars, 2):
        root, chord = prog[(b // 2) % 4]
        start = int(b * bar * SR)
        dur = 2 * bar + 1.6
        m = int(dur * SR)
        t = np.arange(m) / SR
        env = adsr(m, 1.4, 0.5, 0.85, 1.8)
        for i, note in enumerate(chord):
            f = hz(note)
            sig = np.zeros(m)
            for det in (-4, 4):
                ff = f * 2 ** (det / 1200)
                sig += np.sin(2 * np.pi * ff * t) + 0.25 * np.sin(4 * np.pi * ff * t + 1)
            sig *= env * 0.05
            place(buf, sig, start, pan=(i - 2) * 0.25)
        # sub bass
        bass = np.sin(2 * np.pi * hz(root + 12) * t) * adsr(m, 0.3, 0.6, 0.7, 1.5) * 0.11
        place(buf, bass, start)

    # Bell arpeggio (8th notes, sparse pattern) + dotted-8th echo.
    pattern = [0, 2, 4, 3, 1, 3, 4, 2]
    for b in range(bars):
        _, chord = prog[(b // 2) % 4]
        tones = chord + [chord[1] + 12]
        for k in range(8):
            if (b * 8 + k) % 7 == 5:  # leave space
                continue
            note = tones[pattern[k] % len(tones)] + 12
            m = int(1.6 * SR)
            t = np.arange(m) / SR
            f = hz(note)
            sig = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2.01 * f * t)) * np.exp(-t * 3.2)
            sig *= np.minimum(1, t / 0.004) * 0.045 * (0.75 + 0.25 * rng.random())
            s = int((b * bar + k * beat / 2) * SR)
            pan = 0.35 if k % 2 else -0.35
            place(buf, sig, s, pan)
            place(buf, sig * 0.35, s + int(0.75 * beat * SR), -pan)

    # Soft shaker on off-beats.
    for i in range(bars * 4):
        m = int(0.09 * SR)
        noise = rng.standard_normal(m) * np.exp(-np.arange(m) / SR * 45)
        noise = noise - onepole_lp(noise, 6000)  # high-pass-ish
        place(buf, noise * 0.012, int((i * beat + beat / 2) * SR), 0.2)

    wet = reverb(buf, seconds=3.0, mix=0.4, seed=1)
    tail = wet[n:]
    wet = wet[:n].copy()
    wet[: len(tail)] += tail  # wrap reverb tail -> seamless loop
    write_mp3("ambient", wet, kbps=128)


# --------------------------------------------------------------------------
# Win fanfare: riser whoosh -> brassy C-E-G -> big C major chord + sparkles.
# --------------------------------------------------------------------------
def brass(f, dur, amp):
    m = int(dur * SR)
    t = np.arange(m) / SR
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.3)
    phase = 2 * np.pi * np.cumsum(f * vib) / SR
    sig = sum((0.85 ** h) * np.sin(h * phase) / h ** 0.5 for h in range(1, 9))
    return sig * adsr(m, 0.02, 0.12, 0.7, min(0.4, dur * 0.4)) * amp


def win():
    dur = 3.2
    n = int(dur * SR)
    buf = np.zeros((n, 2))

    # whoosh riser
    m = int(0.45 * SR)
    t = np.arange(m) / SR
    noise = rng.standard_normal(m)
    lp = onepole_lp(noise, 1800) - onepole_lp(noise, 300)
    place(buf, lp * (t / t[-1]) ** 2 * 0.5, 0)

    # pickup notes (G4, C5, E5) then G5 hit
    t0 = 0.40
    seq = [(67, 0.0, 0.14), (72, 0.13, 0.14), (76, 0.26, 0.14), (79, 0.39, 0.22)]
    for note, at, d in seq:
        place(buf, brass(hz(note), d + 0.15, 0.22), int((t0 + at) * SR), 0.0)
        place(buf, brass(hz(note - 12), d + 0.15, 0.10), int((t0 + at) * SR), 0.0)

    # final chord: C major, wide
    ct = t0 + 0.62
    for i, note in enumerate([48, 60, 64, 67, 72, 76, 84]):
        place(buf, brass(hz(note), 1.9, 0.13 if note > 50 else 0.2), int(ct * SR), (i - 3) * 0.22)

    # sparkle chimes cascading upward
    for k in range(14):
        note = [84, 88, 91, 96][k % 4] + (12 if k > 9 else 0)
        m = int(0.9 * SR)
        t = np.arange(m) / SR
        f = hz(note)
        sig = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 9)) * np.exp(-t * 5)
        place(buf, sig * 0.07, int((ct + 0.05 + k * 0.07) * SR), rng.uniform(-0.8, 0.8))

    # cymbal-ish swell on the chord
    m = int(1.6 * SR)
    t = np.arange(m) / SR
    cym = rng.standard_normal(m)
    cym = (cym - onepole_lp(cym, 7000)) * np.exp(-t * 2.8) * 0.12
    place(buf, cym, int(ct * SR), 0.3)

    out = reverb(buf, seconds=1.8, mix=0.25, seed=2)[:n]
    fade = int(0.25 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    write_mp3("win", out, kbps=160)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    ambient()
    win()
