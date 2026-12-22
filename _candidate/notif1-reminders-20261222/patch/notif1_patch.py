#!/usr/bin/env python3
"""NOTIF1: the "Turn on notifications" reminder comes back every 10 minutes of use, waits while the member is busy, and works in the installed app.
usage: python3 notif1_patch.py <app-root> [--check]
Four edits in index-WguBc3sX.js. Each must match exactly once, or nothing is written: the reminder block (notif1_old.js), and the
shared bottom card gets an optional right margin, so on the feed the like/comment/sound buttons stay free. The "no pop-up over sign-up" rule moves into one shared function. Build id not touched."""
import sys,os
root=sys.argv[1];here=os.path.dirname(os.path.abspath(__file__));f=os.path.join(root,"index-WguBc3sX.js")
rd=lambda p:open(p,encoding="utf-8",newline="").read()
s=rd(f);old=rd(os.path.join(here,"notif1_old.js"));new=rd(os.path.join(here,"notif1_core.js"))
E=[(old,new),
 ('function xp({label:e,children:t,onClose:n,actions:r,testId:s}){','function xp({label:e,children:t,onClose:n,actions:r,testId:s,right:owR,up:owU=0}){'),
 ('setOwHid(!!document.querySelector(\'[data-ow-auth],[data-ow="account-needed"],.ow-onboarding,[data-ow="start"],[data-ow-step]\'));','setOwHid(owNOff());'),
 ('"data-ow-nudge":s,style:owl>0?{bottom:"calc(max("+owl+"px,','"data-ow-nudge":s,style:owl>0||owU>0||owR?{right:owR||void 0,bottom:!(owl>0||owU>0)?void 0:"calc(max("+Math.max(owl,owU)+"px,')]
for i,(a,b) in enumerate(E,1):
  n=s.count(a)
  if n!=1: sys.exit(f"STOP edit {i}: expected 1 match, found {n}. Nothing written.")
  s=s.replace(a,b)
if "--check" not in sys.argv: open(f,"w",encoding="utf-8",newline="").write(s)
print("ok",len(E),"edits","checked" if "--check" in sys.argv else "written")
