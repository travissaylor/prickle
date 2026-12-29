void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 fur=H(0xe07a35),deep=H(0xa84a22),cream=H(0xffe6c4),nut=H(0xb9722e),capc=H(0x6f4420);
  if(b>2.5){ fur=H(0x8f97a8); deep=H(0x565d70);} if(a>2.5) nut=H(0xf2a62a); if(a>3.5) nut=H(0xffd23f);
  // tail: a big curl behind
  { vec3 q=p-vec3(0,1.0,-.42); float t1=ell(p,vec3(0,.7,-.62),vec3(.34,.62,.3)); t1=smin(t1,ell(p,vec3(0,1.32,-.58),vec3(.42,.44,.36)),.2); t1=smin(t1,ell(p,vec3(0,1.62,-.3),vec3(.3,.24,.26)),.15); t1-=.03*noise(vec3(p.x*9.,p.y*4.,p.z*9.)); add(t1*.85,mix(deep,mix(fur,cream,smoothstep(1.2,1.75,p.y)*.6),smoothstep(.0,.2,abs(p.x)+.05)),.1,1.); }
  add(ell(p,vec3(0,.5,0),vec3(.5,.5,.45)),fur,.15,2.); if(ID==2.) C=mix(C,cream,smoothstep(.05,-.04,ell(p,vec3(0,.46,.3),vec3(.33,.4,.24))));
  vec3 hd=vec3(0,1.12,.14); mold(ell(p,hd,vec3(.52,.43,.44)),fur,.15,2.,.06);
  mold(ell(p,hd+vec3(0,-.13,.3),vec3(.3,.22,.2)),cream,.15,2.,.06); C=mix(C,H(0xff8d76),.7*cheek(p,hd+vec3(.36,-.1,.25),.13)*step(abs(ID-2.),.5));
  add(ell(p,hd+vec3(0,-.03,.5),vec3(.075,.055,.05)),H(0x4a1f22),.8,3.); add(box(p-hd-vec3(0,-.215,.46),vec3(.07,.06,.03),.02),vec3(1),.6,4.);
  eyes(p,hd+vec3(.225,.08,.33),.175,.05,deep);
  { vec3 e=vec3(abs(p.x),p.yz); add(tap(e,hd+vec3(.27,.28,-.02),hd+vec3(.38,.68,-.05),.16,.05),fur,.15,5.); add(tap(e,hd+vec3(.27,.3,.09),hd+vec3(.37,.58,.04),.08,.03),H(0xffb79a),.1,5.); add(ell(e,vec3(.3,.09,.32),vec3(.19,.11,.28)),deep,.2,6.); }
  // acorn hugged, or lifted when the round pays
  float sc=1.+.1*a; vec3 ac=vec3(0,mix(.56,1.78,k),mix(.58,.25,k)); vec3 q=(p-ac)/sc; add(ell(q,vec3(0,-.06,0),vec3(.24,.28,.24))*sc,nut,.85,7.); add(tap(q,vec3(0,-.3,0),vec3(0,-.4,0),.05,.015)*sc,nut,.6,7.); add(max(ell(q,vec3(0,.05,0),vec3(.29,.22,.29)),-q.y+.02)*sc-.008*sin(q.x*50.)*sin(q.y*50.),capc,.15,8.); add(cap(q,vec3(0,.24,0),vec3(.03,.36,0),.035)*sc,capc,.1,8.);
  for(float s=-1.;s<2.;s+=2.){ vec3 e=ac+vec3(s*.24*sc,-.08,mix(.08,.0,k)); add(tap(p,vec3(s*.4,.72,.12),e,.11,.09),fur,.15,9.); add(sph(p,e,.1),deep,.2,9.); }
  // Path A: piles of acorns. Path B: a satchel, a berry cap, a coat.
  if(a>.5) for(int i=0;i<int(1.+a*1.6);i++){ float an=1.1+float(i)*.86; vec3 o=vec3(sin(an)*.78,.15,cos(an)*.62); vec3 z=p-o; z.xy=R(float(i))*z.xy; add(ell(z,vec3(0),vec3(.15,.18,.15)),nut,.85,10.+float(i)); add(max(ell(z,vec3(0,.05,0),vec3(.18,.14,.18)),-z.y+.02),capc,.15,10.+float(i)); }
  if(a>1.5){ add(tor(p-vec3(0,.86,.06),.3,.075),H(0x3fa34a),.2,20.); }
  if(a>3.5){ vec3 s=p-hd-vec3(0,.44,-.02); vec3 z=polar(s,6.,0.); add(max(cone(s,.09,.22,.28,.03),-(length(s.xz)-.18)),H(0xffc93c),.8,24.); add(tap(z,vec3(0,.04,.25),vec3(0,.28,.3),.08,.02),H(0xffc93c),.8,24.); }
  if(b>.5){ vec3 s=p-vec3(0,.6,0); float an=dot(s,normalize(vec3(.75,1.,0.))); add(max(abs(an)-.055,ell(p,vec3(0,.52,0),vec3(.54,.54,.49)))*.8,H(0x7a4a2a),.3,21.); add(box(p-vec3(-.5,.36,.2),vec3(.19,.17,.14),.06),H(0x9a5f34),.35,22.); add(sph(p,vec3(-.52,.36,.35),.05),H(0xffc93c),.8,22.); }
  if(b>1.5){ for(int i=0;i<3;i++) add(sph(p,vec3(-.6+float(i)*.12,.56+.05*mod(float(i),2.),.2),.095),H(0xe0304a),.85,23.); }
  if(b>2.5){ vec3 s=p-hd-vec3(0,.1,.0); float m=max(abs(s.y)-.13,ell(p,hd,vec3(.55,.46,.47))); vec3 z=vec3(abs(p.x),p.yz)-hd-vec3(.225,.08,.33); if(s.z>.1) m=max(m,.19-length(z.xy)); add(m*.8,H(0x2b2f3d),.3,25.); add(tap(p,hd+vec3(-.3,.08,-.4),hd+vec3(-.68,-.02,-.55),.08,.03),H(0x2b2f3d),.2,25.); }
  if(b>3.5){ vec3 s=p-vec3(0,.72,-.12); add(max(abs(cone(s-vec3(0,-.22,0),.42,.66,.34,.05))-.03,s.z-.12)*.8,H(0x7a3fc0),.3,26.); add(sph(p,vec3(0,.88,.38),.075),H(0xffc93c),.9,27.); }
}
