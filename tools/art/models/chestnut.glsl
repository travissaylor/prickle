void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 husk=H(0x9ccc45),deep=H(0x5c8f2c),nut=H(0xb8642c),tip=H(0xe9f59a);
  if(a>2.5){ husk=H(0xf0a63a); deep=H(0xb4621f); tip=H(0xffe9a0);} if(a>3.5){ husk=H(0x7a4bd0); deep=H(0x43278a); tip=H(0xffd45e); nut=H(0xb8642c);}
  if(b>2.5){ husk=H(0x5c6b7a); deep=H(0x37414e); tip=H(0xff7a4a);} 
  vec3 c=vec3(0,.72,0);
  add(ell(p,c+vec3(0,.02,.03),vec3(.6,.6,.58)),nut,.85,1.);
  if(ID==1.){ C=mix(C,H(0xffe3b8),smoothstep(.24,.2,p.y-c.y-.16*abs(p.x))); G=.45; } add(tap(p,c+vec3(0,.56,.2),c+vec3(.04,.74,.3),.06,.02),H(0xffe3b8),.3,12.);
  // Spiky husk, open at the front like a hood.
  float op=.12+.1*k; vec3 q=p-c; float shell=max(abs(length(q/vec3(1.,1.,1.))-.7)-.055, dot(normalize(q),normalize(vec3(0,.12,1.)))-.42+op*.5);
  add(shell*.85,mix(deep,husk,smoothstep(.62,.72,length(q))),.15,2.);
  float len=.27+.05*step(.5,a)+.07*step(3.5,a)+.05*k;
  if(length(q)<1.6) for(int i=0;i<64;i++){ vec3 d=fib(i,64.); if(dot(d,normalize(vec3(0,.12,1.)))>.36-op*.5||d.y<-.75) continue; vec3 o=c+d*.68,e=c+d*(.76+len); float h=tapH(p,o,e); add(tap(p,o,e,.085,.014),mix(husk,tip,h),.2,3.+mod(float(i),6.)); }
  eyes(p,vec3(.205,.8,.5),.2,.15+.5*k,nut*.6);
  C=mix(C,H(0xffa48a),.8*cheek(p,vec3(.36,.6,.46),.13)*step(ID,1.5));
  add(ell(p,vec3(0,.575,.6),vec3(.055+.05*k,.022+.08*k,.05)),H(0x6b3a22),.3,13.);
  { vec3 e=vec3(abs(p.x),p.yz); add(ell(e,vec3(.3,.07,.3),vec3(.2,.1,.27)),nut*.8,.4,14.); }
  // Paws hold the next burr overhead.
  float by=mix(1.0,1.62,k), bz=mix(.75,.35,k), br=a>1.5?.34:.25; if(a>3.5) br=.42;
  vec3 bc=vec3(mix(.62,.0,k),by-.25*(1.-k),bz);
  for(float s=-1.;s<2.;s+=2.){ vec3 o=vec3(s*.55,.66,.3); vec3 e=k>.5?bc+vec3(s*br,-.1,0):(s>0.?bc-vec3(0,br,0):vec3(-.7,.45,.5)); add(cap(p,o,e,.075),nut*.8,.4,15.); add(sph(p,e,.11),nut,.6,15.); }
  vec3 bcol=b>2.5?H(0x3a3f4a):a>3.5?H(0xffc93c):husk;
  add(sph(p,bc,br),bcol,b>2.5?.8:.2,16.);
  if(b<2.5){ for(int i=0;i<22;i++){ vec3 d=fib(i,22.); add(tap(p,bc+d*br*.85,bc+d*br*1.55,.07,.012),mix(bcol,tip,.6),.2,17.); } }
  else { add(tap(p,bc+vec3(0,br*.9,0),bc+vec3(.08,br*1.6,.04),.05,.035),H(0xd9b98a),.1,17.); glow(sph(p,bc+vec3(.08,br*1.65,.04),.075),H(0xffb52e),.9,18.); }
  if(a>.5){ vec3 s=p-vec3(0,.24,0); add(tor(s,.56,.07),H(0xe2503f),.2,19.); }
  if(b>.5){ vec3 s=p-vec3(0,1.38,-.02); s.yz=R(-.2)*s.yz; add(ell(s,vec3(0),vec3(.36,.22,.36)),H(b>1.5?0xffc93c:0x3e8fd0),.7,20.); add(cyl(s-vec3(0,-.08,.1),.03,.46,.03),H(b>1.5?0xffc93c:0x3e8fd0),.7,20.); if(b>1.5) glow(sph(s,vec3(0,.05,.36),.1),H(0xfff6c0),.9,21.); }
  if(b>3.5){ vec3 s=p-vec3(-.62,1.02,-.45); s.yz=R(.45)*s.yz; float t=max(cyl(s,.5,.25,.03),-(length(s.xz)-.17)); add(t,H(0x5c6b7a),.8,22.); add(tor(s-vec3(0,.46,0),.23,.06),H(0xffc93c),.8,23.); add(tor(s+vec3(0,.2,0),.25,.05),H(0xffc93c),.8,23.); }
  if(a>3.5){ vec3 s=p-vec3(0,1.52,-.05); vec3 z=polar(s,6.,0.); add(max(cone(s,.1,.24,.3,.03),-(length(s.xz)-.2)),H(0xffc93c),.8,24.); add(tap(z,vec3(0,.04,.27),vec3(0,.28,.32),.08,.02),H(0xffc93c),.8,24.); }
}
