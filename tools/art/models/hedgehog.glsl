void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 brown=H(0x8a5a3a), dark=H(0x5a3626), cream=H(0xffdfb2), tip=H(0xfff0cf);
  if(a>2.5){ dark=H(0xb4542a); tip=H(0xffd45e); } if(a>3.5){ dark=H(0xd8432f); tip=H(0xffe98a); }
  if(b>2.5){ dark=H(0x3f4a6b); tip=H(0xd9ecff); }
  vec3 bc=vec3(0,.74,-.04);
  add(ell(p,bc,vec3(.76,.72,.7)),brown,.1,1.);
  // quills
  float core=length((p-bc)/vec3(1.,.97,.95));
  float len=.42+.05*a+(a>3.5?.16:0.)+k*.12;
  if(core<1.75+len*.3){ float rr=.125; for(int i=0;i<74;i++){ vec3 d=fib(i,74.); float face=dot(d,normalize(vec3(0,-.12,1.))); if(face>.42||d.y<-.62) continue; vec3 o=bc+d*.55; vec3 e2=bc+d*(.74+len)+vec3(0,.06,-.10); float h=tapH(p,o,e2); add(tap(p,o,e2,rr,.018),mix(dark,tip,smoothstep(.62,.74,h)),.25,2.+mod(float(i),7.)); } }
  // face
  vec3 q=p; 
  mold(ell(q,vec3(0,.66,.36),vec3(.56,.5,.42)),cream,.12,1.,.05);
  mold(tap(q,vec3(0,.58,.6),vec3(0,.6,.98),.26,.11),cream,.12,1.,.12);
  C=mix(C,H(0xff9d86),.75*cheek(p,vec3(.4,.55,.68),.17)*step(ID,1.5));
  add(ell(p,vec3(0,.655,1.05),vec3(.125,.1,.1)),H(0x33202a),.9,12.);
  // mouth
  if(k>.5){ add(ell(p,vec3(0,.43,.82),vec3(.13,.11,.09)),H(0x8c2f3a),.2,13.); }
  // ears
  { vec3 e=vec3(abs(p.x),p.yz); add(ell(e,vec3(.48,1.14,.32),vec3(.2,.2,.1)),brown,.1,14.); add(ell(e,vec3(.47,1.13,.4),vec3(.125,.125,.05)),H(0xf2a58c),.1,14.); }
  eyes(p,vec3(.245,.83,.66),.215,.35+.5*k,dark);
  // feet and paws
  { vec3 e=vec3(abs(p.x),p.yz); add(ell(e,vec3(.33,.1,.42),vec3(.2,.12,.27)),cream*.9,.1,15.);
    vec3 h=vec3(.6,mix(.44,.78,k),mix(.54,.72,k)); add(ell(p*vec3(sign(p.x),1,1),h,vec3(.14,.13,.14)),cream,.1,16.); }
  // Path A: more quills. A leaf sash, a fan in the paws, then a bright mane.
  if(a>.5){ vec3 s=p-vec3(0,.33,.02); add(tor(vec3(s.x,s.y*1.1,s.z),.67,.085),H(0x6fbf3f),.2,18.); }
  if(a>1.5){ for(int i=-2;i<3;i++){ float an=float(i)*.24; for(float s=-1.;s<2.;s+=2.){ vec3 o=vec3(s*.6,mix(.46,.78,k),.66); vec3 e2=o+vec3(sin(an)*.5+s*.14,cos(an)*.5,.12); float h=tapH(p,o,e2); add(tap(p,o,e2,.05,.012),mix(dark,tip,smoothstep(.5,.6,h)),.3,19.+float(i)); if(a<2.5&&s<0.)break; } } }
  if(a>3.5){ vec3 s=p-vec3(0,1.36,.24); s.yz=R(-.35)*s.yz; vec3 z=polar(s,7.,0.); add(max(cone(s,.13,.3,.36,.03),-(length(s.xz)-.24)),H(0xffc93c),.8,24.); add(tap(z,vec3(0,.05,.33),vec3(0,.34,.4),.09,.02),H(0xffc93c),.8,24.); }
  // Path B: sharper aim. Headband, acorn-cup goggles, then a thorn bow.
  if(b>.5){ vec3 s=p-vec3(0,1.0,.12); s.yz=R(.28)*s.yz; float band=max(abs(length(s.xz/vec2(.7,.66))-1.)*.6-.05,abs(s.y)-.08); add(band*.8,H(b>2.5?0x2f7fd6:0xe2503f),.2,20.);
     add(leaf((p-vec3(-.62,1.05,-.1))*mat3(.8,.6,0,-.6,.8,0,0,0,1),.5,.13,.03),H(b>2.5?0x2f7fd6:0xe2503f),.2,20.); }
  if(b>1.5){ vec3 s=vec3(abs(p.x),p.yz)-vec3(.245,.83,.79); s.xz=R(-.28)*s.xz; s.yz=R(PI*.5)*s.yz; add(tor(s,.225,.05),H(0xf0a63a),.7,21.); add(cap(p,vec3(-.04,.86,.86),vec3(.04,.86,.86),.04),H(0xf0a63a),.7,21.); }
  if(b>2.5){ vec3 o=vec3(.62,mix(.5,.76,k),.86); vec3 s=p-o; float big=b>3.5?1.35:1.; s/=big; float ang=atan(s.y,s.x*-1.); float bow=max(length(vec2(length(s.xy-vec2(-.18,0.))-.52,s.z))-.055,-s.x+.02); add(bow*big,H(b>3.5?0xffc93c:0x9a5b2e),.5,22.); add(cap(s,vec3(.0,.48,0.),vec3(-.1*k,0,-.2*k),.014)*big,vec3(.95),.2,23.); add(cap(s,vec3(.0,-.48,0.),vec3(-.1*k,0,-.2*k),.014)*big,vec3(.95),.2,23.);
     vec3 t0=vec3(0,0,-.35),t1=vec3(0,0,.55); float h=tapH(s,t0,t1); add(tap(s,t0,t1,.05,.012)*big,mix(H(0x4d8f3a),H(b>3.5?0xff5a4d:0xd9ecff),smoothstep(.55,.6,h)),.6,23.); }
  if(b>3.5){ vec3 s=p-vec3(0,1.34,-.05); add(ell(s,vec3(0,.04,0),vec3(.46,.24,.44)),H(0x8a5a2e),.3,25.); add(tap(p,vec3(0,1.5,-.05),vec3(.1,1.78,-.05),.06,.05),H(0x6b4423),.2,25.); }
}
