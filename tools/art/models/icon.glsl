float heart(vec3 p){ p.x=sqrt(p.x*p.x+.012); p.y-=.05; float d=length(vec3(p.x-.34,p.y-.27,p.z*1.7))-.46; vec3 a=vec3(.42,.12,0),b=vec3(0,-.72,0); d=smin(d,(length(p*vec3(1,1,1.35)-mix(a,b,clamp(dot(p-a,b-a)/dot(b-a,b-a),0.,1.)))-mix(.4,.06,clamp(dot(p-a,b-a)/dot(b-a,b-a),0.,1.))),.12); return d*.75; }
float star5(vec2 p,float r){ float a=atan(p.x,p.y); float s=2.*PI/5.; a=mod(a+s*.5,s)-s*.5; float l=length(p); vec2 q=l*vec2(sin(abs(a)),cos(a)); vec2 A=vec2(0,r),B=.48*r*vec2(sin(s*.5),cos(s*.5)); vec2 e=B-A; return ((q.x-A.x)*e.y-(q.y-A.y)*e.x)/length(e)*-1.; }
void model(vec3 p){
  int v=int(uVar+.5);
  if(v==0){ vec3 q=p; q.xy=R(-.5)*q.xy; float y=clamp((q.y+.9)/1.8,0.,1.); float w=.62*sin(PI*pow(y,.8)); float d=ell(q,vec3(0,-.12,0),vec3(.56,.76,.34)); d=smin(d,tap(q,vec3(0,.2,0),vec3(0,.92,0),.4,.05),.2); add(d*.85,step(.5,fract(atan(q.x,q.z+.3)*2.4+.25))>.5?H(0x4a3440):H(0xfff3da),.6,1.); }
  if(v==1) add(heart(p),H(0xff3f5a),.95,1.);
  if(v>=2&&v<=4){ vec3 c=v==2?H(0xd98a4e):v==3?H(0xdfe8f2):H(0xffc93c); for(float s=-1.;s<2.;s+=2.){ vec3 q=p-vec3(s*.27,-.5,-.1); q.xy=R(s*.35)*q.xy; add(max(box(q,vec3(.2,.5,.05),.03),-(q.y+.42-abs(q.x)*.7)),v==2?H(0x3f9b5a):v==3?H(0x2f7fd6):H(0xe2403a),.3,2.); } vec3 q=p-vec3(0,.14,0); q.yz=R(PI*.5)*q.yz; float a=atan(q.x,q.z); add(cyl(q,.12,.68+.035*cos(a*12.),.06),c,.85,1.); add(tor(q-vec3(0,.1,0),.5,.045),c*1.15,.85,1.5); add(max(star5(vec2(q.x,-q.z),.4),abs(q.y)-.18)*.8,c*1.3,.9,3.); }
  if(v==5){ add(max(star5(p.xy,.98),abs(p.z)-.22)*.7-.05,H(0xffc93c),.85,1.); }
  if(v==6){ add(box(p-vec3(0,-.25,0),vec3(.6,.5,.26),.12),H(0xffc23c),.8,1.); vec3 q=p-vec3(0,.3,0); add(max(length(vec2(length(q.xy)-.36,q.z))-.11,-q.y-.1),H(0xc9d3de),.9,2.); add(sph(p,vec3(0,-.2,.24),.13),H(0x5a3626),.2,3.); add(box(p-vec3(0,-.38,.26),vec3(.05,.16,.05),.02),H(0x5a3626),.2,3.); }
}
