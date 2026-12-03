#!/usr/bin/env python3
"""Makes Learn with me's phonics sounds: src/phonics/<sound>.mp3, one short clip per sound, in an American voice.

    python3 tools/phonics_sounds.py              # all of them, American (src/phonics/us)
    python3 tools/phonics_sounds.py b,d,sh       # just these
    python3 tools/phonics_sounds.py --uk         # the British set (src/phonics/uk)

A text-to-speech voice can't say a sound on its own ("b" comes out as "bee"), so each sound is recorded inside a
short word ("bat") with ElevenLabs and cut out by its shape: the burst of a b, the hiss of an s, the voiced part
of a vowel. Sounds a teacher stretches (mmm, nnn, shhh) are recorded held. Long vowels (a_e…) are the vowel
saying its name. Names: lower case for the short vowels and consonants, a_e i_e o_e u_e for the long vowels
(a Mac's disk doesn't tell A.mp3 from a.mp3). Bossy r (ar, or, er) is the vowel and its r as one sound;
vowel teams (ai, ee, oa, igh…) use the long vowels, so they need no clips of their own. The voices are ElevenLabs' stock voices: "Rachel" (American)
and "Alice" (British).

Needs ffmpeg, and an ElevenLabs API key in the macOS Keychain (service "elevenlabs-api-key"), read at each
request and never printed or saved. Listen to every clip after a change: build.py puts them in the page.
"""
import json, os, subprocess, sys, urllib.request, array, math
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
UK = "--uk" in sys.argv; sys.argv = [a for a in sys.argv if a != "--uk"]
ACCENT = "uk" if UK else "us"
OUT = HERE / "src" / "phonics" / ACCENT
VOICE = "Xb7hH8MSUJpSbSDYk0k2" if UK else "21m00Tcm4TlvDq8ikWAM"
MODEL = "eleven_multilingual_v2"
PLAN = {  # id: (source, kind)  source "w:<word>" = a recorded word, "h:<text>" = a held sound
 "a": ("w:hat", "vmid"), "e": ("w:pet", "vmid"), "i": ("w:hit", "vmid"), "o": ("w:hot", "vmid"), "u": ("w:hut", "vmid"),
 "a_e": ("w:bay", "vend"), "e_e": ("w:bee", "vend"), "i_e": ("w:buy", "vend"), "o_e": ("w:go", "vend"), "u_e": ("w:cue", "vend"),
 "m": ("h:Mmmm.", "held"), "n": ("h:Nnnn.", "held"), "l": ("h:Llll.", "held"), "r": ("h:Rrrr.", "held"),
 "z": ("h:Zzzz.", "held"), "v": ("h:Vvvv.", "held"), "sh": ("h:Shhhh.", "held"),
 "s": ("w:sat", "fini"), "f": ("w:puff", "ffin"), "th": ("w:bath", "ffin"),
 "h": ("w:hut" if UK else "w:hat", "fini"), "ch": ("w:chip", "fini"),
 "b": ("w:bat", "stop"), "d": ("w:dip", "stop"), "g": ("w:gap", "stop"), "p": ("w:pat", "stop"), "t": ("w:tap", "stop"), "k": ("w:kit", "stop"),
 "j": ("w:jet", "glide"), "w": ("w:wet", "glide"), "y": ("w:yes", "glide"), "qu": ("w:quit", "glide"),
 "x": ("w:box", "xend"), "ng": ("w:sing", "ngend"),
 # bossy r: the vowel and its r together, as the words "are" and "or" say them, and the "er" of "her"
 "ar": ("w:are", "held"), "or": ("w:or", "held"), "er": ("w:her", "vend"),
}
ONLY = sys.argv[1].split(",") if len(sys.argv) > 1 else None
WORK = HERE / "build" / "phonics" / ACCENT; WORK.mkdir(parents=True, exist_ok=True); OUT.mkdir(exist_ok=True)
def get(src):
    kind, text = src.split(":", 1); p = str(WORK / f"{kind}_{text.strip('.').lower()}.mp3")
    if os.path.exists(p): return p
    key = subprocess.run(["security", "find-generic-password", "-s", "elevenlabs-api-key", "-w"], capture_output=True, text=True, check=True).stdout.strip()
    body = {"text": text if kind == "h" else text + ".", "model_id": MODEL, "voice_settings": {"stability": 0.9, "similarity_boost": 0.8}}
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128", data=json.dumps(body).encode(), headers={"xi-api-key": key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r: open(p, "wb").write(r.read())
    return p
