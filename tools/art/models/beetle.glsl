void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 sh=H(0x2f8f8a),sh2=H(0x1c4f66),leg=H(0x33283d),horn=H(0x7a3a24);
  if(a>2.5){ sh=H(0xd07a2a); sh2=H(0x7a3418);} if(a>3.5){ sh=H(0xffc93c); sh2=H(0xc4681f); horn=H(0x8f2626);} if(b>2.5){ sh=H(0xd8385a); sh2=H(0x6f1740); horn=H(0x3a2a4a);} if(b>3.5){ sh=H(0x6a4bff); sh2=H(0x2c1a7a); horn=H(0xffc93c);} 
  vec3 c=vec3(0,.6,-.25);
  add(ell(p,c,vec3(.72,.56,.72)),mix(sh2,sh,smoothstep(-.2,.35,p.y-c.y)),1.,1.);
  if(ID==1.&&p.z<.25){ if(abs(p.x)<.028) C=sh2*.4; vec2 g=fract(vec2(abs(p.x)*4.,0.)); if(abs(abs(p.x)-.32)<.03) C=sh2; if(b>.5&&length(vec2(abs(p.x)-.3,p.z+.3))<.13) C=H(0xfff0cf); if(b>.5&&length(vec2(abs(p.x)-.38,p.z-.05))<.09) C=H(0xfff0cf); }
  // head
  vec3 hd=vec3(0,.68,.42); add(ell(p,hd,vec3(.5,.42,.36)),mix(sh2,sh,.75),.85,2.);
  add(ell(p,hd+vec3(0,-.1,.2),vec3(.36,.26,.22)),H(0xffd9b0),.2,3.);
  eyes(p,hd+vec3(.22,.11,.28),.185,.45+.4*k,sh2); C=mix(C,H(0xff8d76),.7*cheek(p,hd+vec3(.25,-.12,.36),.1)*step(abs(ID-3.),.5));
  add(ell(p,hd+vec3(0,-.19,.41),vec3(.09,.03+.04*k,.04)),H(0x5b1f2b),.2,4.);
  // antlers
  float sc=1.+.09*max(a,b)+(b>2.5?.18:0.); { vec3 e=vec3(abs(p.x),p.yz); float in1=.16*k; vec3 o=hd+vec3(.22,.3,.08),m=o+vec3(.42-in1,.42,.18)*sc,t=o+vec3(.16-in1*1.3,.92,.34)*sc; add(tap(e,o,m,.14,.115),horn,.8,5.); mold(tap(e,m,t,.115,.03),horn,.8,5.,.04); add(tap(e,m,m+vec3(-.2,.12,.08)*sc,.08,.015),horn,.8,5.); if(b>1.5) add(tap(e,mix(m,t,.55),mix(m,t,.55)+vec3(-.16,.02,.06),.06,.012),H(0xfff0cf),.6,6.); }
  // legs
  { vec3 e=vec3(abs(p.x),p.yz); for(int i=0;i<3;i++){ float z=.25-.42*float(i); vec3 o=vec3(.5,.4,z),m=vec3(.86,.44,z+.06),t=vec3(.98,.02,z+.1); add(tap(e,o,m,.09,.07),leg,.6,7.); add(tap(e,m,t,.07,.04),leg,.6,7.); } }
  // the ball it rolls
  float br=.3+.045*a; vec3 bc=vec3(0,br+.02,1.05+.18*k); vec3 bcol=a>3.5?H(0xff7a2a):a>2.5?H(0x8f96a3):a>1.5?H(0x9c7a5a):H(0x8a5a36); vec3 q=p-bc; q.yz=R(k*1.2)*q.yz; float d=length(q)-br-(.035*noise(q*9.)+.02*noise(q*19.)); add(d*.85,mix(bcol*.65,bcol*1.25,noise(q*7.)),a>2.5?.3:.08,8.); if(a>3.5&&ID==8.&&noise(q*5.)>.55){ C=H(0xffe25a); E=.8; }
  if(a>.5&&a<2.5) for(int i=0;i<9;i++){ vec3 f=fib(i,9.); add(tap(q,f*br*.9,f*(br+.13),.05,.012),H(0xd9b98a),.2,9.); }
  { vec3 e=vec3(abs(p.x),p.yz); add(tap(e,vec3(.42,.45,.4),vec3(.3,.42,.86+.15*k),.09,.07),leg,.6,10.); }
  if(b>.5){ add(tor((p-vec3(0,.62,.2))*vec3(1.,1.,1.)*1.,.02,.02),leg,.1,11.); }
  if(b>2.5){ vec3 z=p-c; for(int i=0;i<3;i++){ vec3 o=c+vec3(0,.5-.05*float(i),.12-.3*float(i)); add(tap(p,o,o+vec3(0,.3,-.1),.11,.012),H(0xffd98a),.7,12.); } }
  if(b>3.5){ vec3 e=vec3(abs(p.x),p.yz); add(ell(e,vec3(.52,.95,-.05),vec3(.26,.16,.3)),H(0xffc93c),.9,13.); add(tap(e,vec3(.58,1.05,-.05),vec3(.8,1.32,-.08),.1,.012),H(0xfff0cf),.6,14.); }
  if(a>3.5){ vec3 s=p-hd-vec3(0,.42,-.06); vec3 z=polar(s,6.,0.); add(max(cone(s,.09,.2,.26,.03),-(length(s.xz)-.17)),H(0xe2403a),.8,24.); add(tap(z,vec3(0,.04,.23),vec3(0,.26,.28),.07,.02),H(0xe2403a),.8,24.); }
}
