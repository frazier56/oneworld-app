#!/usr/bin/env python3
"""profile-combined2 patch. Usage: apply_combined2_patch.py <site_dir>  (edits index-WguBc3sX.js, WorldFeed, Feed, Home, PublicSocialFeed, app-version.json)"""
import sys,json
d=sys.argv[1].rstrip('/')+'/'
OLD='20261217000800-profileposts'; NEW='20261217003000-profilecomb2'
def edit(f,pairs):
    p=d+f; s=open(p,encoding='utf8').read()
    for old,new in pairs:
        assert s.count(old)==1,(f,s.count(old),old[:80])
        s=s.replace(old,new)
    open(p,'w',encoding='utf8').write(s)
V='.eq("visibility","public")'
# 5. feeds: public-only (owner private/archived posts are RLS-visible to the owner and leaked into cards)
edit('WorldFeed-g8Kg0VyB.js',[
 ('.in("user_id",j).eq("moderation_status","visible").not("media_url","is",null)','.in("user_id",j).eq("moderation_status","visible")'+V+'.not("media_url","is",null)'),
 ('cta_target").eq("moderation_status","visible").not("identity","is",null)','cta_target").eq("moderation_status","visible")'+V+'.not("identity","is",null)')])
edit('Feed-ieUNh-M6.js',[('source_platform").eq("moderation_status","visible").order("created_at",{ascending:!1}).limit(50)','source_platform").eq("moderation_status","visible")'+V+'.order("created_at",{ascending:!1}).limit(50)')])
edit('Home-Ebo3_eiO.js',[('source_platform, created_at").in("user_id",A).order("created_at",{ascending:!1}).limit(ae*2)','source_platform, created_at").in("user_id",A)'+V+'.order("created_at",{ascending:!1}).limit(ae*2)')])
edit('PublicSocialFeed-CdQ1z_kQ.js',[('.eq("user_id",o).eq("moderation_status","visible").order("created_at",{ascending:!1}).limit(20)','.eq("user_id",o).eq("moderation_status","visible")'+V+'.order("created_at",{ascending:!1}).limit(20)')])
edit('index-WguBc3sX.js',[
 # 2. public viewer resolves product from the profile's saved signup app (same source as the owner path)
 ('owProfileProduct(t,null).then(v=>{ok&&srp(v)})','(async()=>{let pr=null;try{const{data:q}=await C.from("profiles").select("signup_app").eq("id",t).maybeSingle();pr=q&&q.signup_app||null}catch{}return owProfileProduct(t,pr)})().then(v=>{ok&&srp(v)})'),
 # 3. OneScore switch: ignore a read that started before, or overlaps, a toggle of the same key
 ('const J=await tE(c);return k(J),J}','const owS={...(window.__owT||{})};const J=await tE(c);k(owP=>{const o2={...J};for(const K of Object.keys(owP)){if((window.__owT&&window.__owT[K]||0)!==(owS[K]||0)||window.__owB&&window.__owB[K])o2[K]=owP[K]}return o2});return J}'),
 ('window.__owB=window.__owB||{};if(window.__owB[J])return;window.__owB[J]=1;','window.__owB=window.__owB||{};if(window.__owB[J])return;window.__owB[J]=1;window.__owT=window.__owT||{};window.__owT[J]=(window.__owT[J]||0)+1;'),
 # 4. client: dedupe the ranked list (RPC now pushes every unlisted post below it)
 ('const all=[...owIds.current,...he.map(D=>D.id).filter(q=>!owIds.current.includes(q))];','const all=[...new Set([...owIds.current,...he.map(D=>D.id)])];'),
 (OLD,NEW)])
p=d+'app-version.json'; open(p,'w').write(json.dumps({"buildId":NEW,"builtAt":"2026-12-17T00:30:00.000Z"},separators=(',',':')))
print('ok')
