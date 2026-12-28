// Small flying things. Those that turn point along +x and are seen from above.
void burr(vec3 p,float r,vec3 a,vec3 b,int n){ add(length(p)-r,a,.3,1.); for(int i=0;i<26;i++){ if(i>=n) break; vec3 d=fib(i,float(n)); add(tap(p,d*r*.8,d*r*1.6,r*.26,r*.05),mix(a,b,smoothstep(r*.9,r*1.4,length(p))),.3,2.+mod(float(i),5.)); } }
void dart(vec3 p,float l,float w,vec3 a,vec3 b){ vec3 s=vec3(-l,0,0),e=vec3(l,0,0); float h=tapH(p,s,e); add(tap(p,s,e,w,.02),mix(a,b,smoothstep(.45,.6,h)),.5,1.); }
void model(vec3 p){
  int v=int(uVar+.5);
  if(v==0) dart(p,.95,.2,H(0x6b4030),H(0xfff0cf));
  if(v==1) dart(p,.95,.2,H(0xd8432f),H(0xffe98a));
  if(v==2){ dart(p,1.1,.17,H(0x4d8f3a),H(0xd9ecff)); for(float s=-1.;s<2.;s+=2.) add(tap(p,vec3(-1.,0,0),vec3(-1.25,0,s*.3),.12,.03),H(0xff6a5a),.4,2.); }
  if(v==3) dart(p,.8,.22,H(0xd8f0a0),H(0xffffff));
  if(v==4) dart(p,.85,.26,H(0xff4a1f),H(0xffe35c));
  if(v==5) burr(p,.5,H(0x9ccc45),H(0xe9f59a),22);
  if(v==6) burr(p,.55,H(0xffc93c),H(0xfff3b0),22);
  if(v==7){ add(length(p)-.6,H(0x3a3f4a),.85,1.); add(tap(p,vec3(-.1,.5,0),vec3(-.35,.9,0),.1,.07),H(0xd9b98a),.1,2.); glow(sph(p,vec3(-.38,.95,0),.17),H(0xffb52e),.9,3.); }
  if(v==8){ vec3 q=p; add(ell(q,vec3(0),vec3(.5,.36,.4)),step(.5,fract(q.x*2.4+.2))>.5?H(0xffcf2e):H(0x3a2620),.5,1.); vec3 e=vec3(q.x,q.y,abs(q.z)); add(ell(e,vec3(-.1,.32,.42),vec3(.24,.06,.34)),H(0xe6f7ff),.8,2.); add(ell(e,vec3(.42,.12,.16),vec3(.13,.13,.13)),H(0x20141c),.9,3.); add(tap(q,vec3(-.45,0,0),vec3(-.8,0,0),.1,.01),H(0x3a2620),.5,4.); }
  if(v==9){ add(length(p*vec3(.72,1,1))-.36,H(0x9fe0ff),.95,1.); dart(p,.8,.2,H(0xbfeaff),H(0xffffff)); }
  if(v==10){ for(int i=0;i<9;i++){ vec3 d=fib(i,9.); d.x=abs(d.x)*-1.; add(tap(p,vec3(0),vec3(-.25,0,0)+d*.62,.03,.02),H(0xf4f4ff),.1,2.); add(sph(p,vec3(-.25,0,0)+d*.62,.13),H(0xffffff),.1,2.); } add(tap(p,vec3(0,0,0),vec3(.75,0,0),.14,.05),H(0x8a5a2e),.4,1.); }
  if(v>=11&&v<=14){ vec3 q=p; float r=.78; vec3 bc=v==14?H(0xff7a2a):v==13?H(0x8f96a3):v==12?H(0x9c7a5a):H(0x8a5a36); float d=length(q)-r-(.09*noise(q*5.)+.04*noise(q*11.)); add(d*.8,mix(bc*.6,bc*1.3,noise(q*4.)),v==13?.35:.1,1.); if(v==14&&ID==1.&&noise(q*3.5)>.54){ C=H(0xffe25a); E=.85; } if(v==12) for(int i=0;i<16;i++){ vec3 f=fib(i,16.); add(tap(q,f*r*.9,f*1.12,.14,.03),H(0xe9cf9a),.2,2.); } }
  // caltrop piles: thorn, iron, ember, briar heap
  if(v>=15&&v<=18){ vec3 tc=v==16?H(0xaebccb):v==17?H(0xff6a2a):v==18?H(0x6fae3a):H(0xa8743f); int n=v==18?9:6; for(int j=0;j<9;j++){ if(j>=n) break; float a=float(j)*2.4,r=.2*sqrt(float(j))*1.35; vec3 o=vec3(sin(a)*r,.12+(v==18?.12:0.)*step(float(j),2.),cos(a)*r); for(int i=0;i<8;i++){ vec3 d=fib(i,8.); add(tap(p,o,o+d*(v==18?.42:.36),.1,.015),mix(tc,vec3(1),smoothstep(.15,.4,length(p-o))*.6),v==16?.9:.25,1.+float(j)); } if(v==17){ glow(sph(p,o,.11),H(0xffe25a),.8,20.); } } }
  if(v==19){ add(length(p)-.62,H(0x9fe0ff),1.,1.); if(ID==1.) C=mix(H(0xe8fbff),H(0x57b8f5),smoothstep(.1,.9,dot(normalize(p),vec3(0,.8,.6))*.5+.5)); }
  if(v==20){ add(length(p)-.55,H(0x3d4a8f),.8,1.); burr(p,.5,H(0x55608f),H(0xffc93c),14); }
  if(v==21) dart(p,.95,.24,H(0xffb733),H(0xfffaf0));
  if(v==22) dart(p,1.0,.27,H(0x9a3fd6),H(0xffe35c));
}
