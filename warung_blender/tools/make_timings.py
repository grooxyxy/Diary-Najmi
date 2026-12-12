"""Bangun data/timings.json (caption + jendela lipsync) dari transkrip v7 + slot naskah.
Dialog: posisi 'Final' di transkrip + durasi dari kolom 'File'.
Narator (tidak ada di transkrip): slot dari cue-sheet naskah, kalimat dibagi proporsional jumlah huruf.
Edit data/timings.json langsung jika ada baris yang meleset di mix v8."""
import json, re, os
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
def ts(s):
    m,sec=s.split(":"); return int(m)*60+float(sec)
rows=[]
for line in open(os.path.join(ROOT,"data","transkrip-aistudio-v7.md"),encoding="utf-8"):
    m=re.match(r"\|\s*(\d+)\s*\|\s*([\d:.]+)\s*\|\s*(\w+)\s*\|\s*([\d:.]+)[–-]([\d:.]+)\s*\|\s*(.+?)\s*\|\s*$",line)
    if m:
        n,fin,spk,a,b,txt=m.groups()
        start=ts(fin); dur=ts(b)-ts(a)
        words=len(txt.replace('...',' ').split())
        dur=min(dur,0.6+0.5*words)   # kolom 'File' kadang memuat jeda; batasi dengan perkiraan ucapan
        rows.append(dict(id=int(n),speaker={"Dimas":"DIMAS","BuSari":"BU SARI","Ibu":"IBU"}[spk],key={"Dimas":"dimas","BuSari":"busari","Ibu":"ibu"}[spk],start=round(start,2),end=round(start+dur,2),text=txt))
NAR=[
 ((0,3),"Warung itu tutup sepuluh tahun. Penjualnya tahu namaku."),
 ((6,19),"Namaku Dimas. Malam itu aku baru selesai lembur dan pulang melewati jalan desa. Hujan baru saja reda. Jam di ponselku menunjukkan pukul 02.57. Di ujung jalan, sebuah warung kecil masih menyala. Anehnya, warung itu sudah lama tutup."),
 ((65,75),"Aku mulai merasa aneh. Aku memang pernah tinggal di desa ini waktu kecil, tapi aku tidak ingat pernah masuk ke warung itu sendirian."),
 ((75,83),"Di dinding ada foto lama. Seorang laki-laki duduk bersama anak kecil di meja yang sama. Anak itu adalah aku. Laki-laki di sampingnya adalah Ayah."),
 ((89,99),"Di bawah foto ada guntingan koran. Berita itu menyebut warung ini tutup sepuluh tahun lalu, setelah pemiliknya meninggal dunia."),
 ((164.1,168.5),"Aku mengeluarkan struk dari saku. Tertulis dua pesanan: kopi hitam dan susu cokelat."),
 ((174,178),"Di bawahnya tertulis: \u201cDimas sudah pulang. Terima kasih sudah menemani Bapak.\u201d"),
]
caps=[]; narr=[]
for (s,e),text in NAR:
    raw=[x.strip() for x in re.split(r"(?<=[.!?])\s+(?=[A-Z\u201c])",text) if x.strip()]
    sents=[]; buf=""
    for x in raw:                       # jangan pecah di dalam tanda kutip
        buf=(buf+" "+x).strip()
        if buf.count("\u201c")==buf.count("\u201d"): sents.append(buf); buf=""
    if buf: sents.append(buf)
    k=0
    while k<len(sents)-1:               # kalimat sangat pendek digabung ke kalimat berikutnya
        if len(sents[k])<18: sents[k+1]=sents[k]+" "+sents[k+1]; del sents[k]
        else: k+=1
    # struk: kalimat "Di bawahnya tertulis: ..." tetap satu caption
    total=sum(len(x) for x in sents); t=s+0.1; span=(e-0.25)-(s+0.1); out=[]
    for x in sents:
        d=span*len(x)/total; out.append(dict(start=round(t,2),end=round(t+d-0.04,2),text=x)); t+=d
    narr.append(dict(slot=[s,e],text=text,sentences=out))
    for o in out: caps.append(dict(speaker="NARATOR",start=o["start"],end=o["end"],text=o["text"]))
rows.sort(key=lambda r:r["start"])
for i,r in enumerate(rows[:-1]): r["end"]=round(min(r["end"],rows[i+1]["start"]-0.05),2)
for r in rows: caps.append(dict(speaker=r["speaker"],start=r["start"],end=round(r["end"]+0.12,2),text=r["text"]))
caps.sort(key=lambda c:c["start"])
json.dump(dict(fps=30,dialogue=rows,narration=narr,captions=caps),open(os.path.join(ROOT,"data","timings.json"),"w"),ensure_ascii=False,indent=1)
print(len(rows),"dialog,",len(caps),"caption")
