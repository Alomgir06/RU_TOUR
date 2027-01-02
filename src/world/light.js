// Shared "campus light" shader patch. The sun reaches the ground through a baked
// top-down canopy map (R = crown density, G = lamp light), so every surface gets the
// same moving dapples from the real tree positions, at the cost of 3 texture reads.
import * as THREE from 'three';
export const CANOPY_Y = 21;
// Colour grade after the film curve: open up the shade, warm the lights, cool the darks, richer greens. One place, so every material and the sky agree.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/(vec3 ACESFilmicToneMapping[\s\S]*?)return saturate\( color \);/, `$1color=clamp(color,0.,1.);
	color=pow(color,vec3(.86)); color=mix(color,color*color*(3.-2.*color),.22);
	float gl=dot(color,vec3(.2126,.7152,.0722)); color=mix(vec3(gl),color,1.0);
	color*=mix(vec3(.93,1.,1.07),vec3(1.045,1.005,.94),smoothstep(.04,.6,gl));
	return clamp( color, 0., 1. );`);
export const U = {
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSite: { value: null }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  uDapple: { value: null }, uTime: { value: 0 }, uLamp: { value: 0 }, uLampCol: { value: new THREE.Color(1.25, 1.2, 1.1) }, uDappleAmt: { value: 1 }, uTint: { value: null }, uGrain: { value: null }, uBeam: { value: new THREE.Vector4(0, 0, 1, 0) }, uBeamI: { value: 0 }, uSee: { value: new THREE.Vector4(0, 0, 0, 0) },
};
const COMMON = /* glsl */`
varying vec3 vWP;
uniform vec3 uSun, uSunCol, uLampCol; uniform sampler2D uSite, uDapple; uniform vec4 uRect; uniform float uTime, uLamp, uDappleAmt, uBeamI; uniform vec4 uBeam;
float hash21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y); }
vec3 siteAt(vec2 q){ vec2 t=(q-uRect.xy)*uRect.zw; if(t.x<0.||t.y<0.||t.x>1.||t.y>1.) return vec3(0.); return texture2D(uSite,t).rgb; }
float sunThrough(vec3 p){
  float h=max(0.,${CANOPY_Y.toFixed(1)}-p.y);
  vec2 q=p.xz+uSun.xz/max(uSun.y,.16)*h;
  float d=siteAt(q).r;
  vec2 w=vec2(sin(uTime*.8+q.y*.15),cos(uTime*.63+q.x*.12))*.14;
  float n=texture2D(uDapple,(q+w)/15.).r*.62+texture2D(uDapple,(q.yx-w*1.7)/6.1+.37).r*.38;
  float t=d*.74; float lit=smoothstep(t-.10,t+.12,n);
  lit=max(lit,.06);
  float h2=max(0.,6.5-p.y), d2=siteAt(p.xz+uSun.xz/max(uSun.y,.22)*h2).b;
  float low=1.-smoothstep(.25,.7,d2+n*.3-.15)*.88*smoothstep(0.,3.,h2);
  return mix(1.,lit,smoothstep(0.,9.,h)*uDappleAmt)*low;
}
`;
/** opts: leaf (translucent foliage), grime (weather streaks), sway (0..1 wind strength from uv/extra), ground (macro variation) */
export function campus(mat, opts = {}) {
  if (!opts.det && (opts.grime || opts.bark) && !mat.transparent) opts = { ...opts, det: 4 }; // walls and trunks
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform float uTime;${opts.window ? 'attribute float extra; varying float vEx;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${opts.window ? 'vEx=extra;' : ''}
      #ifdef USE_INSTANCING
        vec3 iw=instanceMatrix[3].xyz;
      #else
        vec3 iw=vec3(0.);
      #endif
      ${opts.leaf ? `{ float k=smoothstep(4.,26.,position.y)*.34; float ph=iw.x*.13+iw.z*.17; transformed.x+=sin(uTime*.9+ph+position.y*.12)*k+sin(uTime*2.6+position.x*1.7+position.z)*.045; transformed.z+=cos(uTime*.75+ph)*k*.6; transformed.y+=sin(uTime*2.1+position.z*1.4+position.x)*.05; }` : ''}
      ${opts.bark ? `{ float k=smoothstep(4.,26.,position.y)*.34; float ph=iw.x*.13+iw.z*.17; transformed.x+=sin(uTime*.9+ph+position.y*.12)*k; transformed.z+=cos(uTime*.75+ph)*k*.6; }` : ''}
      ${opts.tuft ? `{ float k=uv.y*uv.y*.09; transformed.x+=sin(uTime*1.9+iw.x*.6+iw.z*.4)*k; transformed.z+=cos(uTime*1.5+iw.z*.7)*k; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 cw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        cw=instanceMatrix*cw;
      #endif
      vWP=(modelMatrix*cw).xyz; }`);
    let begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=cLit;');
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}${opts.window ? 'varying float vEx;' : ''}`);
    if (opts.ground) f = f.replace('varying vec3 vWP;', 'varying vec3 vWP; uniform sampler2D uTint;').replace('#include <map_fragment>', `#include <map_fragment>
      { float a=vnoise(vWP.xz*.045), b=vnoise(vWP.xz*.21+7.), c=siteAt(vWP.xz).r;
        vec2 tu=vec2((vWP.x+1050.)/3360.,1.-(vWP.z+1300.)/1860.); vec3 tn=texture2D(uTint,clamp(tu,.003,.997)).rgb/vec3(.103,.124,.093); // open-ground colour from Sentinel-2, relative to its mean
        diffuseColor.rgb*=mix(vec3(1.),clamp(pow(tn,vec3(.95)),.45,1.9),.75); diffuseColor.rgb*=vec3(.90,1.02,.92)*(.78+.42*a); { float p1=vnoise(vWP.xz*.62+3.), p2=vnoise(vWP.xz*2.7+11.), p3=vnoise(vWP.zx*.16+5.); diffuseColor.rgb*=.72+.34*p1+.24*p2; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.185,.085)*(.7+.6*p2),smoothstep(.55,.92,p3*.62+p2*.38)*.38); } /* clumps, dry straw and shorter patches */ diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,1.05,.84),b*.55);
        float soil=smoothstep(.52,.86,b*.55+c*.5+vnoise(vWP.xz*1.7)*.22-.06); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.112,.07)*(.75+.5*vnoise(vWP.xz*6.)),soil*${opts.ground.toFixed(2)}); }`);
    if (opts.wear) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q=vMapUv*2.-1.; float n1=vnoise(vWP.xz*.55)-.5, n2=vnoise(vWP.xz*2.1+4.)-.5, n3=vnoise(vWP.xz*7.3)-.5; float e=length(q)*${opts.wear === 2 ? '.92' : '1.'}+n1*.55+n2*.38+n3*.2;
        diffuseColor.a=smoothstep(${opts.wear === 2 ? '1.02,.72' : '.95,.35'},e)*${opts.wear === 2 ? '.97' : '.9'}*(1.-smoothstep(.86,1.,max(abs(q.x),abs(q.y)))); diffuseColor.rgb=mix(vec3(.30,.215,.125),vec3(.42,.325,.205),clamp(.5+n1*.9+n2*.6,0.,1.))*(.86+.3*(n3+.5)); }`); // trodden, dry soil
    if (opts.mud) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      { float x=abs(vMapUv.x-.5)*2., n1=vnoise(vWP.xz*.5)-.5, n2=vnoise(vWP.xz*1.9+4.)-.5, n3=vnoise(vWP.xz*6.7)-.5, w=x+n1*.12+n2*.07; float rut=smoothstep(.17,.04,abs(w-.34)), mid=smoothstep(.17,.05,w+n3*.08), edge=smoothstep(.72,.98,w+n2*.12);
        vec3 c=mix(vec3(.31,.225,.135),vec3(.40,.305,.19),clamp(.5+n1+n3*.7,0.,1.)); c=mix(c,vec3(.215,.15,.085)*(.85+.4*(n3+.5)),rut*.75); c=mix(c,vec3(.13,.15,.055)*(.7+.8*(n3+.5)),mid*smoothstep(-.12,.2,n2+n1*.6)*.85);
        float wet=rut*smoothstep(.16,.34,vnoise(vWP.xz*.23+9.)-.35+n2*.2); c=mix(c,vec3(.085,.06,.038),wet*.85); diffuseColor=vec4(c*(.86+.28*(n3+.5)),1.-edge); }`); // earth road: wheel ruts, grass down the middle, damp hollows
    if (opts.det) f = f.replace('varying vec3 vWP;', 'varying vec3 vWP; uniform sampler2D uGrain; float detH=0., detN=0.;').replace('#include <map_fragment>', `#include <map_fragment>
      { float dd=distance(vWP,cameraPosition); detN=1.-smoothstep(4.,16.,dd);
        vec2 gp=${opts.det === 4 ? 'vec2(vWP.x+vWP.z*.83,vWP.y)' : 'vWP.xz'}; if(detN>0.){ float g1=texture2D(uGrain,gp*1.35).r-.5, g2=texture2D(uGrain,gp.yx*.47+.3).r-.5; float gs=(g1+g2*.7)*detN;
        ${opts.det === 2 ? `vec3 q=texture2D(map,vMapUv.yx*3.1+.17).rgb, m=texture2D(map,vMapUv.yx*3.1+.17,7.).rgb; diffuseColor.rgb*=mix(vec3(1.),clamp(q/max(m,vec3(.01)),.35,2.2),.75*detN); diffuseColor.rgb*=1.+gs*.5; detH=gs*.5+dot(q,vec3(2.4))*detN;`
        : `diffuseColor.rgb*=1.+gs*${opts.det === 3 ? '.6' : opts.det === 4 ? '.16' : '1.05'}; detH=gs${opts.det === 4 ? '*.35' : ''}${opts.det === 3 ? '*.45+dot(sampledDiffuseColor.rgb,vec3(1.5))*detN' : ''};`} } }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(detN>0.){ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float dt=dot(sx,R1); vec3 gr=sign(dt)*(dFdx(detH)*R1+dFdy(detH)*R2)*.012; normal=normalize(abs(dt)*normal-gr); }`);
    if (opts.blob) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w=vWP; float dd=distance(w,cameraPosition), e=1.-smoothstep(120.,320.,dd);
        float a=(vnoise(w.xy*.95)+vnoise(w.zy*.95+5.)+vnoise(w.xz*.95+9.))/3., b=(vnoise(w.xy*3.1+2.)+vnoise(w.zy*3.1)+vnoise(w.xz*3.1+7.))/3.;
        diffuseColor.rgb*=mix(vec3(.24,.27,.22),vec3(1.0,.90,.80),smoothstep(.30,.68,mix(a,a*.5+b*.5,e))); }`); // leaf clumps and the gaps between them
    if (opts.grime) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { float s=vnoise(vec2((vWP.x+vWP.z)*.9,vWP.y*.16)), g=vnoise(vec2(vWP.x*.35+vWP.z*.31,vWP.y*.5)); 
        diffuseColor.rgb*=mix(1.,.70+.42*s,${opts.grime.toFixed(2)})*mix(.93,1.05,g); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.70,.70,.60),diffuseColor.rgb,smoothstep(-.1,.75+.5*g,vWP.y)); }`);
    if (opts.bark) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      { float m=vnoise(vWP.xy*vec2(1.3,.55)+vWP.z), m2=vnoise(vec2(vWP.x+vWP.z,vWP.y*3.)*2.2); diffuseColor.rgb*=.80+.34*m; if(vColor.r<.6){ float fa=vWP.x+vWP.z*.83, f1=vnoise(vec2(fa*13.,vWP.y*1.5)), f2=vnoise(vec2(fa*31.,vWP.y*4.)); diffuseColor.rgb*=.5+.62*smoothstep(.22,.7,f1*.65+f2*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.08,1.,.9),.45); } /* fissured grey-brown bark */ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.235,.145),smoothstep(.60,.86,m2*.55+m*.5)*smoothstep(13.,1.,vWP.y)*.6); }`).replace('#include <color_fragment>', `{ float wc=vColor.r; if(wc>2.5) diffuseColor.rgb=vec3(.36,.035,.025)*(.8+.4*vnoise(vWP.xz*7.+vWP.y*5.)); else if(wc>1.5) diffuseColor.rgb=mix(vec3(.80,.78,.71),diffuseColor.rgb,.12+.5*smoothstep(.55,.9,vnoise(vWP.xz*5.+vWP.y*3.5)))*mix(vec3(.55,.45,.34),vec3(1.),smoothstep(-.05,.5+.25*vnoise(vWP.xz*3.),vWP.y)); else diffuseColor.rgb*=vColor.rgb; }`);
    if (opts.bark) f = f.replace('varying vec3 vWP;', 'varying vec3 vWP; uniform vec4 uSee;').replace('#include <map_fragment>', '#include <map_fragment>\n{ if(uSee.w>0.&&vWP.y>3.4){ vec3 sl=uSee.xyz-cameraPosition, sp=vWP-cameraPosition; float st=dot(sp,sl)/dot(sl,sl), sd=length(sp-sl*clamp(st,0.,1.)), sk=smoothstep(uSee.w*.55,uSee.w,sd); if(st<1.02&&sk<.999&&hash21(floor(gl_FragCoord.xy))>=sk) discard; } }');
    if (opts.leaf) f = f.replace('varying vec3 vWP;', 'varying vec3 vWP; uniform vec4 uSee;').replace('#include <alphatest_fragment>', '{ if(uSee.w>0.){ vec3 sl=uSee.xyz-cameraPosition, sp=vWP-cameraPosition; float st=dot(sp,sl)/dot(sl,sl), sd=length(sp-sl*clamp(st,0.,1.)), sk=smoothstep(uSee.w*.55,uSee.w,sd); if(st<1.02&&sk<.999&&hash21(floor(gl_FragCoord.xy))>=sk) discard; } } /* crowns open up between the camera and the bus */ { vec2 px=fwidth(vMapUv)*256.; diffuseColor.a*=1.+max(0.,log2(max(px.x,px.y)))*.32; }\n#include <alphatest_fragment>'); //{ vec2 px=fwidth(vMapUv)*256.; diffuseColor.a*=1.+max(0.,log2(max(px.x,px.y)))*.32; }\n#include <alphatest_fragment>'); // keep distant crowns full
    if (opts.leaf || opts.tuft || opts.thin) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(vNormal);');
    f = f.replace('#include <lights_fragment_begin>', `float cLit=sunThrough(vWP); vec3 cSite=siteAt(vWP.xz);
      ${begin}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float under=cSite.r*smoothstep(24.,10.,vWP.y); float ao=mix(1.,.62,under);
        reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao;
        float lh=smoothstep(7.5,3.,vWP.y); reflectedLight.indirectDiffuse+=diffuseColor.rgb*uLampCol*(cSite.g*cSite.g*uLamp*lh);
        if(uBeamI>.01){ vec2 br=vWP.xz-uBeam.xy; float bl=length(br)+.01; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.15,1.05,.8)*uBeamI*smoothstep(.955,.992,dot(br/bl,uBeam.zw))*exp(-bl*.03)*smoothstep(7.,3.,vWP.y); }
        ${opts.leaf ? `vec3 vd=normalize(vWP-cameraPosition); float bk=pow(max(dot(vd,uSun),0.),2.5)*.9+.22; reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.15,.5)*uSunCol*bk*mix(.3,1.,cLit)*.09;` : ''}
        ${opts.window ? `float on=step(1.-vEx*uLamp,.34); totalEmissiveRadiance+=vec3(1.,.68,.32)*on*step(.01,uLamp)*(.45+.5*fract(vEx*37.));` : ''} }`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'campus' + JSON.stringify(opts);
  return mat;
}
/** Skies for each time of day. az: degrees clockwise from north, el: elevation. */
export const TIMES = {
  morning:   { az: 101, el: 37, sun: 0xffdca6, sunI: 4.5, zen: 0x3f86cc, hor: 0xf0e6d0, hemiS: 0xcfe0ee, hemiG: 0x7d7a55, hemiI: 1.75, fog: 0xd5ddd2, fogD: .0019, lamp: 0, exp: .95 },
  afternoon: { az: 248, el: 57, sun: 0xfff3dc, sunI: 4.6, zen: 0x2f78c8, hor: 0xcfe3ec, hemiS: 0xc6dcf0, hemiG: 0x817f58, hemiI: 1.6, fog: 0xc9d8dc, fogD: .0011, lamp: 0, exp: .92 },
  sunset:    { az: 266, el: 11, sun: 0xffa25c, sunI: 5.6, zen: 0x4a5f98, hor: 0xffae74, hemiS: 0xc3a9ae, hemiG: 0x6d563f, hemiI: 1.9, fog: 0xe0a981, fogD: .0022, lamp: .25, exp: 1.25 },
  night:     { az: 150, el: 48, sun: 0x9db8e8, sunI: .55, zen: 0x071026, hor: 0x1d2c4c, hemiS: 0x4a6088, hemiG: 0x1d2420, hemiI: .85, fog: 0x0d1624, fogD: .0032, lamp: 1, exp: 1.15 },
};
