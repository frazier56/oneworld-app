#!/usr/bin/env python3
"""Replay upstream edits (Request-Pickup1.js -> upstream Request chunk) onto a Sp9-style chunk.
Usage: merge_upstream.py Request-Pickup1.js UPSTREAM.js MINE.js OUT.js"""
import difflib,re,sys
a=open(sys.argv[1]).read(); b=open(sys.argv[2]).read(); out=open(sys.argv[3]).read()
tok=lambda s: re.findall(r'\w+|\W',s)
ta,tb=tok(a),tok(b)
sm=difflib.SequenceMatcher(None,ta,tb,autojunk=False)
ops=[o for o in sm.get_opcodes() if o[0]!='equal']
# merge adjacent ops separated by <=70 tokens so overlapping context cannot break a key
merged=[]
for o in ops:
    if merged and o[1]-merged[-1][2]<=70:
        p=merged[-1]; merged[-1]=('replace',p[1],o[2],p[3],o[4])
    else: merged.append(o)
for op,i1,i2,j1,j2 in merged:
    o=''.join(ta[i1:i2]); n=''.join(tb[j1:j2])
    pre=''.join(ta[max(0,i1-30):i1]); post=''.join(ta[i2:i2+30]); key=pre+o+post
    if i1==0:
        out=n+out; continue
    c=out.count(key); assert c==1,("ambiguous/absent context",c,key[:120])
    out=out.replace(key,pre+n+post)
open(sys.argv[4],'w').write(out)
print('merged',len(merged),'edits ->',len(out))
