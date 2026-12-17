import re,subprocess,sys,os,tempfile
NL='\u0001NL\u0001'
def tok(s): return '\n'.join(t if t!='\n' else NL for t in re.findall(r'\w+|\W',s))+'\n'
def untok(s): return ''.join(l.replace(NL,'\n') if l==NL else l for l in s.split('\n')[:-1]) if False else ''.join(('\n' if l==NL else l) for l in s.split('\n')[:-1])
def merge(base,ours,theirs):
    d=tempfile.mkdtemp()
    for n,s in (('b',base),('o',ours),('t',theirs)): open(d+'/'+n,'w',encoding='utf-8').write(tok(s))
    r=subprocess.run(['git','merge-file','-p','-L','ours','-L','base','-L','theirs',d+'/o',d+'/b',d+'/t'],capture_output=True,text=True)
    return r.returncode,r.stdout
if __name__=='__main__':
    b,o,t=[open(x,encoding='utf-8').read() for x in sys.argv[1:4]]
    rc,out=merge(b,o,t); print('conflicts',rc,file=sys.stderr)
    if rc==0: open(sys.argv[4],'w',encoding='utf-8').write(untok(out))
