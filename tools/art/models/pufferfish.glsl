void model(vec3 p){
  float a=uA,b=uB,k=uAtk; float puff=1.+.12*k;
  vec3 top=H(0xffb733),bel=H(0xfff4dc),fin=H(0xff7a2f),spine=H(0xfffaf0);
  if(a>2.5){ top=H(0x3f9bff); fin=H(0x1f5fd0); bel=H(0xdff3ff);} if(a>3.5){ top=H(0x3d4a8f); fin=H(0xffc93c);} if(b>2.5){ top=H(0xff5f7a); fin=H(0xb52a5a); spine=H(0xffe35c);} if(b>3.5){ top=H(0x9a3fd6); fin=H(0xff5f7a);} 
  vec3 c=vec3(0,.74,0),r=vec3(.72,.66,.7)*puff*(b>1.5?1.08:1.);
  // lily pad
  { vec3 q=p-vec3(0,.05,0); float an=atan(q.x,q.z); add(max(cyl(q,.045,1.06,.04),.1-length(q-vec3(.95,0,.55))+.18),mix(H(0x3f9b46),H(0x7fd05a),step(.93,cos(an*9.))*.6+.4*smoothstep(1.,.3,length(q.xz))),.35,1.); }
  add(ell(p,c,r),mix(bel,top,smoothstep(-.08,.12,p.y-c.y+.06*sin(p.x*7.))),.6,2.);
  if(ID==2.&&p.y>c.y+.1){ vec3 d=normalize(p-c); for(int i=0;i<10;i++){ vec3 f=fib(i,20.); if(length(d-f)<.13) C=fin; } }
  float L0=.24+.12*k+.05*step(.5,b)+.09*step(2.5,b)+.06*step(3.5,b); vec3 nz=normalize(vec3(0,.05,1));
  for(int i=0;i<52;i++){ vec3 d=fib(i,52.); if(dot(d,nz)>.74||d.y<-.7) continue; vec3 o=c+d*r*.94,e=o+d*L0; add(tap(p,o,e,.075,.013),mix(top,spine,smoothstep(0.,.5,tapH(p,o,e))),.4,3.+mod(float(i),5.)); }
  eyes(p,c+vec3(.29,.16,.52)*puff,.21,.15+.4*k,fin);
  C=mix(C,H(0xff8d76),.7*cheek(p,c+vec3(.42,-.08,.5),.13)*step(abs(ID-2.),.5));
  // puckered lips
  { vec3 z=p-c-vec3(0,-.12,.68*puff+.04); z.yz=R(PI*.5)*z.yz; add(tor(z,.085+.03*k,.055),H(0xff6f61),.7,9.); add(sph(p,c+vec3(0,-.12,.66*puff),.08),H(0x5b1f2b),.2,10.); }
  for(float s=-1.;s<2.;s+=2.){ vec3 q=p-c-vec3(s*.7*puff,-.05,.02); q.xy=R(s*(.5+.5*k))*q.xy; add(ell(q,vec3(s*.17,0,0),vec3(.24,.2,.05))-.012*cos(q.y*50.),fin,.5,11.); }
  { vec3 q=p-c-vec3(0,.1,-.86*puff); add(ell(q,vec3(0,.02,-.1),vec3(.05,.3,.22))-.012*cos(q.y*45.),fin,.5,12.); vec3 t=p-c-vec3(0,r.y,-.05); add(ell(t,vec3(0,.05,0),vec3(.05,.2,.26))-.012*cos(t.z*45.),fin,.5,12.); }
  if(a>.5||b>.5){ vec3 z=p-vec3(.72,.1,.62); vec3 q=polar(z,6.,0.); add(ell(q,vec3(0,.08,.13),vec3(.08,.05,.15)),H(0xffc0dc),.4,13.); add(sph(z,vec3(0,.1,0),.08),H(0xffe14a),.4,14.); }
  if(a>1.5){ vec3 s=p-c-vec3(0,.02,.0); for(float t=-1.;t<2.;t+=2.) { vec3 o=vec3(t*.62,.3,.38); add(sph(s,o*1.12,.17),H(0xbfeaff),1.,15.); } }
  if(a>2.5){ vec3 s=p-c-vec3(0,.6*puff,.05); s.yz=R(-.15)*s.yz; add(cyl(s-vec3(0,.1,0),.1,.36,.05),vec3(.97),.4,16.); add(cyl(s-vec3(0,.02,.12),.025,.4,.02),H(0x24305c),.8,17.); add(cyl(s-vec3(0,.05,0),.035,.375,.02),H(a>3.5?0xffc93c:0x24305c),.8,17.); add(sph(s,vec3(0,.12,.36),.08),H(0xffc93c),.9,18.); }
  if(a>3.5){ for(float t=-1.;t<2.;t+=2.){ vec3 o=c+vec3(t*.82,.02,.0); add(cap(p,o,o+vec3(0,.02,.75),.17),H(0x55608f),.85,19.); vec3 z=p-o-vec3(0,.02,.88); z.yz=R(PI*.5)*z.yz; add(tor(z,.13,.05),H(0xffc93c),.9,20.); add(sph(p,o+vec3(0,.02,.82),.12),H(0x20243a),.2,20.); } }
  if(b>3.5){ vec3 s=p-c-vec3(0,.66*puff,0.); vec3 z=polar(s,6.,0.); add(max(cone(s,.1,.24,.3,.03),-(length(s.xz)-.2)),H(0xffc93c),.8,24.); add(tap(z,vec3(0,.04,.27),vec3(0,.28,.32),.08,.02),H(0xffc93c),.8,24.); }
}
