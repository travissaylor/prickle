void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 fur=H(0x6a5a86),belly=H(0xa794c0),pink=H(0xffa7a0),dirt=H(0x8a5a36);
  if(a>2.5){ fur=H(0x4c5872); belly=H(0x8fa0bd);} if(b>2.5){ fur=H(0x8a5a3a); belly=H(0xd0a57a);} 
  // molehill
  float n=noise(p*6.)*.08+noise(p*13.)*.03; vec3 q=p-vec3(0,-.05,0); float hill=ell(p,vec3(0,-.06,0),vec3(1.02,.46,.94))-n; add(hill*.8,mix(dirt*.75,H(0xb5794a),noise(p*9.)),.05,1.);
  float up=.12*k; vec3 c=vec3(0,.68+up,0);
  add(ell(p,c,vec3(.56,.68,.53)),fur,.25,2.); if(ID==2.) C=mix(C,belly,smoothstep(.05,-.05,ell(p,c+vec3(0,-.2,.4),vec3(.36,.42,.26))));
  // snout and star nose
  mold(tap(p,c+vec3(0,.1,.4),c+vec3(0,.12,.78),.23,.12),belly,.2,2.,.1);
  { vec3 z=p-c-vec3(0,.13,.88); add(sph(z,vec3(0),.115),pink,.6,3.); float an=atan(z.x,z.y); an=mod(an+PI/8.,PI/4.)-PI/8.; float l=length(z.xy); add(tap(vec3(sin(an)*l,cos(an)*l,z.z),vec3(0,.05,0),vec3(0,.2,.03),.045,.025),pink,.5,3.); }
  eyes(p,c+vec3(.235,.27,.42),.165,.2+.5*k,fur*.7);
  C=mix(C,pink,.7*cheek(p,c+vec3(.35,.05,.42),.12)*step(abs(ID-2.),.5));
  // big digging paws
  for(float s=-1.;s<2.;s+=2.){ vec3 h=vec3(s*.72,mix(.42,.95,k),mix(.45,.35,k)); add(tap(p,c+vec3(s*.42,-.05,.1),h,.13,.12),fur,.25,4.); add(ell(p,h,vec3(.2,.17,.12)),pink,.35,5.); for(int i=-1;i<2;i++){ vec3 o=h+vec3(float(i)*.11,.06,.05); add(tap(p,o,o+vec3(float(i)*.05,mix(-.05,.24,k),mix(.24,.08,k)),.05,.012),H(a>2.5?0xd5e2ee:0xfff3dc),a>2.5?.9:.4,6.); } }
  // caltrops in the hill
  vec3 tc=a>2.5?H(0xaebccb):b>2.5?H(0x6f9f3a):H(0x9a6b3a); if(a>3.5) tc=H(0xff6a3a);
  for(int j=0;j<3+int(max(a,b)>1.5);j++){ float an=.75+float(j)*1.7; vec3 o=vec3(sin(an)*.82,.3,cos(an)*.72); for(int i=0;i<7;i++){ vec3 d=fib(i,7.); add(tap(p,o,o+d*(.24+.05*b*step(1.5,b)*.5),.07,.012),mix(tc,vec3(1),.25),a>2.5?.9:.2,7.+float(j)); } }
  // helmet
  { vec3 s=p-c-vec3(0,.5,.02); s.yz=R(-.12)*s.yz; vec3 hc=a>3.5?H(0xe2403a):a>2.5?H(0x9fb2c4):b>3.5?H(0x4f9b3a):H(0xffc22e); if(a>.5||b>.5){ add(max(ell(s,vec3(0,-.04,0),vec3(.5,.36,.48)),-s.y-.03),hc,.75,10.); add(cyl(s+vec3(0,.03,-.05),.03,.56,.03),hc,.75,10.); add(max(ell(s,vec3(0,-.03,0),vec3(.07,.41,.5)),-s.y),mix(hc,vec3(1),.4),.75,11.); }
    if(a>1.5||b>1.5) { vec3 z=s-vec3(0,.12,.46); z.yz=R(PI*.5)*z.yz; add(cyl(z,.06,.13,.03),H(0x5b4a4a),.6,12.); glow(sph(s,vec3(0,.12,.5),.1),H(0xfff6b0),.95,13.); } 
    if(a>3.5){ for(float t=-1.;t<2.;t+=2.) add(tap(s,vec3(t*.36,.12,0),vec3(t*.66,.52,.05),.12,.015),H(0xfff0d0),.6,14.); }
    if(b>2.5){ for(int i=0;i<5;i++){ vec3 d=normalize(vec3(sin(float(i)*1.3)*.7,.8,cos(float(i)*1.3)*.5)); add(leaf((s-d*.3)*mat3(1,0,0,0,1,0,0,0,1),.38,.12,.03),H(0x6fbf3f),.3,15.); } } }
  if(b>3.5){ vec3 z=polar(p-vec3(0,.14,0),9.,0.); add(tap(z,vec3(0,0,.8),vec3(0,.42,1.12),.12,.012),mix(H(0x6f9f3a),H(0xf0ffc0),smoothstep(.25,.5,p.y)),.3,16.); }
}
