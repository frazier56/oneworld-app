import sys,re
mode,inp,out=sys.argv[1:4]
s=open(inp,encoding='utf-8').read()
if mode=='t':
    nl = s.endswith('\n'); s=s.rstrip('\n')
    assert '\n' not in s
    s=re.sub(r'([;,{}()\[\]])',r'\1\n',s)
    open(out,'w',encoding='utf-8').write(s+'\n')
else:
    s=s.replace('\n','')
    open(out,'w',encoding='utf-8').write(s+'\n')
