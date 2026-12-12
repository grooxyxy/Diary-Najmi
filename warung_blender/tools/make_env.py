"""Envelope suara (voice band) per frame 30 fps -> data/voice_env.json, dipakai untuk lipsync."""
import numpy as np, subprocess, json, os
import scipy.signal as ss
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
raw=subprocess.run(["ffmpeg","-v","error","-i",os.path.join(ROOT,"audio","warung-buka-jam-3-pagi-FINAL-v8-180s.mp3"),"-f","f32le","-ac","1","-ar","24000","-"],capture_output=True).stdout
a=np.frombuffer(raw,dtype=np.float32); sr=24000
b=ss.sosfilt(ss.butter(4,[250,3800],btype='band',fs=sr,output='sos'),a)
hop=sr//30; n=5400
env=[float(20*np.log10(np.sqrt(np.mean(b[i*hop:(i+1)*hop]**2))+1e-9)) if (i+1)*hop<=len(b) else -90.0 for i in range(n)]
json.dump([round(x,1) for x in env],open(os.path.join(ROOT,"data","voice_env.json"),"w"))
print("frames",len(env))
