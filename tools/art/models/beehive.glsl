void bee(vec3 p,vec3 c,float s,float id){ vec3 q=(p-c)/s; float d=ell(q,vec3(0),vec3(.17,.15,.22)); add(d*s,step(.5,fract(q.z*5.+.25))>.5?H(0xffcf2e):H(0x3a2620),.5,id); vec3 e=vec3(abs(q.x),q.yz); add(ell(e,vec3(.13,.17,-.03),vec3(.13,.035,.09))*s,H(0xe6f7ff),.8,id+.6); add(tap(q,vec3(0,0,-.2),vec3(0,0,-.32),.04,.006)*s,H(0x3a2620),.5,id); add(sph(e,vec3(.07,.05,.19),.035)*s,H(0x20141c),.9,id+.6); }
void model(vec3 p){
  float a=uA,b=uB,k=uAtk;
  vec3 straw=H(0xf2b83f),dk=H(0xb9762a),lid=H(0x9a5b2e);
  if(a>2.5){ straw=H(0xffa03a); dk=H(0xc4511f);} if(a>3.5){ straw=H(0xe85a3a); dk=H(0x8f2626);} if(b>2.5){ straw=H(0xffd76a); dk=H(0xd98a1f);} if(b>3.5){ straw=H(0xc79bff); dk=H(0x7a4bd0);} 
  float sq=1.+.05*k; p.y/=sq;
  // coiled skep
  D=1e5; for(int i=0;i<6;i++){ float y=.17+.225*float(i); float r=.7*sqrt(max(1.-pow(float(i)/6.3,2.4),0.)); vec3 q=p-vec3(0,y,0); float an=atan(q.x,q.z); float d=length(vec2(max(length(q.xz)-r+.12,0.),q.y))-.135; float tw=abs(fract(an*9./PI+q.y*2.+float(i)*.5)-.5); mold(d,mix(dk,straw,smoothstep(.05,.2,tw)),.15,1.,.03); }
  add(tor(p-vec3(0,1.5,0),.09,.05),dk,.2,2.);
  // door is the mouth
  add(ell(p,vec3(0,.34,.68),vec3(.17,.15+.05*k,.1)),H(0x4a2412),.05,3.); { vec3 z=p-vec3(0,.34,.7); z.yz=R(PI*.5)*z.yz; add(tor(z,.18+.02*k,.045),lid,.3,4.); }
  eyes(p,vec3(.225,.82,.58),.19,.25+.45*k,dk); C=mix(C,H(0xff8d5a),.65*cheek(p,vec3(.42,.6,.55),.13)*step(ID,1.5));
  add(cyl(p-vec3(0,.02,0),.05,.84,.04),lid,.3,5.); for(float s=-1.;s<2.;s+=2.) add(cap(p,vec3(s*.72,.1,-.2),vec3(s*.72,.1,.3),.06),lid*.8,.2,5.);
  // bees around it
  int n=2+int(a); for(int i=0;i<n;i++){ float an=.9+float(i)*(6.28/float(n))+k*.7; vec3 o=vec3(sin(an)*.98,.9+.35*sin(float(i)*2.3),cos(an)*.8); bee(p,o,a>2.5?1.25:1.,6.+float(i)*2.); }
  // roof and flowers
  if(a>.5){ vec3 s=p-vec3(0,1.38,0); add(cone(s,.14,.52,.16,.05),H(a>3.5?0xffc93c:0x3f9b5a),a>3.5?.8:.3,20.); }
  if(a>1.5){ for(float s=-1.;s<2.;s+=2.) add(tap(p,vec3(s*.3,1.3,.1),vec3(s*.55,1.75,.12),.1,.015),H(a>3.5?0xffc93c:0xfff0cf),.5,21.); }
  if(b>.5){ float an=atan(p.x,p.z); float drip=1.12-.18*(1.+min(b,3.)*.35)*(.5+.5*sin(an*5.+1.))*(.6+.4*sin(an*3.)); float r=.74*sqrt(max(1.-pow(max(p.y-.17,0.)/1.42,2.4),0.)); float d=max(length(p.xz)-r-.06,drip-p.y); d=max(d,p.y-1.52); add(d*.7,H(0xffa412),1.,22.); }
  if(b>1.5){ vec3 s=p-vec3(.72,.2,.52); add(cyl(s,.2,.2,.05),H(0xffb52e),1.,23.); add(cyl(s-vec3(0,.21,0),.045,.21,.03),H(0xe2503f),.4,24.); }
  if(b>2.5){ vec3 s=p-vec3(0,1.52,.02); float sc=b>3.5?1.7:1.35; bee(p,vec3(0,1.72,.05),sc,30.); vec3 t=p-vec3(0,1.72+.16*sc,.22*sc); vec3 z=polar(t,5.,0.); add(tap(z,vec3(0,0,.07),vec3(0,.13,.1),.05,.012),H(0xffc93c),.8,33.); }
}
