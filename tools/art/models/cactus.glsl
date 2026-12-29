void ribbed(vec3 p,vec3 c,vec3 r,float n,vec3 col,vec3 deep,float id,float k){ vec3 q=p-c; float a=atan(q.x,q.z); float rib=cos(a*n); float d=ell(p,c,r)-.035*rib; mold(d*.9,mix(deep,col,smoothstep(-.9,.5,rib)),.3,id,k); }
void model(vec3 p){
  float a=uA,b=uB,k=uAtk; float puff=1.+.09*k;
  vec3 g1=H(0x63c24a),g2=H(0x2f8c3f),spine=H(0xfff1cc),pot=H(0xd9703c),band=H(0xf08e52);
  if(a>1.5){ pot=H(0x3e8fd0); band=H(0x6db9ee); } if(a>3.5){ pot=H(0x8a4fd0); band=H(0xffcb3d); g1=H(0x4fcf7a); g2=H(0x1f8c62); }
  if(b>2.5){ g1=H(0xff8a3c); g2=H(0xc93a2a); spine=H(0xffe35c); pot=H(0x5c3a34); band=H(0x8a5346); } if(b>3.5){ g1=H(0xffb52e); g2=H(0xe0402a); band=H(0xffcb3d); }
  float hgt=a>2.5?.86:.66, cy=.42+hgt*.86;
  vec3 c=vec3(0,cy,0), r=vec3(.62,hgt,.6)*puff;
  // pot
  add(cone(p-vec3(0,.24,0),.24,.42,.54,.05),pot,.35,2.); add(cone(p-vec3(0,.48,0),.09,.62,.64,.05),band,.35,3.);
  add(cyl(p-vec3(0,.56,0),.03,.54,.02),H(0x5a3a28),0.,4.);
  if(a>1.5||b>1.5){ vec3 z=polar(p-vec3(0,.24,0),8.,0.); add(sph(z,vec3(0,0,.49),.07),band,.4,3.); }
  float D0=D; vec3 C0=C; float G0=G,I0=ID; D=1e5;
  ribbed(p,c,r,9.,g1,g2,1.,.01);
  if(a>2.5){ for(float s=-1.;s<2.;s+=2.){ vec3 e=vec3(s*.86,cy-.02-s*.1,0); mold(cap(p,vec3(s*.4,e.y,0),e,.17),g1,.3,1.,.08); mold(cap(p,e,e+vec3(s*.03,.42+.12*k,0),.185),g1,.3,1.,.08); } }
  if(D0<D){D=D0;C=C0;G=G0;ID=I0;}
  // spines, in rings around the body
  float n=a>.5?12.:9.; float L0=.2+.07*step(1.5,b)+.1*k+(b>3.5?.08:0.);
  for(int i=0;i<4;i++){ float y=-.5+.36*float(i); float s=sqrt(max(1.-y*y,0.)); vec3 z=polar(p-c,n,mod(float(i),2.)*PI/n); if(p.z>.2&&abs(p.x)<.42&&abs(p.y-cy-.02)<.32) continue; vec3 o=vec3(0,y*r.y,s*r.x*.95),d=normalize(vec3(0,y*.8,s)); float h=tapH(z,o,o+d*L0); add(tap(z,o,o+d*L0,.05,.012),mix(spine,H(b>2.5?0xff5a2a:0xffffff),h),.3,5.+float(i)); }
  // face
  C=mix(C,H(b>2.5?0xffe08a:0xff9d86),.7*cheek(p,vec3(.36,cy-.14,.5),.13)*step(ID,1.5));
  eyes(p,vec3(.215,cy+.08,.52*puff),.185,.3+.6*k,g2);
  add(ell(p,vec3(0,cy-.17,.6*puff),vec3(.09+.03*k,.03+.09*k,.06)),H(0x5b1f2b),.3,13.);
  // flower on top
  float ty=cy+hgt*.95; vec3 f=p-vec3(0,ty,0); vec3 pc=b>2.5?H(0xffe14a):a>3.5?H(0xffd23f):H(0xff6fa8);
  float sz=a>3.5?1.7:a>.5||b>.5?1.25:1.; vec3 z=polar(f,6.,0.); add(ell(z,vec3(0,.05,.15)*sz,vec3(.09,.05,.15)*sz),pc,.35,14.); add(sph(f,vec3(0,.08,0)*sz,.085*sz),H(0xfff0a0),.3,15.);
  if(a>3.5) for(float s=-1.;s<2.;s+=2.){ vec3 q=polar(p-vec3(s*.89,cy+.6-s*.1+.12*k,0),6.,0.); add(ell(q,vec3(0,.02,.13),vec3(.08,.04,.13)),H(0xff6fa8),.35,16.); add(sph(q,vec3(0,.05,0),.07),H(0xfff0a0),.3,17.); }
  if(b>.5){ vec3 q=p-vec3(0,cy+hgt*.55,0); add(max(abs(length(q.xz)-.44*puff)-.05,abs(q.y)-.06)*.8,H(0x2f7fd6),.3,18.); }
  if(b>2.5){ for(int i=0;i<5;i++){ float an=float(i)*1.256+.6; vec3 o=vec3(sin(an)*.5,cy+hgt*.55,cos(an)*.4-.15); add(tap(p,o,o+vec3(sin(an)*.18,.42+.2*(b-3.),cos(an)*.1),.15,.02),mix(H(0xff5a1f),H(0xffe14a),smoothstep(o.y+.4,o.y,p.y)),0.,19.); if(D<.01&&ID==19.) E=.75; } }
}
