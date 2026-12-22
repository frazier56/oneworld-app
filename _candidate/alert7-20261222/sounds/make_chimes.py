"""ALERT7 chimes, made here from sine waves. No outside audio. python3 make_chimes.py <outdir>  -> mp3 (web) + ogg (Android res/raw)"""
import sys,numpy as np,subprocess,wave,os
SR=44100;out=sys.argv[1];os.makedirs(out,exist_ok=True)
def tone(f,d,parts,decay,att=.004):
    t=np.arange(int(SR*d))/SR;y=sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*decay*k) for m,a,k in parts);return y*np.minimum(t/att,1)
def mix(L,ev):
    y=np.zeros(int(SR*L))
    for at,x in ev:
        i=int(at*SR);n=min(len(x),len(y)-i);y[i:i+n]+=x[:n]
    e=int(.05*SR);y[-e:]*=np.linspace(1,0,e);return y/np.abs(y).max()*.89
def drop(f0,f1,d):
    t=np.arange(int(SR*d))/SR;f=f0+(f1-f0)*(1-np.exp(-t*30));return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*13)*np.minimum(t/.004,1)
MAR=[(1,1,1),(3.93,.32,3.2),(9.2,.08,6)];BELL=[(1,1,1),(2.0,.5,1.3),(2.76,.42,1.8),(5.4,.2,3),(.5,.25,.7)]
C={
 "marimba":mix(1.05,[(0,tone(523.25,.6,MAR,7)),(.13,tone(659.25,.6,MAR,7)),(.26,tone(783.99,.6,MAR,7)),(.42,tone(1046.5,.63,MAR,6))]),
 "bell":mix(1.35,[(0,tone(880,1.3,BELL,3.2)),(.38,tone(698.46,.97,BELL,3.4))]),
 "drops":mix(.95,[(0,drop(700,1400,.3)),(.2,drop(950,1900,.3)),(.48,drop(600,1250,.45))]),
 "pulse":mix(1.0,[(a,tone(f,.15,[(1,1,1),(2,.35,1),(3,.18,1)],14,.006)) for a,f in((0,740),(.12,740),(.24,988),(.56,740),(.68,740),(.80,988))]),
}
for k,y in C.items():
    p=f"/tmp/a7_{k}.wav";w=wave.open(p,"wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype("<i2").tobytes());w.close()
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",p,"-b:a","96k",f"{out}/ow-chime-{k}.mp3"],check=True)
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",p,"-c:a","libvorbis","-q:a","5",f"{out}/ow_{k}.ogg"],check=True);os.remove(p)
