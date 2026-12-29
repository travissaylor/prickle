void model(vec3 p){
  p/=1.12;
  float a=uA,b=uB,k=uAtk;
  vec3 g=H(0x8ed63f),g2=H(0x4f9e2f),reed=H(0xc79a4e),cloth=H(0xe2503f);
  if(a>2.5){ g=H(0x46c79b); g2=H(0x1f8071); cloth=H(0x2c3e66);} if(b>2.5){ g=H(0xff9fc0); g2=H(0xd2578f); cloth=H(0x7a3fc0);} 
  // long abdomen behind, thorax, triangular head
  add(tap(p,vec3(0,.5,-.1),vec3(0,.42,-.85),.3,.13),mix(g2,g,.4),.4,1.);
  { vec3 q=p-vec3(0,.62,-.42); for(float s=-1.;s<2.;s+=2.){ vec3 w=q; w.x-=s*.12; w.xy=R(s*.35)*w.xy; add(ell(w,vec3(0,.02,-.1),vec3(.16,.05,.5)),mix(g,H(0xe9ffb0),.45),.5,2.); } }
  add(tap(p,vec3(0,.5,0),vec3(0,.98,.12),.23,.17),g,.4,3.);
  vec3 hd=vec3(0,1.22,.2); vec3 q=p-hd;
  add(ell(p,hd,vec3(.5,.36,.32)),g,.45,4.); mold(tap(p,hd+vec3(0,-.1,.05),hd+vec3(0,-.36,.2),.24,.1),g,.45,4.,.1);
  // bulging eyes at the corners
  eyes(p,hd+vec3(.31,.1,.17),.245,.2+.35*k,g2);
  C=mix(C,H(0xff9d86),.6*cheek(p,hd+vec3(.2,-.17,.24),.1)*step(abs(ID-4.),.5));
  add(ell(p,hd+vec3(0,-.27,.32),vec3(.07,.025,.04)),H(0x3b1f2b),.2,6.);
  for(float s=-1.;s<2.;s+=2.){ vec3 o=hd+vec3(s*.12,.32,.02); add(tap(p,o,o+vec3(s*.18,.34,-.02),.035,.025),g2,.3,7.); add(tap(p,o+vec3(s*.18,.34,-.02),o+vec3(s*.4,.42,.14),.027,.02),g2,.3,7.); if(b>1.5) glow(sph(p,o+vec3(s*.4,.42,.14),.085),H(0xffe45c),.75,8.); }
  // legs
  { vec3 e=vec3(abs(p.x),p.yz); add(tap(e,vec3(.1,.45,-.05),vec3(.55,.5,.15),.09,.07),g2,.3,9.); add(tap(e,vec3(.55,.5,.15),vec3(.62,.02,.28),.07,.055),g2,.3,9.); add(tap(e,vec3(.1,.42,-.4),vec3(.56,.55,-.5),.09,.07),g2,.3,9.); add(tap(e,vec3(.56,.55,-.5),vec3(.66,.02,-.62),.07,.055),g2,.3,9.); }
  // blowpipe held in folded forelegs
  float len=.95+.1*min(a,3.), rad=.085+.02*a; vec3 m0=vec3(.12,.82,.42-.12*k), dir=normalize(vec3(.05,.06,1.)); vec3 m1=m0+dir*len;
  vec3 pc=a>2.5?H(0x8a5a3a):b>2.5?H(0x7a3fc0):reed;
  float hh=tapH(p,m0,m1); float tube=max(cap(p,m0,m1,rad),-cap(p,m1-dir*.1,m1+dir*.3,rad*.6)); add(tube,mix(pc,pc*.6,step(.86,fract(hh*4.))),.5,10.);
  { vec3 z=p-m1+dir*.06; z.yz=R(PI*.5)*z.yz; add(tor(z,rad*1.1,.035),a>2.5?H(0xffc93c):cloth,.6,11.); }
  for(float s=-1.;s<2.;s+=2.){ vec3 o=vec3(s*.2,.88,.12),e=vec3(s*.52,.62,.42),f2=m0+dir*(s>0.?.5:.22); add(tap(p,o,e,.09,.075),g,.4,12.); add(tap(p,e,f2,.085,.05),g,.4,12.); for(int i=0;i<3;i++){ vec3 u=mix(e,f2,.2+.25*float(i)); add(tap(p,u,u+vec3(s*.08,-.1,.03),.03,.006),g2,.3,13.); } }
  if(a>.5||b>.5){ add(tor(p-vec3(0,.93,.11),.19,.075),cloth,.2,14.); add(tap(p,vec3(-.1,.95,-.08),vec3(-.35,.75+.12*k,-.45),.1,.05),cloth,.2,14.); }
  if(a>1.5){ vec3 s=p-m0-dir*.35-vec3(0,.16,0); s.yz=R(PI*.5)*s.yz; add(cyl(s,.16,.075,.02),H(0xffc93c),.8,15.); }
  if(a>2.5){ vec3 s=p-hd-vec3(0,.26,-.04); s.yz=R(-.22)*s.yz; add(cyl(s,.03,.62,.03),H(0x2c3e66),.3,16.); add(cone(s-vec3(0,.16,0),.17,.36,.3,.05),H(0x2c3e66),.3,16.); add(cyl(s-vec3(0,.07,0),.05,.365,.02),H(a>3.5?0xffc93c:0xe2503f),.6,17.); add(leaf((s-vec3(.3,.08,0))*mat3(.9,-.4,0,.4,.9,0,0,0,1),.5,.1,.03),H(0xff7a4a),.3,18.); }
  if(a>3.5){ add(tap(p,m1+dir*.02,m1+dir*.4,.1,.01),H(0xff5a4d),.8,19.); }
  if(b>2.5){ vec3 w=p-hd-vec3(0,.05,-.18); float an=atan(w.x,w.y); float s=PI/4.; an=mod(an+s*.5,s)-s*.5; float l=length(w.xy); vec3 y=vec3(sin(an)*l,cos(an)*l,w.z); add(ell(y,vec3(0,.52,0),vec3(.2,.32,.07)),mix(H(0xffd9e8),H(0xff7fb0),smoothstep(.75,.3,l)),.3,20.); }
  if(b>3.5){ for(float s=-1.;s<2.;s+=2.){ vec3 o=m0+vec3(s*.17,.02,-.05); add(cap(p,o,o+dir*len*.86,rad*.9),H(0xffc93c),.7,21.); } }
  D*=.9*1.12;
}
