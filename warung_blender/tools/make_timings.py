"""Tulis data/timings.json. Waktu & teks diambil langsung dari suara mix v8 (VAD + Whisper), bukan dari slot naskah."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, D, B, I = 'NARATOR', 'DIMAS', 'BU SARI', 'IBU'
BARIS = [
 (N,0.22,1.97,"Warung itu tutup sepuluh tahun."), (N,2.55,4.30,"Penjualnya tahu namaku."),
 (N,6.04,10.52,"Namaku Dimas. Malam itu aku baru kelar lembur,"), (N,11.03,14.52,"pulang lewat jalan desa. Hujannya baru reda."),
 (N,15.13,19.05,"Di HP-ku jam 02.57."), (N,20.22,22.90,"Di ujung jalan ada warung kecil yang lampunya masih nyala."),
 (N,23.74,26.42,"Padahal warung itu udah lama tutup."),
 (D,30.04,31.45,"Bu, masih buka?"), (B,32.02,34.26,"Buat kamu, selalu."), (D,36.30,37.82,"Kita pernah ketemu, Bu?"),
 (B,38.42,41.30,"Dulu kamu sering ke sini sama bapakmu."), (B,53.05,55.38,"Kopi hitam tanpa gula, kan?"),
 (D,56.30,58.05,"Kok Ibu tahu nama saya?"), (B,59.16,61.94,"Dimas, kamu dulu suka susu cokelat."),
 (D,62.42,64.44,"Tapi saya udah lama enggak ke sini."),
 (N,65.30,66.45,"Aku mulai ngerasa aneh."), (N,67.58,69.46,"Aku pernah tinggal di desa ini waktu kecil,"),
 (N,70.07,72.47,"tapi aku enggak ingat pernah masuk ke warung ini sendirian."),
 (N,75.00,76.90,"Di dinding ada foto lama."), (N,78.01,80.88,"Seorang laki-laki duduk bareng anak kecil di meja yang sama."),
 (N,81.75,85.04,"Anak itu aku. Laki-laki di sebelahnya itu Ayah."),
 (D,86.04,88.50,"Ini... warung Bu Sari?"),
 (N,89.05,91.32,"Di bawah foto ada guntingan koran."), (N,92.47,97.62,"Di situ ditulis, warung ini tutup sepuluh tahun lalu setelah pemiliknya meninggal."),
 (B,110.14,111.95,"Kamu udah besar, Dimas."), (D,113.02,115.08,"Ibu... sebenarnya siapa?"),
 (B,116.70,119.55,"Bapakmu udah datang duluan malam ini."), (D,121.08,122.22,"Bapak saya udah meninggal, Bu."),
 (B,123.42,128.12,"Ibu tahu. Tapi dia pengin nungguin kamu sebentar."),
 (B,132.02,134.55,"Dimas... jangan buru-buru."), (B,135.26,137.81,"Bapakmu belum selesai nungguin kamu."),
 (D,140.60,141.55,"Jangan dekat-dekat!"),
 (I,151.06,153.80,"Dimas? Kamu dari mana aja?"), (D,154.55,156.70,"Tadi mampir ke warung Bu Sari, Bu."),
 (I,157.18,158.15,"Warung Bu Sari?"), (I,158.81,162.50,"Itu udah tutup dari sepuluh tahun lalu. Pemiliknya udah meninggal."),
 (N,163.38,164.70,"Aku ngeluarin struk dari saku."), (N,165.59,167.09,"Di situ tertulis dua pesanan:"),
 (N,167.83,169.90,"kopi hitam dan susu cokelat."),
 (I,171.13,173.65,"Ini... tulisan ayahmu."),
 (N,174.04,175.20,"Di bawahnya tertulis:"), (N,175.67,177.03,"“Dimas sudah pulang."), (N,177.82,179.70,"Terima kasih sudah menemani Bapak.”"),
]
KEY = {D: 'dimas', B: 'busari', I: 'ibu'}
dialog = [dict(speaker=s, key=KEY[s], start=a, end=b, text=t) for s, a, b, t in BARIS if s in KEY]
caps = [dict(speaker=s, start=max(0, a - 0.08), end=round(min(b + 0.35, BARIS[i + 1][1] - 0.1 if i + 1 < len(BARIS) else 180), 2), text=t)
        for i, (s, a, b, t) in enumerate(BARIS)]
json.dump(dict(fps=30, dialogue=dialog, captions=caps), open(os.path.join(ROOT, 'data', 'timings.json'), 'w'), ensure_ascii=False, indent=1)
print(len(dialog), 'dialog,', len(caps), 'caption')
