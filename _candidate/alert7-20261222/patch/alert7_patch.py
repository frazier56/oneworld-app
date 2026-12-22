#!/usr/bin/env python3
"""ALERT7. Usage: python3 alert7_patch.py <app-root>. Copies the site files and edits index-WguBc3sX.js with single-match replacements.
Every replacement is checked before anything is written. The build id is not bumped here."""
import sys,os,shutil
root=sys.argv[1];H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));f=os.path.join(root,"index-WguBc3sX.js");s=open(f,encoding="utf-8",newline="").read()
def R(n,a,b):
    global s
    c=s.count(a);assert c==1,f"{n}: {c} matches";s=s.replace(a,b)
R("alerts",'import("/ow-alerts-drv1.js")','import("/ow-alerts-alert7.js")')
R("native",'import("/ow-nativepush-alert5.js")','import("/ow-nativepush-alert7.js")')
# the "Allow on this device" line reads the browser's permission, which the installed app does not have: it told app users their browser can't show notifications
R("settings-row",'children:[s&&a.jsx(YV,{userId:s}),a.jsxs("div",{className:"flex items-center justify-between py-1.5",children:[a.jsx("span",{className:"font-medium",children:u(t,"Push notifications","Notificaciones push")}),a.jsx(bf,{on:v.push_enabled,',
 'children:[s&&!ys()&&a.jsx(YV,{userId:s}),s&&a.jsx("div",{"data-ow":"alert-sound"}),a.jsxs("div",{className:"flex items-center justify-between py-1.5",children:[a.jsx("span",{className:"font-medium",children:u(t,"Push notifications","Notificaciones push")}),a.jsx(bf,{on:v.push_enabled,')
for n in("ow-alerts-alert7.js","ow-nativepush-alert7.js","ow-push-sw.js"): shutil.copy(os.path.join(H,"site",n),os.path.join(root,n))
for n in("marimba","bell","drops","pulse"): shutil.copy(os.path.join(H,"sounds",f"ow-chime-{n}.mp3"),os.path.join(root,f"ow-chime-{n}.mp3"))
open(f,"w",encoding="utf-8",newline="").write(s);print("alert7 applied")
