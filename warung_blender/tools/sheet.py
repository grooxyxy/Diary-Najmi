import sys, glob
from PIL import Image, ImageDraw
files=sorted(glob.glob(sys.argv[1])); out=sys.argv[2]
ims=[Image.open(f).convert("RGB") for f in files]
w,h=ims[0].size; cols=len(ims) if len(ims)<=3 else 3; rows=(len(ims)+cols-1)//cols
sh=Image.new("RGB",(w*cols,h*rows))
for i,(f,im) in enumerate(zip(files,ims)):
    sh.paste(im,((i%cols)*w,(i//cols)*h)); ImageDraw.Draw(sh).text(((i%cols)*w+6,(i//cols)*h+6),f.split("still_")[-1][:-4],fill=(255,255,0))
sh.save(out); print(sh.size)
