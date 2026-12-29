void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 stem=H(0x6fbf4a),leafc=H(0x3f9b3f),fl=H(0xffffff),core=H(0xe9d8b8);
  if(a>2.5){ fl=H(0xd8ecff);} if(a>3.5) fl=H(0xaed4ff); if(b>2.5){ fl=H(0xffe25a); core=H(0xf0a020);} if(b>3.5){ fl=H(0xffb03a); core=H(0xe0602a);} 
  for(int i=0;i<6;i++){ float an=float(i)*PI/3.+.3; vec3 q=p-vec3(sin(an)*.1,.06,cos(an)*.1); q.xz=R(-an)*q.xz; q.yz=R(-1.15)*q.yz; float jag=.05*abs(sin(q.y*16.)); add(leaf(q,.95,.2-jag,.035),mix(leafc,leafc*1.5,smoothstep(.05,.0,abs(q.x))),.3,1.); }
  add(tap(p,vec3(0,.05,0),vec3(0,.7,0),.13,.1),stem,.35,2.);
  vec3 c=vec3(0,1.14,0); vec3 q=p-c; q.z+=.08*k; float rr=.5+.05*k;
  add(sph(q,vec3(0),rr),core,.2,3.);
  // fluff: many parasol seeds
  float l=length(q); float puff=a>3.5?1.05:a>.5||b>.5?.95:.88; add(sph(q,vec3(0,0,-.14),.66),fl*.8,0.,5.); if(l<puff+.5) for(int i=0;i<84;i++){ vec3 d=fib(i,84.); if(dot(d,normalize(vec3(0,-.06,1.)))>.55||d.y<-.86) continue; float h=tapH(q,d*.4,d*puff); float br=.135+.05*hash(vec2(float(i),4.)); vec3 o=d*(puff-.09*hash(vec2(float(i),9.))); mold(length(q-o)-br-.018*noise(q*22.),mix(fl*.8,fl,.5+.5*hash(vec2(float(i),1.))),.0,5.,.035); }
  // face pad
  add(ell(q,vec3(0,-.02,.3),vec3(.5,.45,.42)),b>2.5?H(0xffd060):H(0xfff3da),.2,12.);
  C=mix(C,H(0xff9d86),.75*cheek(q,vec3(.36,-.14,.6),.13)*step(abs(ID-12.),.5));
  eyes(q,vec3(.215,.07,.6),.2,.1+.5*k,H(0xb9956a));
  if(k>.5){ vec3 z=q-vec3(0,-.19,.73); z.yz=R(PI*.5)*z.yz; add(tor(z,.085,.05),H(0xff8f7a),.5,13.); add(sph(q,vec3(0,-.19,.69),.085),H(0x5b1f2b),.1,14.); }
  else add(ell(q,vec3(0,-.2,.7),vec3(.085,.035,.05)),H(0x7a2f35),.2,14.);
  for(float s=-1.;s<2.;s+=2.){ vec3 q2=p-vec3(s*.08,.52,.05); q2.xy=R(-s*(1.0+.4*k))*q2.xy; add(leaf(q2,.62,.14,.04),stem,.35,15.); }
  if(a>.5){ add(tor(p-vec3(0,.66,.0),.17,.075),H(0x3e8fd0),.3,16.); add(tap(p,vec3(.12,.66,-.05),vec3(.5,.45,-.4-.15*k),.1,.05),H(0x3e8fd0),.3,16.); }
  if(a>1.5){ vec3 s=p-vec3(-.78,.42,.2); s.xz=R(.5)*s.xz; add(cap(p,vec3(-.78,0,.2),vec3(-.78,.55,.2),.04),H(0xb98a50),.2,17.); vec3 w=s-vec3(0,.2,.08); float an=atan(w.x,w.y)+k*.4; an=mod(an+PI/4.,PI/2.)-PI/4.; float r=length(w.xy); add(box(vec3(sin(an)*r-.06,cos(an)*r-.17,w.z),vec3(.075,.15,.02),.02),H(0xff6f61),.5,18.); add(sph(w,vec3(0),.06),H(0xffc93c),.8,19.); }
  if(a>2.5){ vec3 s=p-c-vec3(0,puff-.02,-.02); for(int i=0;i<(a>3.5?4:3);i++){ float y=float(i)*.15; add(tor(s-vec3(.05*sin(float(i)*2.),y,0),.13+.085*float(i),.055),H(0x8fc7ff),.6,20.+float(i)); } }
  if(b>.5){ add(tor(p-vec3(0,.66,.0),.17,.075),H(0xe2503f),.3,16.); }
  if(b>1.5){ for(int i=0;i<4;i++){ float an=1.0+float(i)*1.4; vec3 o=vec3(sin(an)*.9,.25+.2*mod(float(i),2.),cos(an)*.75); add(tap(p,o,o+vec3(0,.22,0),.05,.02),H(0x8a5a2e),.3,24.); add(ell(p,o+vec3(0,.3,0),vec3(.15,.07,.15)),fl,.1,25.); } }
  if(b>2.5){ vec3 z=q; float an=atan(q.x,q.y), s=2.*PI/(b>3.5?13.:10.); an=mod(an+s*.5,s)-s*.5; float r=length(q.xy); z=vec3(sin(an)*r,cos(an)*r,q.z); add(tap(z,vec3(0,.5,.12),vec3(0,puff+.3,.05),.16,.02),mix(H(0xff8a1f),H(0xffe25a),smoothstep(.5,1.1,length(q))),.35,26.); }
  if(b>3.5){ vec3 s=q-vec3(0,puff-.04,0); vec3 z=polar(s,6.,0.); add(max(cone(s,.1,.24,.3,.03),-(length(s.xz)-.2)),H(0xffc93c),.8,27.); add(tap(z,vec3(0,.04,.27),vec3(0,.28,.32),.08,.02),H(0xffc93c),.8,27.); }
}
