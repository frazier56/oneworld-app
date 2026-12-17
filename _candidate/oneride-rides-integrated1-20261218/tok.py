import re,sys
def tok(s): return re.sub(r'([,;{}()\[\]])',r'\1\n',s)
def untok(s): return s.replace('\n','')
if sys.argv[1]=='t':
    open(sys.argv[3],'w').write(tok(open(sys.argv[2]).read()))
else:
    open(sys.argv[3],'w').write(untok(open(sys.argv[2]).read()))
