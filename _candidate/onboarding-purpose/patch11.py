P='/tmp/onb/index-DpAwH6VP.js'
s=open(P).read()
a='const{error:Oe}=await C.auth.updateUser({phone:H()});if(c(!1),Oe){N(Oe.code==="phone_exists"||/already.*registered|already.*used/i.test(Oe.message)),p(Fe(Oe));return}N(!1),pt(g1),se("smsCode")'
b='const{data:obzUd,error:Oe}=await C.auth.updateUser({phone:H()});if(c(!1),Oe){N(Oe.code==="phone_exists"||/already.*registered|already.*used/i.test(Oe.message)),p(Fe(Oe));return}if(obzUd&&obzUd.user&&!obzUd.user.new_phone&&!obzUd.user.phone){xs("onboarding_error","onboarding",{step:"phone",reason:"no_code_requested"});p(u(n,"We could not send the text. Check the number, try again, or continue and verify later.","No pudimos enviar el SMS. Revise el número, intente de nuevo o continúe y verifique después."));return}N(!1),pt(g1),se("smsCode")'
assert s.count(a)==1
open(P,'w').write(s.replace(a,b))