def feats(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    a = array.array("h", raw); n = 160; peak = max(1, max(abs(x) for x in a)); F = []
    for i in range(0, len(a) - n, n):
        f = a[i:i+n]; r = math.sqrt(sum(x*x for x in f) / n) / peak
        z = sum(1 for j in range(1, n) if (f[j] >= 0) != (f[j-1] >= 0)) / n
        F.append((r, z))
    return F
def cut(F, kind):
    on = next(i for i, (r, z) in enumerate(F) if r > 0.03)
    last = max(i for i, (r, z) in enumerate(F) if r > 0.03)
    def von(start):  # where the vowel comes in: a loud, smooth frame that jumps above what came before
        for i in range(start + 2, len(F)):
            r, z = F[i]; prev = [x[0] for x in F[start:i]]
            if z < 0.2 and r > 0.12 and r >= 1.4 * (sum(prev) / len(prev)): return i
        return start + 8
    if kind == "held": return on, last + 1, 1.0
    if kind == "stop":  # the burst (and puff of air) and the first breath of the vowel, no "uh"
        v = next((i for i in range(on + 1, len(F)) if F[i][1] < 0.2 and F[i][0] > 0.12), on + 3)
        return max(0, on - 1), max(v + 3, on + 5), 1.0
    if kind == "glide": v = von(on); return on, max(v + 1, on + 12), 1.0
    if kind == "fini":
        e = next((i for i in range(on + 1, len(F)) if F[i][1] < 0.2 and F[i][0] > 0.1), on + 10)
        while e > on + 1 and F[e - 1][0] < 0.03: e -= 1  # not the quiet gap before the vowel
        return on, e, (0.5 if e - on < 10 else 1.0)
    if kind == "ffin":  # the quiet hiss after the vowel, to where the sound ends
        vo = max(i for i, (r, z) in enumerate(F) if r > 0.1 and z < 0.2)
        e = vo + 1
        while e < len(F) and F[e][0] > 0.003: e += 1
        return vo + 2, e, 0.85
    v = von(on)
    if kind == "vmid":
        e = next((i for i in range(v, len(F)) if F[i][0] < 0.04 or F[i][1] > 0.25), last); return v, e, 0.7
    if kind == "vend":
        e = last
        while e > v and F[e][0] < 0.08: e -= 1
        return v, e + 1, 0.85
    if kind == "xend":  # after the vowel: the k and the s
        e = next((i for i in range(v, len(F)) if F[i][0] < 0.04), last); return e, last + 1, 1.0
    if kind == "ngend":
        e = last; return v + int((e - v) * 0.55), e + 1, 1.0
def long_s(p, s, e):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{s / 100:.3f}", "-t", f"{max(e - s, 6) / 100:.3f}", "-i", p, "-ac", "1", "-ar", "22050", "-f", "s16le", "-"], capture_output=True).stdout
    a = array.array("h", raw); a = a[int(len(a) * 0.15):int(len(a) * 0.9)]; o = array.array("h")
    for k in range(8): o.extend(a if k % 2 == 0 else a[::-1])
    n, fade = len(o), int(0.03 * 22050)
    for i in range(n): o[i] = int(o[i] * min(1.0, i / fade, (n - 1 - i) / fade))
    w = WORK / "s_long.raw"; w.write_bytes(o.tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "22050", "-ac", "1", "-i", str(w), "-af", "loudnorm=I=-18:TP=-2,adelay=30,apad=pad_dur=0.05", "-ac", "1", "-ar", "22050", "-b:a", "40k", str(OUT / "s.mp3")], check=True)
out = []
for sid, (src, kind) in PLAN.items():
    if ONLY and sid not in ONLY: continue
    p = get(src); F = feats(p); s, e, tempo = cut(F, kind)
    if sid == "s":  # a short hiss, made longer by playing its steady middle back and forth
        long_s(p, s, e); out.append("s   from sat, lengthened"); continue
    t0, dur = s / 100, (e - s) / 100
    shape = "".join("." if r < 0.03 else ("f" if z > 0.2 else "v") for r, z in F[s:e])
    fo = min(0.04, dur / 3)
    af = f"afade=t=in:d=0.008,afade=t=out:st={dur - fo:.3f}:d={fo:.3f}" + ("" if tempo == 1.0 else ",atempo=0.5,atempo=0.5,atempo=0.8" if tempo == 0.4 else f",atempo={tempo}") + ",loudnorm=I=-18:TP=-2,adelay=30,apad=pad_dur=0.05"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-t", f"{dur:.3f}", "-i", p, "-af", af, "-ac", "1", "-ar", "22050", "-b:a", "40k", str(OUT / f"{sid}.mp3")], check=True)
    out.append(f"{sid:3} {src:12} {kind:5} {dur*1000/tempo:4.0f} ms  {shape}")
print("\n".join(out))
import shutil; shutil.copyfile(OUT / "k.mp3", OUT / "c.mp3")  # c says /k/
