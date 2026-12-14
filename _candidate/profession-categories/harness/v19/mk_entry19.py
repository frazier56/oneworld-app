# v19 = v18 + explicit category choice persisted in the guided About draft (sessionStorage ow-ob-cat:<uid>) and restored over any inferred value.
# usage: mk_entry19.py ENTRY_V18 SNIP_V18 ENTRY_V19 SNIP_V19
import sys
E=open(sys.argv[1]).read();S=open(sys.argv[2]).read()
def rep(s,a,b,cnt=1):
    assert s.count(a)==cnt,("count",s.count(a),a[:90]);return s.replace(a,b)
OLD='function owPCGForm(P,d,e,db,dj){const D=d||{},q=owPCApply(P,D,D.job_title||"",e),o={'
NEW='function owPCDC(r){try{const x=JSON.parse(r);if(x&&(x.c===null||owPCats.some(g=>g[0]===x.c)))return{c:x.c,m:!!x.m&&!!x.c}}catch{}return null}\nfunction owPCGForm(P,d,e,db,dj,dcr){const D=d||{},dc=P.__catU?null:owPCDC(dcr),q=owPCApply(P,D,D.job_title||"",e),o={'
OLDB='if(!P.__tch&&dj&&dj!==(D.job_title||"")){o.job=dj;o.__tch=!0;if(!o.__catM){o.__cat=owPCMatch(dj)||null;o.__catM=!1;o.__catT=!0}owPCs.e++}return o}'
NEWB='if(!P.__tch&&dj&&dj!==(D.job_title||"")){o.job=dj;o.__tch=!0;if(!o.__catM){o.__cat=owPCMatch(dj)||null;o.__catM=!1;o.__catT=!0}owPCs.e++}if(dc){o.__cat=dc.c;o.__catM=dc.m;o.__catU=!0;o.__catT=!0;o.__tch=!0}return o}'
for name in ("E","S"):
    s=E if name=="E" else S
    s=rep(s,OLD,NEW);s=rep(s,OLDB,NEWB)
    if name=="E":
        s=rep(s,'obzDraft(y.current,"job")))})(),','obzDraft(y.current,"job"),obzDraft(y.current,"cat")))})(),')
        s=rep(s,'onCat:(ae,Oe,ze,uu)=>(owPCs.e++,obzSP(tt=>','onCat:(ae,Oe,ze,uu)=>(owPCs.e++,(uu||obzP.__catU)&&obzDraftSet(y.current,"cat",JSON.stringify({c:ae||null,m:!!Oe&&!!ae})),obzSP(tt=>')
        s=rep(s,'obzDraftSet(y.current,"bio",""),obzDraftSet(y.current,"job",""),obzGo("setupLinks")','obzDraftSet(y.current,"bio",""),obzDraftSet(y.current,"job",""),obzDraftSet(y.current,"cat",""),obzGo("setupLinks")')
        E=s
    else: S=s
open(sys.argv[3],"w").write(E);open(sys.argv[4],"w").write(S);print(len(E),len(S))
