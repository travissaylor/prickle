// uVar: 0-7 the basic layers, 8 walnut shell, 9 moss, 10 frost, 11 pea pod, 12 gourd (uA = cracks).

void body(vec3 p,vec3 c,vec3 r,vec3 col,float gl){ float d=ell(p,c,r); d=smin(d,tap(p,c-vec3(0,r.y*.6,0),c-vec3(0,r.y*1.1,0),r.x*.42,.09),.16); add(d,col,gl,1.); }
float star(vec2 p,float r){ float a=atan(p.x,p.y); float s=2.*PI/5.; a=mod(a+s*.5,s)-s*.5; float l=length(p); vec2 q=l*vec2(sin(abs(a)),cos(a)); vec2 A=vec2(0,r),B=.45*r*vec2(sin(s*.5),cos(s*.5)); vec2 e=B-A; return ((q.x-A.x)*e.y-(q.y-A.y)*e.x)/length(e)*-1.; }
void model(vec3 p){
  int v=int(uVar+.5);
  vec3 cols[8]=vec3[8](H(0xff8f9a),H(0xff8a1f),H(0xffd21f),H(0x35c46a),H(0x2f8dff),H(0x9a4dff),H(0x39406e),H(0xfff4ea));
  vec3 c=vec3(0,1.02,0), r=vec3(.74,.86,.74);
  vec3 col=v<8?cols[v]:v==8?H(0xffb347):v==9?H(0xff8a1f):v==10?H(0xbfe9ff):v==11?H(0x7ccf3a):H(0xf08a24);
  if(v==11) r=vec3(.62,.95,.62);
  if(v==12){ r=vec3(.82,.84,.82); }
  vec3 q=p-c; float a=atan(q.x,q.z);
  if(v==12){ float d=ell(p,c-vec3(0,.12,0),vec3(.84,.66,.84)); d=smin(d,ell(p,c+vec3(0,.56,0),vec3(.5,.46,.5)),.2)-.035*cos(a*8.); add(d,mix(H(0xf6c04a),H(0x4f9b3a),smoothstep(.15,-.15,q.y-.32+.09*sin(a*8.))),.45,1.);
     float cr=abs(fract(noise(p*2.6)*3.)-.5); if(uA>.5&&cr<.035+.03*uA&&ID==1.){ C=H(0x4a2412); G=.05; } if(uA>1.5&&noise(p*3.+7.)>.64){ C=H(0xffe9a8); G=0.; } }
  else { body(p,c,r,col,.92); }
  bool on=ID==1.; vec3 w=vec3(1.);
  // Every layer has its own marking, so colour is never the only clue.
  if(on&&v==1&&abs(q.y-.02)<.15) C=H(0xfff3dc);
  if(on&&v==2){ vec3 z=polar(q,5.,q.y>0.1?0.:PI/5.); if(length(vec2(z.x,abs(q.y-.1)-.3))<.155) C=H(0xf0572a); }
  if(on&&v==3){ float zz=abs(fract(a*7./(2.*PI))-.5)*.6; if(abs(q.y-.12+zz*.9)<.115) C=H(0xf4ffd0); }
  if(on&&v==4){ vec3 z=polar(q,4.,0.4); if(star(vec2(z.x,q.y-.06),.36)<0.) C=w; }
  if(on&&v==5){ if(fract(a*4./PI+.25+q.y*.0)<.42) C=H(0xf2c8ff); }
  if(on&&v==6){ vec3 z=polar(q,3.,.35); vec2 m=vec2(z.x,q.y-.08); if(length(m)<.36&&length(m-vec2(.16,.1))>.3) C=H(0xffe27a); if(length(m-vec2(.2,.14))<.07) C=H(0xffe27a); }
  if(on&&v==7){ float h=a/(2.*PI)*6.+q.y*1.6; float k=fract(h)*4.; vec3 c1=k<1.?H(0xff7a9c):k<2.?H(0xffcf3f):k<3.?H(0x52d6a4):H(0x6aa8ff); C=mix(C,c1,smoothstep(.0,.12,abs(fract(k)-.5)<.36?1.:0.)); }
  if(v==8){ float gr=noise(p*vec3(5.,3.,5.))*.09+.03*cos(a*7.+q.y*3.); float d=max(ell(p,c+vec3(0,.02,0),vec3(.86,.9,.86))-gr*.5,-(abs(a*.0+q.x)-.035)); d=max(d,-(q.y+.62)); add(d,mix(H(0x8c5a2c),H(0xc58f52),noise(p*vec3(6.,4.,6.))),.12,2.); add(tor(p-vec3(0,1.94,0),.09,.045),H(0x6b4423),.2,3.); }
  if(v==9){ float d=ell(p,c+vec3(0,.02,0),vec3(.8,.88,.8))-.09*noise(p*7.)-.05*noise(p*15.); d=max(d,-(q.y+.5+.12*sin(a*5.))); add(d*.8,mix(H(0x3f7a2c),H(0x9ac94b),noise(p*8.)),.0,2.); vec3 z=polar(q,4.,.3); add(ell(vec3(z.x,q.y-.25,z.z-.8),vec3(0),vec3(.13,.13,.07)),H(0xfff3f7),.1,4.); add(sph(vec3(z.x,q.y-.25,z.z-.86),vec3(0),.055),H(0xffd23f),.2,5.); }
  if(v==10){ if(on){ vec3 z=polar(q,3.,.35); vec2 m=vec2(z.x,q.y-.06); float an=mod(atan(m.x,m.y)+PI/6.,PI/3.)-PI/6.; vec2 s=length(m)*vec2(sin(an),cos(an)); if(length(m)<.4&&(abs(s.x)<.045||abs(abs(s.x)-(s.y-.2)*.8)<.04)) C=w; }
     vec3 z=polar(p,6.,0.); float ic=1e5; ic=tap(z,vec3(0,.62,.5),vec3(0,.1+.12*sin(floor((atan(p.x,p.z)+PI/6.)/(PI/3.))*2.7),.62),.13,.015); add(ic,H(0xe6f8ff),.9,6.); add(ell(p,c+vec3(0,.62,0),vec3(.5,.3,.5))-.05*noise(p*6.),H(0xffffff),.3,7.); }
  if(v==11){ carve(ell(p,c+vec3(.12,0,.62),vec3(.23,.72,.4)),.03); for(int i=0;i<4;i++) add(sph(p,c+vec3(.1,.45-float(i)*.3,.34),.17),H(0xc4f06a),.8,8.+float(i)); }
  // knot and curl
  if(v!=11) add(cone(p-vec3(0,.09,0),.07,.15,.05,.02),col*.8,.6,12.); 
  if(v==11||v==12){ add(tap(p,c+vec3(0,r.y*(v==11?.95:1.1),0),c+vec3(.12,r.y*1.05+.3,0),.09,.06),H(0x4c8a2a),.2,13.); add(leaf((p-c-vec3(.05,r.y*(v==11?1.:1.15),0.))*mat3(.3,-.95,0,.95,.3,0,0,0,1),.5,.17,.03),H(0x5fb038),.2,14.); }
}
