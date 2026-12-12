"""Tekstur prop: foto lama, guntingan koran, struk, layar jam. Output -> assets/gen/*.png"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=os.path.join(ROOT,"assets","gen"); os.makedirs(OUT,exist_ok=True)
F=lambda n,s: ImageFont.truetype(os.path.join(ROOT,"fonts",n),s)
random.seed(7)
def grain(im,amt=18):
    px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b=px[x,y][:3]; n=random.randint(-amt,amt); px[x,y]=(max(0,min(255,r+n)),max(0,min(255,g+n)),max(0,min(255,b+n)))
    return im
# ---- foto lama (sepia): bapak duduk, anak kecil di sampingnya, meja kayu
W,H=640,480
im=Image.new("RGB",(W,H),(168,140,100)); d=ImageDraw.Draw(im)
for y in range(H): d.line([(0,y),(W,y)],fill=(150+int(25*y/H),122+int(20*y/H),84+int(14*y/H)))
d.rectangle([0,330,W,H],fill=(96,70,46))                       # meja
d.rectangle([60,60,200,250],fill=(120,96,66)); d.rectangle([420,70,560,230],fill=(130,104,72))   # rak/jendela samar
d.ellipse([265,95,345,185],fill=(70,50,36)); d.rounded_rectangle([225,185,385,350],20,fill=(52,40,32))   # bapak
d.rectangle([240,100,370,130],fill=(30,24,20))                 # rambut
d.ellipse([400,200,455,262],fill=(72,52,38)); d.rounded_rectangle([385,262,470,350],14,fill=(96,60,44)) # anak
d.rectangle([398,200,458,218],fill=(28,22,18))
d.rectangle([200,330,300,352],fill=(60,45,32)); d.ellipse([318,318,356,336],fill=(210,200,180))      # cangkir
im=im.filter(ImageFilter.GaussianBlur(1.6)); im=grain(im,16)
sep=Image.new("RGB",(W,H),(255,236,190)); im=Image.blend(im,sep,0.18)
fr=Image.new("RGB",(W+60,H+80),(236,228,206)); fr.paste(im,(30,30)); fd=ImageDraw.Draw(fr)
fd.text((40,H+42),"Dimas & Bapak - warung Bu Sari",font=F("ReenieBeanie.ttf",34),fill=(60,40,30))
fr=fr.filter(ImageFilter.GaussianBlur(0.6)); fr.save(os.path.join(OUT,"foto_lama.png"))
# ---- guntingan koran (portrait, judul besar agar terbaca di layar ponsel)
W,H=720,960
k=Image.new("RGB",(W,H),(222,205,164)); kd=ImageDraw.Draw(k)
kd.text((W//2,52),"SUARA DESA MAWAR",font=F("IMFeENrm28P.ttf",46),fill=(40,32,24),anchor="mm")
kd.line([(30,92),(W-30,92)],fill=(40,32,24),width=4); kd.line([(30,100),(W-30,100)],fill=(40,32,24),width=1)
y=130
for ln in ["PEMILIK WARUNG","BU SARI MENINGGAL,","WARUNG TUTUP","SELAMANYA"]:
    sz=76
    while kd.textlength(ln,font=F("IMFeENrm28P.ttf",sz))>W-70: sz-=2
    kd.text((W//2,y),ln,font=F("IMFeENrm28P.ttf",sz),fill=(24,18,14),anchor="mt"); y+=88
kd.line([(30,y+10),(W-30,y+10)],fill=(40,32,24),width=2)
kd.rectangle([40,y+34,W-40,y+330],fill=(168,150,118)); kd.rectangle([60,y+54,W-60,y+310],outline=(90,76,58),width=3)
kd.text((W//2,y+182),"[ foto warung ]",font=F("IMFeENrm28P.ttf",34),fill=(90,76,58),anchor="mm")
yy=y+350
for i in range(9):
    kd.line([(40,yy),(W-40-random.randint(0,200)*(i%3==2),yy)],fill=(70,60,48),width=3); yy+=24
k=grain(k,14).filter(ImageFilter.GaussianBlur(0.7))
k=Image.blend(k,Image.new("RGB",(W,H),(190,150,90)),0.12); k.save(os.path.join(OUT,"koran.png"))
# ---- struk
W,H=420,900
s=Image.new("RGB",(W,H),(238,236,228)); sd=ImageDraw.Draw(s); mono=F("IMFeENrm28P.ttf",34)
sd.text((W//2,50),"WARUNG BU SARI",font=F("IMFeENrm28P.ttf",44),fill=(30,30,30),anchor="mm")
sd.text((W//2,98),"buka jam 3 pagi",font=mono,fill=(60,60,60),anchor="mm"); sd.line([(24,130),(W-24,130)],fill=(90,90,90),width=2)
sd.text((30,170),"Kopi hitam      1",font=mono,fill=(30,30,30)); sd.text((30,224),"Susu cokelat    1",font=mono,fill=(30,30,30))
sd.line([(24,290),(W-24,290)],fill=(90,90,90),width=2); sd.text((30,314),"TOTAL        --",font=mono,fill=(30,30,30))
hw=F("ReenieBeanie.ttf",66)
for i,t in enumerate(["Dimas sudah pulang.","Terima kasih sudah","menemani Bapak."]):
    sz=66
    while sd.textlength(t,font=F("ReenieBeanie.ttf",sz))>W-60: sz-=2
    sd.text((28,470+i*84),t,font=F("ReenieBeanie.ttf",sz),fill=(18,24,60))
s=grain(s,6); s.save(os.path.join(OUT,"struk.png"))
print("ok",os.listdir(OUT))
