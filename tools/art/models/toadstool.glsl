void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 cap1=H(0xee3f3a),spot=H(0xfff6e6),stalk=H(0xfff4e2),gill=H(0xf2c9a0);
  if(a>1.5) cap1=H(0xff7a1f); if(a>2.5) cap1=H(0xffb01f); if(b>.5){ cap1=H(0x3fb0d8); spot=H(0xd8ffef);} if(b>2.5){ cap1=H(0x7d4fd6); spot=H(0xb6ff6a);} if(b>3.5) cap1=H(0x4a2fa8);
  float sq=1.-.07*k; p.y/=sq;
  add(tap(p,vec3(0,.2,0),vec3(0,1.0,0),.52,.45),stalk,.2,1.);
  float w=a>3.5?1.08:.98; vec3 cc=vec3(0,1.12,-.1); vec3 q=p-cc; q.yz=R(-.2)*q.yz; vec3 p0=p; p=q+cc;
  float dome=max(ell(p,cc,vec3(w,.74,w)),-q.y-.02+.0*q.x); dome=smin(dome,1e5,.01); add(dome-.03,cap1,.7,2.);
  { float an=atan(q.x,q.z); add(max(ell(p,cc+vec3(0,.0,0),vec3(w*.93,.2,w*.93)),q.y),mix(gill,gill*.72,step(.5,fract(an*7.))),.1,3.); }
  if(ID==2.){ vec3 d=normalize(q/vec3(w,.74,w)); for(int i=0;i<15;i++){ vec3 f=fib(i,22.); float r=.17+.09*hash(vec2(float(i),3.)); if(length(d-f)<r){ C=spot; G=.4; if(b>.5) E=.55; } } }
  p=p0; eyes(p,vec3(.22,.68,.42),.21,.05,cap1*.7); C=mix(C,H(0xff9d86),.75*cheek(p,vec3(.38,.44,.36),.14)*step(ID,1.5));
  add(ell(p,vec3(0,.42,.5),vec3(.075,.03+.05*k,.05)),H(0x7a4a35),.2,5.);
  { vec3 e=vec3(abs(p.x),p.yz); add(ell(e,vec3(.27,.06,.2),vec3(.22,.12,.27)),stalk*.9,.2,6.); add(tap(e,vec3(.42,.5,.1),vec3(.68,mix(.4,.74,k),.26),.09,.1),stalk,.2,6.); }
  // little companions
  int n=int(max(a,b)); for(int i=0;i<n;i++){ float s=i==0?1.:i==1?-1.:i==2?.85:-.85; float zz=i<2?.38:-.52; vec3 o=vec3(s*.82,0,zz); float h=.34-.04*float(i); add(tap(p,o,o+vec3(0,h,0),.11,.08),stalk,.2,7.); add(max(ell(p,o+vec3(0,h,0),vec3(.25,.22,.25)),-(p.y-h+.02)),cap1,.7,8.); if(b>.5&&D<.01&&ID==8.) E=.35; }
  if(a>.5&&a<3.5){ add(tor(p-vec3(0,.2,0),.53,.075),H(0x6fbf3f),.2,9.); }
  if(a>2.5){ vec3 z=polar(q-vec3(0,.02,0),12.,0.); add(sph(z,vec3(0,0,w),.085),H(0xfff0a0),.6,10.); }
  if(a>3.5){ vec3 z=polar(p-vec3(0,.03,0),9.,.3); add(ell(z,vec3(0,.12,1.12),vec3(.13,.1,.13)),H(0xfff6e6),.6,11.); add(tap(z,vec3(0,-.02,1.12),vec3(0,.1,1.12),.06,.05),stalk,.2,11.); vec3 s=p-vec3(0,1.8,-.02); vec3 y=polar(s,6.,0.); add(max(cone(s,.1,.24,.3,.03),-(length(s.xz)-.2)),H(0xffc93c),.8,24.); add(tap(y,vec3(0,.04,.27),vec3(0,.3,.33),.08,.02),H(0xffc93c),.8,24.); }
  if(b>1.5){ for(int i=0;i<5;i++){ float an=float(i)*1.256; vec3 o=cc+vec3(sin(an)*w*.86,-.02,cos(an)*w*.86); add(tap(p,o,o-vec3(0,.2+.08*mod(float(i),2.),0),.07,.05),spot,.6,12.); if(D<.01&&ID==12.) E=.6; } }
  if(b>2.5){ for(int i=0;i<6;i++){ vec3 d=fib(i+1,16.); d.y=abs(d.y); vec3 o=cc+d*vec3(w,.74,w); add(tap(p,o,o+d*.3,.13,.09),cap1*1.1,.5,13.); glow(sph(p,o+d*.33,.1),H(0xb6ff6a),.75,14.); } }
  D*=.92;
}
