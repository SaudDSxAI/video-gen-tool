"""Refine Whisper word times with the real audio.
Whisper's word starts are often late (esp. right after a pause). We look at the loudness envelope near each Whisper
start and move the start to the real acoustic onset (the valley right before the word's energy rises)."""
import json, sys, subprocess, numpy as np
SR = 16000; HOP = 160  # 10 ms
def env(path):
    raw = subprocess.run(["ffmpeg","-v","error","-i",path,"-ac","1","-ar",str(SR),"-f","s16le","-"],capture_output=True).stdout
    a = np.frombuffer(raw, dtype=np.int16).astype(np.float32)
    n = len(a)//HOP
    fr = a[:n*HOP].reshape(n,HOP)
    e = np.sqrt((fr**2).mean(1)+1e-6)
    e = np.convolve(e, np.ones(3)/3, 'same')
    return 20*np.log10(e+1)   # dB-ish
def refine(words, e, back=0.08, fwd=0.08):
    out=[]; prev=0.0
    peak = np.percentile(e, 95)
    for i,w in enumerate(words):
        ws=w['start']
        lo=max(int((ws-back)*100), int(prev*100)+1); hi=int((ws+fwd)*100)
        lo=min(lo,hi-1)
        seg=e[lo:hi+1]
        # candidate = valley (lowest energy) in the window, biased towards the Whisper time
        t=np.arange(lo,hi+1)/100.0
        cost=seg + 6.0*np.abs(t-(ws-0.07))   # dB penalty per second away from just-before-whisper-start
        k=int(np.argmin(cost)); st=t[k]
        # if the valley is deep silence, move forward to where energy actually rises above the floor
        floor=seg.min(); thr=floor+0.35*(peak-floor)
        j=k
        while j+1<len(seg) and seg[j]<thr and t[j]<ws+fwd and (seg[j+1]>=seg[j]): j+=1
        st=t[j] if seg[k]<floor+3 and j>k else st
        # Whisper sometimes starts a word too EARLY (inside silence): advance to the first real rise in energy
        i0=int(round(st*100)); pk=e[i0:i0+60].max()           # loudest point of this word's first 0.6 s
        while i0 < len(e)-1 and e[i0] < pk-14 and st < ws+0.7: st += 0.01; i0=int(round(st*100))   # skip leading pause/breath
        st=max(st, prev+0.02)
        out.append(dict(w, start=round(float(st),3)))
        prev=st
    return out
def anchor(words, timing, lines_text):
    """We built the voice ourselves from separate line clips, so every line's real start/end is known exactly.
    Give each word to its line (by word count), pin the first word to the true line start and the last word to the true end."""
    i=0
    for ln,text in enumerate(lines_text, start=1):
        n=len(text.split()); grp=words[i:i+n]; i+=n
        if not grp: continue
        s=timing['starts'][str(ln)]+0.03; en=timing['starts'][str(ln)]+timing['durations'][str(ln)]-0.08
        grp[0]['start']=round(s,3); grp[-1]['end']=round(en,3)
        for k in range(1,len(grp)): grp[k]['start']=max(grp[k]['start'], grp[k-1]['start']+0.08)
        for k in range(len(grp)-1):
            nx=grp[k+1]['start']; oe=grp[k]['end']
            # a word ends where the next starts, unless there is a real pause (then keep the spoken end)
            grp[k]['end']=round(nx if (nx-oe)<0.22 else max(min(oe,nx-0.02), grp[k]['start']+0.1),3)
        grp[-1]['end']=round(en,3)
    return words
if __name__=="__main__":
    wav,src,dst=sys.argv[1:4]
    words=json.load(open(src)); e=env(wav)
    if len(sys.argv)>5:
        timing=json.load(open(sys.argv[4])); lines=[l['text'] for l in json.load(open(sys.argv[5]))['lines']]
        words=anchor(words,timing,lines)
    r=refine(words,e)
    if len(sys.argv)>5:
        # keep anchors after refining (the refiner only moves inner words)
        r=anchor(r,timing,lines)
    json.dump(r,open(dst,'w'),indent=1)
