"""PNG overlay: caption (nama di atas, dialog di bawah, gaya referensi), watermark Pukul Tiga, kilat jumpscare, stinger."""
import os, json, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = lambda *p: os.path.join(ROOT, *p)
OUT = A('assets', 'gen'); os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
WARNA = {'NARATOR': (176, 190, 214), 'DIMAS': (206, 92, 98), 'BU SARI': (214, 112, 120), 'IBU': (214, 140, 108)}
NAMA = {'NARATOR': 'Narator', 'DIMAS': 'Dimas', 'BU SARI': 'Bu Sari', 'IBU': 'Ibu'}
CAP_Y = 1400          # tengah baris nama (px dari atas): footer, di atas area tombol TikTok/Reels
F = lambda s: ImageFont.truetype(A('fonts', 'IMFeENit28P.ttf'), s)

def bungkus(d, teks, font, lebar):
    kata, baris = teks.split(), ['']
    for k in kata:
        coba = (baris[-1] + ' ' + k).strip()
        if d.textlength(coba, font=font) <= lebar: baris[-1] = coba
        else: baris.append(k)
    if len(baris) == 2:      # seimbangkan dua baris
        i = min(range(1, len(kata)), key=lambda i: max(d.textlength(' '.join(kata[:i]), font=font), d.textlength(' '.join(kata[i:]), font=font)))
        baris = [' '.join(kata[:i]), ' '.join(kata[i:])]
    return baris

def caption(sp, teks, path):
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); fn, fd = F(68), F(62)
    baris = [(NAMA[sp], fn, WARNA[sp], CAP_Y)]
    baris += [(t, fd, (236, 232, 222), CAP_Y + 82 + 70 * i) for i, t in enumerate(bungkus(d, teks, fd, W - 170))]
    bayang = Image.new('L', (W, H)); b = ImageDraw.Draw(bayang)
    for t, f, c, y in baris: b.text((W / 2, y), t, font=f, fill=255, anchor='mm', stroke_width=10, stroke_fill=255)
    bayang = bayang.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.82))
    hitam = Image.new('RGBA', (W, H), (0, 0, 0, 0)); hitam.putalpha(bayang)
    for t, f, c, y in baris: d.text((W / 2, y), t, font=f, fill=c + (255,), anchor='mm', stroke_width=1, stroke_fill=(20, 8, 10, 255))
    Image.alpha_composite(hitam, im).save(path)

def watermark():
    lg = Image.open(A('assets', 'wm', 'pukul_tiga.png')).convert('RGBA'); lg = lg.crop(lg.getchannel('A').getbbox())
    lg = lg.resize((430, round(430 * lg.height / lg.width)), Image.LANCZOS)
    al = lg.getchannel('A')
    im = Image.new('RGBA', (W, H)); x, y = 36, 84
    bay = Image.new('L', (W, H)); bay.paste(al, (x + 2, y + 3)); bay = bay.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.75))
    sh = Image.new('RGBA', (W, H)); sh.putalpha(bay)
    putih = Image.new('RGBA', lg.size, (255, 255, 255, 0)); putih.putalpha(al.point(lambda v: int(v * 0.86)))
    im.paste(putih, (x, y))
    Image.alpha_composite(sh, im).save(os.path.join(OUT, 'watermark.png'))

def stinger():
    sr = 44100; t = np.arange(int(sr * 1.3)) / sr; rng = np.random.default_rng(5)
    boom = np.sin(2 * np.pi * (62 * t - 14 * t * t)) * np.exp(-t * 3.2)
    jerit = sum(np.sign(np.sin(2 * np.pi * (f * t + 180 * t * t) + 3 * np.sin(2 * np.pi * 31 * t))) for f in (523, 554, 740, 1109)) / 4 * np.exp(-t * 4.5)
    hit = rng.standard_normal(t.size) * np.exp(-t * 16)
    x = 0.8 * boom + 0.33 * jerit + 0.35 * hit
    x *= np.minimum(1, t / 0.004) * np.minimum(1, (t[-1] - t) / 0.15); x = 0.85 * x / np.abs(x).max()
    with wave.open(os.path.join(OUT, 'stinger.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes())

if __name__ == '__main__':
    caps = json.load(open(A('data', 'timings.json'), encoding='utf-8'))['captions']
    for i, c in enumerate(caps): caption(c['speaker'], c['text'], os.path.join(OUT, f'cap_{i:02d}.png'))
    watermark(); stinger()
    Image.new('RGBA', (W, H), (170, 0, 0, 255)).save(os.path.join(OUT, 'kilat.png'))
    print('overlay ok', len(caps))
