#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes, uOff; uniform float uSpan, uYaw, uPitch, uCy, uA, uB, uAtk, uVar;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
const float PI = 3.14159265;
// Nearest surface so far: distance, colour, gloss, glow and a part id that drives the inner ink lines.
float D; vec3 C; float G, E, ID;
vec3 H(int h){ vec3 c = vec3(float((h>>16)&255), float((h>>8)&255), float(h&255))/255.; return c*c*(c*.305306011+.682171111)+c*.012522878; }
void add(float d, vec3 c, float g, float id){ if(d<D){ D=d; C=c; G=g; E=0.; ID=id; } }
void glow(float d, vec3 c, float e, float id){ if(d<D){ D=d; C=c; G=0.; E=e; ID=id; } }
// Smooth union that also mixes the colours.
void mold(float d, vec3 c, float g, float id, float k){ float h=clamp(.5+.5*(D-d)/k,0.,1.); float nd=mix(D,d,h)-k*h*(1.-h); C=mix(C,c,h); G=mix(G,g,h); E=mix(E,0.,h); if(h>.5) ID=id; D=nd; }
void carve(float d, float k){ float h=clamp(.5-.5*(D+d)/k,0.,1.); D=mix(D,-d,h)+k*h*(1.-h); }
mat2 R(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float sph(vec3 p,vec3 c,float r){ return length(p-c)-r; }
float ell(vec3 p,vec3 c,vec3 r){ p-=c; float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
// Tapered capsule, radius ra at a to rb at b.
float tap(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return (length(pa-ba*h)-mix(ra,rb,h))*.9; }
float tapH(vec3 p,vec3 a,vec3 b){ vec3 pa=p-a,ba=b-a; return clamp(dot(pa,ba)/dot(ba,ba),0.,1.); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p,float h,float r,float e){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e; return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
// Cone frustum around y: radius r1 at the bottom, r2 at the top.
float cone(vec3 p,float h,float r1,float r2,float e){ float q=length(p.xz); r1-=e; r2-=e; h-=e; vec2 k1=vec2(r2,h),k2=vec2(r2-r1,2.*h); vec2 ca=vec2(q-min(q,(p.y<0.)?r1:r2),abs(p.y)-h); vec2 qq=vec2(q,p.y); vec2 cb=qq-k1+k2*clamp(dot(k1-qq,k2)/dot(k2,k2),0.,1.); float s=(cb.x<0.&&ca.y<0.)?-1.:1.; return s*sqrt(min(dot(ca,ca),dot(cb,cb)))-e; }
float tor(vec3 p,float R0,float r){ return length(vec2(length(p.xz)-R0,p.y))-r; }
// Leaf: a flat pointed blade from the origin along +y, length l, half width w.
float leaf(vec3 p,float l,float w,float t){ p.z+= .35*p.y*p.y/l; float y=clamp(p.y/l,0.,1.); float ww=w*sin(PI*pow(y,.75))*(1.-.15*y)+.012; vec3 q=vec3(p.x,p.y-clamp(p.y,0.,l),p.z+abs(p.x)*.25); return (length(vec3(max(abs(q.x)-ww,0.),q.y,q.z))-t)*.7; }
vec3 polar(vec3 p,float n,float off){ float a=atan(p.x,p.z)+off, s=2.*PI/n; a=mod(a+s*.5,s)-s*.5; float r=length(p.xz); return vec3(sin(a)*r,p.y,cos(a)*r); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float hash3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.03)*.25+noise(p*4.1)*.125+noise(p*8.2)*.0625; }
vec3 fib(int i,float n){ float k=float(i)+.5; float ph=acos(1.-2.*k/n), th=PI*(1.+sqrt(5.))*k; return vec3(cos(th)*sin(ph),cos(ph),sin(th)*sin(ph)); }
// A pair of eyes looking along +z. c is the right eye centre, r its radius. mood tilts the lids.
void eyes(vec3 p,vec3 c,float r,float mood,vec3 lid){
  float sx=sign(p.x); vec3 q=vec3(abs(p.x),p.yz)-c; q.xz=R(-.28)*q.xz;
  float e=ell(q,vec3(0),vec3(r*.9,r*1.08,r*.6));
  if(e>.6){ if(e<D) add(e,vec3(.9),.5,30.); return; }
  vec3 w=H(0xfffaf0);
  vec2 pc=vec2(q.x+r*.14,q.y-.02*r); float pr=length(pc*vec2(1.1,.95));
  vec3 col=pr<r*.66?H(0x2a1a22):w; if(pr<r*.66&&pc.y<-.12*r) col=mix(col,H(0x6b4636),smoothstep(-.1*r,-.6*r,pc.y)*.8);
  add(e,col,.75,30.);
  vec2 hl=vec2(p.x-sx*c.x+r*.26,q.y-r*.34); if(D==e&&q.z>0.&&length(hl)<r*.25){ C=vec3(1); E=1.; }
  vec2 h2=vec2(p.x-sx*c.x-r*.24,q.y+r*.24); if(D==e&&q.z>0.&&length(h2)<r*.11){ C=vec3(1); E=.8; }
  if(mood>0.){ vec3 b=q-vec3(0,r*(1.28-.12*mood),r*.1); b.xy=R(.34*mood)*b.xy; b.y+=b.x*b.x*1.2; add(box(b,vec3(r*.8,r*.17,r*.4),r*.16),lid,.1,31.); }
}
float cheek(vec3 p,vec3 c,float r){ return smoothstep(r,r*.45,length(vec3(abs(p.x),p.yz)-c)); }
