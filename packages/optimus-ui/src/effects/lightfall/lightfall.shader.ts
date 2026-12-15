import { FxShader, fxUniforms } from '@openng/optimus-ui/effects/core';

const { names, wgsl: uniformFns } = fxUniforms({
    uColor: 'vec3f',
    uWispDensity: 'f32',
    uTilt: 'f32',
    uBeamXFrac: 'f32',
    uBeamYFrac: 'f32',
    uFlowSpeed: 'f32',
    uVLenFactor: 'f32',
    uHLenFactor: 'f32',
    uFogIntensity: 'f32',
    uFogScale: 'f32',
    uWSpeed: 'f32',
    uWIntensity: 'f32',
    uFlowStrength: 'f32',
    uDecay: 'f32',
    uFalloffStart: 'f32',
    uFogFallSpeed: 'f32',
    uFlip: 'f32'
});

/** Fallback source for WebGL2. Delete with `ShaderCanvas` once WebGPU is everywhere. */
const GLSL = `
uniform vec3 uColor;
uniform float uWispDensity;
uniform float uTilt;
uniform float uBeamXFrac;
uniform float uBeamYFrac;
uniform float uFlowSpeed;
uniform float uVLenFactor;
uniform float uHLenFactor;
uniform float uFogIntensity;
uniform float uFogScale;
uniform float uWSpeed;
uniform float uWIntensity;
uniform float uFlowStrength;
uniform float uDecay;
uniform float uFalloffStart;
uniform float uFogFallSpeed;

  // Core beam/flare shaping and dynamics
  #define PI 3.14159265359
  #define TWO_PI 6.28318530718
  #define EPS 1e-6
  #define EDGE_SOFT (DT_LOCAL*4.0)
  #define DT_LOCAL 0.0038
  #define TAP_RADIUS 6
  #define R_H 150.0
  #define R_V 150.0
  #define FLARE_HEIGHT 16.0
  #define FLARE_AMOUNT 8.0
  #define FLARE_EXP 2.0
  #define TOP_FADE_START 0.1
  #define TOP_FADE_EXP 1.0
  #define FLOW_PERIOD 0.5
  #define FLOW_SHARPNESS 1.5
  
  // Wisps (animated micro-streaks) that travel along the beam
  #define W_BASE_X 1.5
  #define W_LAYER_GAP 0.25
  #define W_LANES 10
  #define W_SIDE_DECAY 0.5
  #define W_HALF 0.01
  #define W_AA 0.15
  #define W_CELL 20.0
  #define W_SEG_MIN 0.01
  #define W_SEG_MAX 0.55
  #define W_CURVE_AMOUNT 15.0
  #define W_CURVE_RANGE (FLARE_HEIGHT - 3.0)
  #define W_BOTTOM_EXP 10.0
  
  // Volumetric fog controls
  #define FOG_ON 1
  #define FOG_CONTRAST 1.2
  #define FOG_SPEED_U 0.1
  #define FOG_SPEED_V -0.1
  #define FOG_OCTAVES 5
  #define FOG_BOTTOM_BIAS 0.8
  #define FOG_TILT_TO_MOUSE 0.05
  #define FOG_TILT_DEADZONE 0.01
  #define FOG_TILT_MAX_X 0.35
  #define FOG_TILT_SHAPE 1.5
  #define FOG_BEAM_MIN 0.0
  #define FOG_BEAM_MAX 0.75
  #define FOG_MASK_GAMMA 0.5
  #define FOG_EXPAND_SHAPE 12.2
  #define FOG_EDGE_MIX 0.5
  
  // Horizontal vignette for the fog volume
  #define HFOG_EDGE_START 0.20
  #define HFOG_EDGE_END 0.98
  #define HFOG_EDGE_GAMMA 1.4
  #define HFOG_Y_RADIUS 25.0
  #define HFOG_Y_SOFT 60.0
  
  // Beam extents and edge masking
  #define EDGE_X0 0.22
  #define EDGE_X1 0.995
  #define EDGE_X_GAMMA 1.25
  #define EDGE_LUMA_T0 0.0
  #define EDGE_LUMA_T1 2.0
  #define DITHER_STRENGTH 1.0

    float g(float x){return x<=0.00031308?12.92*x:1.055*pow(x,1.0/2.4)-0.055;}
    float bs(vec2 p,vec2 q,float powr){
        float d=distance(p,q),f=powr*uFalloffStart,r=(f*f)/(d*d+EPS);
        return powr*min(1.0,r);
    }
    float bsa(vec2 p,vec2 q,float powr,vec2 s){
        vec2 d=p-q; float dd=(d.x*d.x)/(s.x*s.x)+(d.y*d.y)/(s.y*s.y),f=powr*uFalloffStart,r=(f*f)/(dd+EPS);
        return powr*min(1.0,r);
    }
    float tri01(float x){float f=fract(x);return 1.0-abs(f*2.0-1.0);}
    float tauWf(float t,float tmin,float tmax){float a=smoothstep(tmin,tmin+EDGE_SOFT,t),b=1.0-smoothstep(tmax-EDGE_SOFT,tmax,t);return max(0.0,a*b);} 
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+34.123);return fract(p.x*p.y);}
    float vnoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),d=h21(i+vec2(1,1));
        vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
    }
    float fbm2(vec2 p){
        float v=0.0,amp=0.6; mat2 m=mat2(0.86,0.5,-0.5,0.86);
        for(int i=0;i<FOG_OCTAVES;++i){v+=amp*vnoise(p); p=m*p*2.03+17.1; amp*=0.52;}
        return v;
    }
    float rGate(float x,float l){float a=smoothstep(0.0,W_AA,x),b=1.0-smoothstep(l,l+W_AA,x);return max(0.0,a*b);}
    float flareY(float y){float t=clamp(1.0-(clamp(y,0.0,FLARE_HEIGHT)/max(FLARE_HEIGHT,EPS)),0.0,1.0);return pow(t,FLARE_EXP);}

    float vWisps(vec2 q,float topF){
    float y=q.y,yf=(y+uTime*uWSpeed)/W_CELL;
    float dRaw=clamp(uWispDensity,0.0,2.0),d=dRaw<=0.0?1.0:dRaw;
    float lanesF=floor(float(W_LANES)*min(d,1.0)+0.5); // WebGL1-safe
    int lanes=int(max(1.0,lanesF));
    float sp=min(d,1.0),ep=max(d-1.0,0.0);
    float fm=flareY(max(y,0.0)),rm=clamp(1.0-(y/max(W_CURVE_RANGE,EPS)),0.0,1.0),cm=fm*rm;
    const float G=0.05; float xS=1.0+(FLARE_AMOUNT*W_CURVE_AMOUNT*G)*cm;
    float sPix=clamp(y/R_V,0.0,1.0),bGain=pow(1.0-sPix,W_BOTTOM_EXP),sum=0.0;
    for(int s=0;s<2;++s){
        float sgn=s==0?-1.0:1.0;
        for(int i=0;i<W_LANES;++i){
            if(i>=lanes) break;
            float off=W_BASE_X+float(i)*W_LAYER_GAP,xc=sgn*(off*xS);
            float dx=abs(q.x-xc),lat=1.0-smoothstep(W_HALF,W_HALF+W_AA,dx),amp=exp(-off*W_SIDE_DECAY);
            float seed=h21(vec2(off,sgn*17.0)),yf2=yf+seed*7.0,ci=floor(yf2),fy=fract(yf2);
            float seg=mix(W_SEG_MIN,W_SEG_MAX,h21(vec2(ci,off*2.3)));
            float spR=h21(vec2(ci,off+sgn*31.0)),seg1=rGate(fy,seg)*step(spR,sp);
            if(ep>0.0){float spR2=h21(vec2(ci*3.1+7.0,off*5.3+sgn*13.0)); float f2=fract(fy+0.5); seg1+=rGate(f2,seg*0.9)*step(spR2,ep);}
            sum+=amp*lat*seg1;
        }
    }
    float span=smoothstep(-3.0,0.0,y)*(1.0-smoothstep(R_V-6.0,R_V,y));
    return uWIntensity*sum*topF*bGain*span;
}

void mainImage(out vec4 fc,in vec2 frag){
    vec2 C = vec2(uResolution.x * 0.5, 0.0); float invW=1.0/max(C.x,1.0);
    float sc=512.0/uResolution.x*.4;
    vec2 uw=(frag-C)*sc,off=vec2(uBeamXFrac*uResolution.x*sc,uBeamYFrac*uResolution.y*sc);
    vec2 uvc = uw - off;
    float a=0.0,b=0.0;
    float basePhase=1.5*PI+uDecay*.5; float tauMin=basePhase-uDecay; float tauMax=basePhase;
    float cx=clamp(uvc.x/(R_H*uHLenFactor),-1.0,1.0),tH=clamp(TWO_PI-acos(cx),tauMin,tauMax);
    for(int k=-TAP_RADIUS;k<=TAP_RADIUS;++k){
        float tu=tH+float(k)*DT_LOCAL,wt=tauWf(tu,tauMin,tauMax); if(wt<=0.0) continue;
        float spd=max(abs(sin(tu)),0.02),u=clamp((basePhase-tu)/max(uDecay,EPS),0.0,1.0),env=pow(1.0-abs(u*2.0-1.0),0.8);
        vec2 p=vec2((R_H*uHLenFactor)*cos(tu),0.0);
        a+=wt*bs(uvc,p,env*spd);
    }
    float yPix=uvc.y,cy=clamp(-yPix/(R_V*uVLenFactor),-1.0,1.0),tV=clamp(TWO_PI-acos(cy),tauMin,tauMax);
    for(int k=-TAP_RADIUS;k<=TAP_RADIUS;++k){
        float tu=tV+float(k)*DT_LOCAL,wt=tauWf(tu,tauMin,tauMax); if(wt<=0.0) continue;
        float yb=(-R_V)*cos(tu),s=clamp(yb/R_V,0.0,1.0),spd=max(abs(sin(tu)),0.02);
        float env=pow(1.0-s,0.6)*spd;
        float cap=1.0-smoothstep(TOP_FADE_START,1.0,s); cap=pow(cap,TOP_FADE_EXP); env*=cap;
        float ph=s/max(FLOW_PERIOD,EPS)+uTime*uFlowSpeed;
        float fl=pow(tri01(ph),FLOW_SHARPNESS);
        env*=mix(1.0-uFlowStrength,1.0,fl);
        float yp=(-R_V*uVLenFactor)*cos(tu),m=pow(smoothstep(FLARE_HEIGHT,0.0,yp),FLARE_EXP),wx=1.0+FLARE_AMOUNT*m;
        vec2 sig=vec2(wx,1.0),p=vec2(0.0,yp);
        float mask=step(0.0,yp);
        b+=wt*bsa(uvc,p,mask*env,sig);
    }
    float sPix=clamp(yPix/R_V,0.0,1.0),topA=pow(1.0-smoothstep(TOP_FADE_START,1.0,sPix),TOP_FADE_EXP);
    float L=a+b*topA;
    float w=vWisps(vec2(uvc.x,yPix),topA);
    float fog=0.0;

    #if FOG_ON
        vec2 fuv=uvc*uFogScale;
        float nx=(uPointer.x-0.5)*2.0;
        float ax = abs(nx);
        float stMag = mix(ax, pow(ax, FOG_TILT_SHAPE), 0.35);
        float st = sign(nx) * stMag * uTilt;
        st = clamp(st, -FOG_TILT_MAX_X, FOG_TILT_MAX_X);
        vec2 dir=normalize(vec2(st,1.0));
        fuv+=uTime*uFogFallSpeed*dir;
        vec2 prp=vec2(-dir.y,dir.x);
        fuv+=prp*(0.08*sin(dot(uvc,prp)*0.08+uTime*0.9));
        float n=fbm2(fuv+vec2(fbm2(fuv+vec2(7.3,2.1)),fbm2(fuv+vec2(-3.7,5.9)))*0.6);
        n=pow(clamp(n,0.0,1.0),FOG_CONTRAST);
        float pixW = 1.0 / max(uResolution.y, 1.0);
        
        float wL = max(fwidth(L), pixW);
        
        float m0=pow(smoothstep(FOG_BEAM_MIN - wL, FOG_BEAM_MAX + wL, L),FOG_MASK_GAMMA);
        float bm=1.0-pow(1.0-m0,FOG_EXPAND_SHAPE); bm=mix(bm*m0,bm,FOG_EDGE_MIX);
        float yP=1.0-smoothstep(HFOG_Y_RADIUS,HFOG_Y_RADIUS+HFOG_Y_SOFT,abs(yPix));
        float nxF=abs((frag.x-C.x)*invW),hE=1.0-smoothstep(HFOG_EDGE_START,HFOG_EDGE_END,nxF); hE=pow(clamp(hE,0.0,1.0),HFOG_EDGE_GAMMA);
        float hW=mix(1.0,hE,clamp(yP,0.0,1.0));
        float bBias=mix(1.0,1.0-sPix,FOG_BOTTOM_BIAS);
        float browserFogIntensity = uFogIntensity;
        browserFogIntensity *= 1.8;
        float radialFade = 1.0 - smoothstep(0.0, 0.7, length(uvc) / 120.0);
        float safariFog = n * browserFogIntensity * bBias * bm * hW * radialFade;
        fog = safariFog;
    #endif

    float LF=L+fog;
    float dith=(h21(frag)-0.5)*(DITHER_STRENGTH/255.0);
    float tone=g(LF+w);
    vec3 col=tone*uColor+dith;
    float alpha=clamp(g(L+w*0.6)+dith*0.6,0.0,1.0);
    float nxE=abs((frag.x-C.x)*invW),xF=pow(clamp(1.0-smoothstep(EDGE_X0,EDGE_X1,nxE),0.0,1.0),EDGE_X_GAMMA);
    float scene=LF+max(0.0,w)*0.5,hi=smoothstep(EDGE_LUMA_T0,EDGE_LUMA_T1,scene);
    float eM=mix(xF,1.0,hi);
    col*=eM; alpha*=eM;
    float fade=clamp(uTime,0.0,1.0); col*=fade; alpha*=fade;
    
    fc=vec4(col*alpha,alpha);
}

uniform float uFlip;
void main(){
  vec4 fc;
  vec2 frag = uv * uResolution;
  if (uFlip > 0.5) frag.y = uResolution.y - frag.y;
  mainImage(fc, frag);
  outColor = fc;
}`;

