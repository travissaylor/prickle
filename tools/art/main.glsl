float map(vec3 p){ D=1e5; C=vec3(1,0,1); G=0.; E=0.; ID=0.; model(p); return D; }
float mapd(vec3 p){ return map(p); }
void main(){
  vec2 uv=(gl_FragCoord.xy+uOff-.5*uRes)/uRes.y*uSpan;
  float cp=cos(uPitch),sp=sin(uPitch);
  vec3 f=vec3(0,-sp,-cp),r=vec3(1,0,0),u=vec3(0,cp,-sp);
  vec3 L=normalize(r*-.42+u*.8+f*-.62), L2=normalize(r*.8+u*.1+f*-.35);
  vec3 ro=r*uv.x+u*uv.y+vec3(0,uCy,0)-f*8., rd=f;
  ro.xz=R(-uYaw)*ro.xz; rd.xz=R(-uYaw)*rd.xz; L.xz=R(-uYaw)*L.xz; L2.xz=R(-uYaw)*L2.xz; vec3 V=-rd;
  float t=2.; bool hit=false;
  for(int i=0;i<220;i++){ float d=map(ro+rd*t); if(d<.0012){hit=true;break;} t+=d*.75; if(t>14.)break; }
  if(!hit){ o0=vec4(0); o1=vec4(0,0,20,0); return; }
  vec3 p=ro+rd*t; map(p); vec3 c=C; float g=G,e=E,id=ID;
  vec2 h=vec2(.0025,-.0025);
  vec3 n=normalize(h.xyy*mapd(p+h.xyy)+h.yyx*mapd(p+h.yyx)+h.yxy*mapd(p+h.yxy)+h.xxx*mapd(p+h.xxx));
  float sh=1.,st=.05; for(int i=0;i<40;i++){ float d=mapd(p+n*.02+L*st); sh=min(sh,7.*d/st); st+=clamp(d*.8,.02,.2); if(sh<.01||st>3.5)break; } sh=clamp(sh,0.,1.); sh=sh*sh*(3.-2.*sh);
  float ao=0.,w=1.; for(int i=1;i<6;i++){ float q=.055*float(i); ao+=(q-mapd(p+n*q))*w; w*=.78; } ao=clamp(1.-2.1*ao,0.,1.);
  float nl=dot(n,L), wrap=clamp((nl+.35)/1.35,0.,1.); float key=smoothstep(.0,.75,wrap)*mix(.32,1.,sh);
  float sky=.5+.5*n.y, back=clamp(dot(n,L2),0.,1.);
  vec3 lit=vec3(1.28,1.16,.98)*key*1.02+vec3(.42,.52,.74)*sky*.52*ao+vec3(.62,.44,.32)*(1.-sky)*.34*ao+vec3(.5,.55,.8)*back*.18*ao;
  // Shadows lean to a richer version of the colour instead of grey.
  vec3 rich=c*c*1.25/(max(max(c.r,c.g),c.b)+.12);
  vec3 col=mix(rich,c,clamp(key*.8+.3*ao,0.,1.))*lit;
  vec3 hv=normalize(L+V); float sp1=pow(max(dot(n,hv),0.),mix(10.,130.,g));
  float fr=pow(1.-max(dot(n,V),0.),3.);
  vec3 rf=reflect(-V,n); float win=smoothstep(.55,.75,dot(rf,normalize(L+vec3(0,.3,0))));
  col+=vec3(1.,.97,.9)*(sp1*mix(.06,.75,g)*mix(.4,1.,sh)+win*g*g*.16);
  col+=fr*mix(.10,.42,g)*vec3(.75,.88,1.)*ao*(.35+.65*sky);
  col=mix(col,c*1.25,e);
  col=col/(1.+max(col-.82,0.)*.75);
  col=mix(col*12.92,1.055*pow(max(col,0.),vec3(1./2.4))-.055,step(.0031308,col));
  vec3 vn=n; vn.xz=R(uYaw)*vn.xz;
  o0=vec4(clamp(col,0.,1.),1); o1=vec4(vn.x,dot(vn,u),t,id);
}
