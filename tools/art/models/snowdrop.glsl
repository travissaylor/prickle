void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 stem=H(0x4fae54),pet=H(0xffffff),shade=H(0xbfe0ff),in1=H(0x7bd06a);
  if(a>2.5){ pet=H(0xd6f2ff); shade=H(0x6ec1ff);} if(a>3.5){ pet=H(0xa9e4ff); shade=H(0x3b8df0);} if(b>2.5){ pet=H(0xe9dcff); shade=H(0x9c7bff); stem=H(0x3f8f86);} 
  // snowy mound and leaves
  add(ell(p,vec3(0,.02,0),vec3(.72,.24,.66))-.02*noise(p*7.),H(0xf4fbff),.3,1.);
  for(int i=0;i<4;i++){ float an=float(i)*1.57+.75; vec3 q=p-vec3(sin(an)*.2,.12,cos(an)*.16); q.xz=R(-an)*q.xz; q.yz=R(-.75)*q.yz; add(leaf(q,.85,.13,.035),mix(stem*.8,stem*1.15,smoothstep(0.,.1,abs(q.x))),.35,2.); }
  // stem, bowed over
  vec3 s0=vec3(0,.1,-.12),s1=vec3(0,1.2,-.3),s2=vec3(0,1.72,-.02),hd=vec3(0,1.14,.12);
  add(tap(p,s0,s1,.12,.09),stem,.35,3.); mold(tap(p,s1,s2,.09,.075),stem,.35,3.,.05); add(sph(p,s2+vec3(0,-.02,.02),.13),stem*1.1,.35,4.);
  // hanging bell with a face
  float open=.12*k; vec3 q=p-hd;
  add(ell(p,hd+vec3(0,.0,0),vec3(.5+open*.4,.54,.48+open*.4)),mix(pet,shade,smoothstep(.15,-.6,q.y)*.75),.5,5.);
  for(int i=0;i<6;i++){ float an=float(i)*PI/3.+PI/6.; vec3 d=vec3(sin(an),0,cos(an)); vec3 z=q; z.xz=R(-an)*z.xz; z-=vec3(0,-.2,.43+open); z.yz=R(-.28-open)*z.yz; if(abs(z.x)<.9) { add(ell(z,vec3(0),vec3(.27,.46,.09)),mix(pet,shade,smoothstep(.2,-.55,z.y)*.75),.5,6.+mod(float(i),2.)); } }
  // clear the petals off the face
  float fy=hd.y-.02; vec3 fc=vec3(0,fy,.16); add(ell(p,fc,vec3(.47,.42,.46)),mix(pet,vec3(1),.5),.4,9.);
  C=mix(C,H(0xffa3b5),.75*cheek(p,vec3(.33,fy-.14,.5),.13)*step(abs(ID-9.),.5));
  eyes(p,vec3(.2,fy+.05,.53),.17,.12+.3*k,shade*.8);
  add(ell(p,vec3(0,fy-.17,.61),vec3(.055+.05*k,.03+.08*k,.05)),H(0x3b4a8a),.3,13.);
  // little arms
  for(float s=-1.;s<2.;s+=2.){ vec3 o=vec3(s*.1,.7,-.2),e=vec3(s*.62,mix(.62,1.05,k),.2); add(tap(p,o,e,.07,.06),stem,.3,3.); add(sph(p,e,.12),pet,.4,14.); }
  if(a>.5){ vec3 z=polar(p-vec3(0,.12,0),7.,.2); add(tap(z,vec3(0,.02,.55),vec3(0,.38+.1*a,.78),.12,.012),H(0xa8ddff),.95,15.); }
  if(a>1.5){ add(tor(p-vec3(0,1.62,.0),.17,.06),H(0x3b8df0),.4,16.); add(tap(p,vec3(.12,1.62,.0),vec3(.62,1.45+.2*k,-.3),.1,.06),H(0x3b8df0),.4,16.); }
  if(a>2.5){ vec3 s=p-vec3(0,1.68,.06); vec3 z=polar(s,a>3.5?7.:5.,0.); float hh=a>3.5?.62:.42; add(tap(z,vec3(0,.0,.2),vec3(0,hh,.34),.1,.012),H(0xc9f0ff),.95,17.); }
  if(b>.5){ add(leaf((p-vec3(.1,1.75,-.05))*mat3(.7,-.7,0,.7,.7,0,0,0,1),.42,.13,.03),H(0x7a5cff),.4,18.); add(leaf((p-vec3(-.1,1.75,-.05))*mat3(.7,.7,0,-.7,.7,0,0,0,1),.42,.13,.03),H(0x7a5cff),.4,18.); }
  if(b>1.5){ for(float s=-1.;s<2.;s+=2.){ vec3 e=vec3(s*.62,mix(.62,1.05,k),.2); add(tap(p,e,e+vec3(s*.22,.48,.22),.09,.01),H(0xb9c8ff),.95,19.); } }
  if(b>2.5){ vec3 z=polar(p-vec3(0,.9,-.3),b>3.5?9.:6.,0.); z.y+=0.; vec3 w=p-vec3(0,1.1,-.38); float an=atan(w.x,w.y); float s=PI/(b>3.5?6.:4.); an=mod(an+s*.5,s)-s*.5; float l=length(w.xy); vec3 y=vec3(sin(an)*l,cos(an)*l,w.z); add(tap(y,vec3(0,.3,0),vec3(0,b>3.5?1.05:.85,0),.14,.012),H(0x9fb4ff),.95,20.); }
}