const WGSL = `${uniformFns}
const PI = 3.14159265359;
const TWO_PI = 6.28318530718;
const EPS = 1e-6;
const DT_LOCAL = 0.0038;
const EDGE_SOFT = DT_LOCAL * 4.0;
const TAP_RADIUS = 6;
const R_H = 150.0;
const R_V = 150.0;
const FLARE_HEIGHT = 16.0;
const FLARE_AMOUNT = 8.0;
const FLARE_EXP = 2.0;
const TOP_FADE_START = 0.1;
const TOP_FADE_EXP = 1.0;
const FLOW_PERIOD = 0.5;
const FLOW_SHARPNESS = 1.5;
const W_BASE_X = 1.5;
const W_LAYER_GAP = 0.25;
const W_LANES = 10;
const W_SIDE_DECAY = 0.5;
const W_HALF = 0.01;
const W_AA = 0.15;
const W_CELL = 20.0;
const W_SEG_MIN = 0.01;
const W_SEG_MAX = 0.55;
const W_CURVE_AMOUNT = 15.0;
const W_CURVE_RANGE = FLARE_HEIGHT - 3.0;
const W_BOTTOM_EXP = 10.0;
const FOG_CONTRAST = 1.2;
const FOG_BOTTOM_BIAS = 0.8;
const FOG_TILT_SHAPE = 1.5;
const FOG_TILT_MAX_X = 0.35;
const FOG_BEAM_MIN = 0.0;
const FOG_BEAM_MAX = 0.75;
const FOG_MASK_GAMMA = 0.5;
const FOG_EXPAND_SHAPE = 12.2;
const FOG_EDGE_MIX = 0.5;
const HFOG_EDGE_START = 0.20;
const HFOG_EDGE_END = 0.98;
const HFOG_EDGE_GAMMA = 1.4;
const HFOG_Y_RADIUS = 25.0;
const HFOG_Y_SOFT = 60.0;
const EDGE_X0 = 0.22;
const EDGE_X1 = 0.995;
const EDGE_X_GAMMA = 1.25;
const EDGE_LUMA_T0 = 0.0;
const EDGE_LUMA_T1 = 2.0;
const DITHER_STRENGTH = 1.0;

fn gam(x: f32) -> f32 { return select(1.055 * pow(max(x, 0.0), 1.0 / 2.4) - 0.055, 12.92 * x, x <= 0.00031308); }
fn bs(p: vec2f, q: vec2f, powr: f32) -> f32 {
    let d = distance(p, q);
    let f = powr * uFalloffStart();
    let r = (f * f) / (d * d + EPS);
    return powr * min(1.0, r);
}
fn bsa(p: vec2f, q: vec2f, powr: f32, s: vec2f) -> f32 {
    let d = p - q;
    let dd = (d.x * d.x) / (s.x * s.x) + (d.y * d.y) / (s.y * s.y);
    let f = powr * uFalloffStart();
    let r = (f * f) / (dd + EPS);
    return powr * min(1.0, r);
}
fn tri01(x: f32) -> f32 { let f = fract(x); return 1.0 - abs(f * 2.0 - 1.0); }
fn tauWf(t: f32, tmin: f32, tmax: f32) -> f32 {
    let a = smoothstep(tmin, tmin + EDGE_SOFT, t);
    let b = 1.0 - smoothstep(tmax - EDGE_SOFT, tmax, t);
    return max(0.0, a * b);
}
fn h21(p0: vec2f) -> f32 { var p = fract(p0 * vec2f(123.34, 456.21)); p += dot(p, p + 34.123); return fract(p.x * p.y); }
fn vnoise(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let a = h21(i);
    let b = h21(i + vec2f(1.0, 0.0));
    let c = h21(i + vec2f(0.0, 1.0));
    let d = h21(i + vec2f(1.0, 1.0));
    let u = f * f * (3.0 - 2.0 * f);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
fn fbm2(p0: vec2f) -> f32 {
    var p = p0;
    var v = 0.0;
    var amp = 0.6;
    let m = mat2x2f(0.86, 0.5, -0.5, 0.86);
    for (var i = 0; i < 5; i++) {
        v += amp * vnoise(p);
        p = m * p * 2.03 + vec2f(17.1);
        amp *= 0.52;
    }
    return v;
}
fn rGate(x: f32, l: f32) -> f32 {
    let a = smoothstep(0.0, W_AA, x);
    let b = 1.0 - smoothstep(l, l + W_AA, x);
    return max(0.0, a * b);
}
fn flareY(y: f32) -> f32 {
    let t = clamp(1.0 - (clamp(y, 0.0, FLARE_HEIGHT) / max(FLARE_HEIGHT, EPS)), 0.0, 1.0);
    return pow(t, FLARE_EXP);
}
fn vWisps(q: vec2f, topF: f32) -> f32 {
    let y = q.y;
    let yf = (y + uTime() * uWSpeed()) / W_CELL;
    let dRaw = clamp(uWispDensity(), 0.0, 2.0);
    let d = select(dRaw, 1.0, dRaw <= 0.0);
    let lanesF = floor(f32(W_LANES) * min(d, 1.0) + 0.5);
    let lanes = i32(max(1.0, lanesF));
    let sp = min(d, 1.0);
    let ep = max(d - 1.0, 0.0);
    let fm = flareY(max(y, 0.0));
    let rm = clamp(1.0 - (y / max(W_CURVE_RANGE, EPS)), 0.0, 1.0);
    let cm = fm * rm;
    let xS = 1.0 + (FLARE_AMOUNT * W_CURVE_AMOUNT * 0.05) * cm;
    let sPix = clamp(y / R_V, 0.0, 1.0);
    let bGain = pow(1.0 - sPix, W_BOTTOM_EXP);
    var sum = 0.0;
    for (var s = 0; s < 2; s++) {
        let sgn = select(1.0, -1.0, s == 0);
        for (var i = 0; i < W_LANES; i++) {
            if (i >= lanes) { break; }
            let off = W_BASE_X + f32(i) * W_LAYER_GAP;
            let xc = sgn * (off * xS);
            let dx = abs(q.x - xc);
            let lat = 1.0 - smoothstep(W_HALF, W_HALF + W_AA, dx);
            let amp = exp(-off * W_SIDE_DECAY);
            let seed = h21(vec2f(off, sgn * 17.0));
            let yf2 = yf + seed * 7.0;
            let ci = floor(yf2);
            let fy = fract(yf2);
            let seg = mix(W_SEG_MIN, W_SEG_MAX, h21(vec2f(ci, off * 2.3)));
            let spR = h21(vec2f(ci, off + sgn * 31.0));
            var seg1 = rGate(fy, seg) * step(spR, sp);
            if (ep > 0.0) {
                let spR2 = h21(vec2f(ci * 3.1 + 7.0, off * 5.3 + sgn * 13.0));
                let f2 = fract(fy + 0.5);
                seg1 += rGate(f2, seg * 0.9) * step(spR2, ep);
            }
            sum += amp * lat * seg1;
        }
    }
    let span = smoothstep(-3.0, 0.0, y) * (1.0 - smoothstep(R_V - 6.0, R_V, y));
    return uWIntensity() * sum * topF * bGain * span;
}
fn effect(uv: vec2f) -> vec4f {
    let res = uResolution();
    var frag = uv * res;
    if (uFlip() > 0.5) { frag.y = res.y - frag.y; }
    let C = vec2f(res.x * 0.5, 0.0);
    let invW = 1.0 / max(C.x, 1.0);
    let sc = 512.0 / res.x * 0.4;
    let uw = (frag - C) * sc;
    let off = vec2f(uBeamXFrac() * res.x * sc, uBeamYFrac() * res.y * sc);
    let uvc = uw - off;
    var a = 0.0;
    var b = 0.0;
    let basePhase = 1.5 * PI + uDecay() * 0.5;
    let tauMin = basePhase - uDecay();
    let tauMax = basePhase;
    let cx = clamp(uvc.x / (R_H * uHLenFactor()), -1.0, 1.0);
    let tH = clamp(TWO_PI - acos(cx), tauMin, tauMax);
    for (var k = -TAP_RADIUS; k <= TAP_RADIUS; k++) {
        let tu = tH + f32(k) * DT_LOCAL;
        let wt = tauWf(tu, tauMin, tauMax);
        if (wt > 0.0) {
            let spd = max(abs(sin(tu)), 0.02);
            let u = clamp((basePhase - tu) / max(uDecay(), EPS), 0.0, 1.0);
            let env = pow(1.0 - abs(u * 2.0 - 1.0), 0.8);
            let p = vec2f((R_H * uHLenFactor()) * cos(tu), 0.0);
            a += wt * bs(uvc, p, env * spd);
        }
    }
    let yPix = uvc.y;
    let cy = clamp(-yPix / (R_V * uVLenFactor()), -1.0, 1.0);
    let tV = clamp(TWO_PI - acos(cy), tauMin, tauMax);
    for (var k = -TAP_RADIUS; k <= TAP_RADIUS; k++) {
        let tu = tV + f32(k) * DT_LOCAL;
        let wt = tauWf(tu, tauMin, tauMax);
        if (wt > 0.0) {
            let yb = (-R_V) * cos(tu);
            let s = clamp(yb / R_V, 0.0, 1.0);
            let spd = max(abs(sin(tu)), 0.02);
            var env = pow(1.0 - s, 0.6) * spd;
            var cap = 1.0 - smoothstep(TOP_FADE_START, 1.0, s);
            cap = pow(cap, TOP_FADE_EXP);
            env *= cap;
            let ph = s / max(FLOW_PERIOD, EPS) + uTime() * uFlowSpeed();
            let fl = pow(tri01(ph), FLOW_SHARPNESS);
            env *= mix(1.0 - uFlowStrength(), 1.0, fl);
            let yp = (-R_V * uVLenFactor()) * cos(tu);
            let m = pow(smoothstep(FLARE_HEIGHT, 0.0, yp), FLARE_EXP);
            let wx = 1.0 + FLARE_AMOUNT * m;
            let mask = step(0.0, yp);
            b += wt * bsa(uvc, vec2f(0.0, yp), mask * env, vec2f(wx, 1.0));
        }
    }
    let sPix = clamp(yPix / R_V, 0.0, 1.0);
    let topA = pow(1.0 - smoothstep(TOP_FADE_START, 1.0, sPix), TOP_FADE_EXP);
    let L = a + b * topA;
    let w = vWisps(vec2f(uvc.x, yPix), topA);

    var fuv = uvc * uFogScale();
    let nx = (uPointer().x - 0.5) * 2.0;
    let ax = abs(nx);
    let stMag = mix(ax, pow(ax, FOG_TILT_SHAPE), 0.35);
    var st = sign(nx) * stMag * uTilt();
    st = clamp(st, -FOG_TILT_MAX_X, FOG_TILT_MAX_X);
    let dir = normalize(vec2f(st, 1.0));
    fuv += uTime() * uFogFallSpeed() * dir;
    let prp = vec2f(-dir.y, dir.x);
    fuv += prp * (0.08 * sin(dot(uvc, prp) * 0.08 + uTime() * 0.9));
    var n = fbm2(fuv + vec2f(fbm2(fuv + vec2f(7.3, 2.1)), fbm2(fuv + vec2f(-3.7, 5.9))) * 0.6);
    n = pow(clamp(n, 0.0, 1.0), FOG_CONTRAST);
    let pixW = 1.0 / max(res.y, 1.0);
    let wL = max(fwidth(L), pixW);
    let m0 = pow(smoothstep(FOG_BEAM_MIN - wL, FOG_BEAM_MAX + wL, L), FOG_MASK_GAMMA);
    var bm = 1.0 - pow(1.0 - m0, FOG_EXPAND_SHAPE);
    bm = mix(bm * m0, bm, FOG_EDGE_MIX);
    let yP = 1.0 - smoothstep(HFOG_Y_RADIUS, HFOG_Y_RADIUS + HFOG_Y_SOFT, abs(yPix));
    let nxF = abs((frag.x - C.x) * invW);
    var hE = 1.0 - smoothstep(HFOG_EDGE_START, HFOG_EDGE_END, nxF);
    hE = pow(clamp(hE, 0.0, 1.0), HFOG_EDGE_GAMMA);
    let hW = mix(1.0, hE, clamp(yP, 0.0, 1.0));
    let bBias = mix(1.0, 1.0 - sPix, FOG_BOTTOM_BIAS);
    let fogI = uFogIntensity() * 1.8;
    let radialFade = 1.0 - smoothstep(0.0, 0.7, length(uvc) / 120.0);
    let fog = n * fogI * bBias * bm * hW * radialFade;

    let LF = L + fog;
    let dith = (h21(frag) - 0.5) * (DITHER_STRENGTH / 255.0);
    let tone = gam(LF + w);
    var col = tone * uColor() + vec3f(dith);
    var alpha = clamp(gam(L + w * 0.6) + dith * 0.6, 0.0, 1.0);
    let nxE = abs((frag.x - C.x) * invW);
    let xF = pow(clamp(1.0 - smoothstep(EDGE_X0, EDGE_X1, nxE), 0.0, 1.0), EDGE_X_GAMMA);
    let scene = LF + max(0.0, w) * 0.5;
    let hi = smoothstep(EDGE_LUMA_T0, EDGE_LUMA_T1, scene);
    let eM = mix(xF, 1.0, hi);
    col *= eM;
    alpha *= eM;
    let fade = clamp(uTime(), 0.0, 1.0);
    col *= fade;
    alpha *= fade;
    return vec4f(col * alpha, alpha);
}
`;

export const LIGHTFALL_SHADER: FxShader = { uniforms: names, wgsl: WGSL, glsl: GLSL };
