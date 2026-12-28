#version 300 es
// Second pass: ink lines around the shape and between its parts.
precision highp float; uniform sampler2D t0,t1; uniform vec2 uRes; uniform float uInk,uInner; uniform vec3 uInkCol; out vec4 o;
void main(){
  ivec2 q=ivec2(gl_FragCoord.xy); vec4 c=texelFetch(t0,q,0), g=texelFetch(t1,q,0);
  float r=uInk, best=1e9; vec3 near=vec3(0); int n=int(ceil(r)); ivec2 sz=ivec2(uRes)-1;
  if(c.a<.5){
    for(int y=-n;y<=n;y++)for(int x=-n;x<=n;x++){ float d=length(vec2(x,y)); if(d>r+.7||d>=best)continue; vec4 s=texelFetch(t0,clamp(q+ivec2(x,y),ivec2(0),sz),0); if(s.a>.5){best=d;near=s.rgb;} }
    if(best>1e8){o=vec4(0);return;}
    float a=clamp(r+.5-best,0.,1.); o=vec4(mix(uInkCol,near*.32,.35)*a,a); return;
  }
  float e=0.; float ri=uInner; int m=int(ceil(ri));
  for(int y=-m;y<=m;y++)for(int x=-m;x<=m;x++){ if(length(vec2(x,y))>ri+.2)continue; ivec2 k=clamp(q+ivec2(x,y),ivec2(0),sz); vec4 s=texelFetch(t1,k,0); if(texelFetch(t0,k,0).a<.5)continue; float dz=g.z-s.z; if(dz>.085||(abs(s.w-g.w)>.5&&dz>.004)) e=1.; }
  o=vec4(mix(c.rgb,mix(uInkCol,c.rgb*.3,.55),e*.88),1);
}
