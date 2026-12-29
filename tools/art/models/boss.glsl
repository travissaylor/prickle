// uVar: 0 marrow, 1 melon, 2 aubergine, 3 harvest moon. uA: damage stage 0-3. Flies along +z.
void model(vec3 p){
  int v=int(uVar+.5); float dm=uA;
  vec3 c=vec3(0,1.05,0); vec3 r=v==0?vec3(.52,.5,1.12):v==1?vec3(.72,.7,1.0):v==2?vec3(.56,.56,1.05):vec3(1.0,.82,1.0);
  vec3 q=p-c; float an=atan(q.x,q.y); float z=q.z/r.z;
  vec3 col,col2; float gl=.55;
  if(v==0){ col=H(0x3f9a3c); col2=H(0xb9e07a);} else if(v==1){ col=H(0x2f8f55); col2=H(0x9fe08a);} else if(v==2){ col=H(0x6a35a8); col2=H(0x8f55d0); gl=.95;} else { col=H(0xff8a1f); col2=H(0xffb445);} 
  float d;
  if(v==2){ float w=mix(.62,1.12,smoothstep(1.,-.6,z)); d=ell(q,vec3(0),vec3(r.xy*w,r.z)); }
  else if(v==3){ float a2=atan(q.x,q.z); d=ell(q,vec3(0),r)-.055*(abs(cos(a2*6.))-.5); }
  else d=ell(q,vec3(0),r)-(v==0?.018*cos(an*10.):0.);
  float pat=v==0?smoothstep(-.2,.5,cos(an*10.)+.6*noise(p*9.)-.5):v==1?smoothstep(.0,.25,sin(an*7.+1.5*noise(p*4.)*2.)):v==2?0.:smoothstep(.2,1.,abs(cos(atan(q.x,q.z)*6.)));
  add(d*.85,mix(col,col2,pat),gl,1.);
  // Damage: scuffs and cracks, then patches, then holes that show the balloons inside.
  if(ID==1.&&dm>.5){ float cr=abs(noise(p*3.1+3.)-.5); if(cr<.012+.012*dm) { C*=.28; G=.05; } float sc=noise(p*2.2+11.); if(sc>.74-.05*dm) C=mix(C,H(0x3a2a2a),.35); }
  if(dm>1.5) for(int i=0;i<3;i++){ vec3 f=normalize(vec3(i==0?.7:i==1?-.75:.2,.55,i==0?.35:i==1?-.1:-.6)); vec3 o=f*r; vec3 w=q-o; float m=max(max(abs(dot(w,normalize(cross(f,vec3(0,1,.2)))))-.17,abs(dot(w,normalize(cross(f,cross(f,vec3(0,1,.2))))))-.14),abs(ell(q,vec3(0),r)-.03)-.03); add(m*.7,i==0?H(0xffd98a):i==1?H(0xe2607a):H(0x7ac0e8),.1,2.+float(i)); }
  if(dm>2.5) for(int i=0;i<3;i++){ vec3 f=normalize(vec3(i==0?-.35:i==1?.85:-.8,i==0?.8:.25,i==0?.35:i==1?-.35:.35)); float h=length(q-f*r)-(v==3?.3:.21); if(ID<9.&&h<.0&&D<.05){ C=H(0x2a1620); G=0.; if(h<-.06){ vec3 b=i==0?H(0xff8f9a):i==1?H(0xffd21f):H(0x2f8dff); C=b; G=.9; } } }
  // face
  float fz=v==2?.86:v==3?.8:.84; vec3 e=v==0?vec3(.23,.12,.96):v==1?vec3(.3,.12,.86):v==2?vec3(.22,.1,.93):vec3(.38,.16,.86);
  float er=v==3?.25:v==1?.2:.17; eyes(q,e,er,.9,col*.45);
  { vec3 m=q-vec3(0,-e.y-(v==3?.12:.03),v==0?1.0:v==1?.9:v==2?.95:.93); m.y+=m.x*m.x*(-.9); add(ell(m,vec3(0),vec3(v==3?.3:.18,.045+.02*dm,.08)),H(0x3a1420),.1,20.); if(v==3) for(float s=-1.;s<2.;s+=2.) add(box(m-vec3(s*.11,.01,.05),vec3(.05,.05,.05),.015),H(0xfff0cf),.3,21.); }
  // ropes and basket
  float bw=v==3?.34:.24, by=-r.y-.32; 
  for(float s=-1.;s<2.;s+=2.) for(float t=-1.;t<2.;t+=2.) add(cap(q,vec3(s*r.x*.62,-r.y*.55,t*r.z*.4),vec3(s*bw*.8,by+.08,t*bw*1.1),.022),H(0xd9b98a),.1,22.);
  { vec3 b=q-vec3(0,by-.05,0); float w=max(box(b,vec3(bw,.17,bw*1.35),.07),-box(b-vec3(0,.12,0),vec3(bw-.05,.16,bw*1.35-.05),.05)); add(w,mix(H(0x8a5a2e),H(0xc98f4e),step(.5,fract(b.y*9.+.5*step(.5,fract((b.x+b.z)*7.))))),.15,23.); add(box(b-vec3(0,.16,0),vec3(bw+.03,.035,bw*1.35+.03),.03),H(0x7a4a2a),.3,24.); }
  // bands
  for(float t=-1.;t<2.;t+=2.){ if(v==3) break; float zz=t*r.z*.42; float rr=sqrt(1.-.42*.42); float w=v==2?mix(.62,1.12,smoothstep(1.,-.6,t*.42)):1.; float b=max(abs(ell(q,vec3(0),vec3(r.xy*w,r.z))-.02)-.02,abs(q.z-zz)-.05); add(b*.8,v==0?H(0xe2503f):v==1?H(0xffcf3f):H(0xffb03a),.4,25.); }
  if(v==3){ float b=max(abs(ell(q,vec3(0),r)-.06)-.03,abs(q.y+.16)-.06); if(q.z<.62) add(b*.7,H(0x7a3fc0),.5,25.); }
  // stalk, leaves and tail fins
  vec3 tl=v==3?vec3(0,r.y-.02,0):vec3(0,.05,-r.z+.04); vec3 td=v==3?vec3(.12,.32,-.08):vec3(0,.1,-.26); add(tap(q,tl,tl+td,v==3?.15:.12,.08),H(0x5b8a2e),.3,26.);
  vec3 fc=v==0?H(0xe2503f):v==1?H(0xffcf3f):v==2?H(0x58a83e):H(0x7a3fc0);
  if(v!=3){ for(int i=0;i<4;i++){ float a2=float(i)*PI/2.+PI/4.; vec3 w=q-vec3(0,0,-r.z*.8); w.xy=R(a2)*w.xy; add(max(box(w-vec3(0,r.y*.72,-.1),vec3(.035,.24,.24),.03),-(w.z*.9+w.y-.95)),fc,.4,27.); } }
  else { for(int i=0;i<3;i++){ vec3 w=q-tl-vec3(0,.05,0); w.xz=R(float(i)*2.1+.6)*w.xz; w.yz=R(-1.25)*w.yz; add(leaf(w,.55,.2,.03),H(0x5fae3a),.3,28.); }
    for(float s=-1.;s<2.;s+=2.){ vec3 w=q-vec3(s*1.05,-.12,-.1); w.yz=R(PI*.5)*w.yz; add(cyl(w,.16,.17,.05),H(0x7a4a2a),.5,29.); vec3 z2=polar(w+vec3(0,.2,0),3.,.4); add(box(z2-vec3(0,0,.17),vec3(.05,.02,.17),.02),H(0xffd98a),.4,30.+s); } }
  if(v==2){ for(int i=0;i<5;i++){ vec3 w=q-vec3(0,0,-r.z+.12); float a2=float(i)*1.2566; w.xy=R(a2)*w.xy; add(tap(w,vec3(0,.1,-.02),vec3(0,.5,.32),.12,.02),H(0x58a83e),.4,28.); } }
  if(v==1){ add(leaf((q-vec3(0,.1,-r.z-.15))*mat3(1,0,0,0,1,0,0,0,1),.45,.16,.03),H(0x5fae3a),.3,28.); }
}
