import * as THREE from 'three';
import { TIMES, U } from './light.js';
import { lerp } from '../util.js';
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.fogOn = 0; this.fogT = 0; this.bright = 1;
    this.u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: U.uSun, sc: { value: new THREE.Color() }, night: { value: 0 }, fog: { value: new THREE.Color() }, fk: { value: 0 }, t: U.uTime };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: /* glsl */`varying vec3 d; uniform vec3 zen,hor,sun,sc,fog; uniform float night,fk,t;
        float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(y,.48)); float s=max(dot(v,sun),0.);
          c+=sc*(pow(s,7.)*.16+pow(s,90.)*.3)*(1.-night*.85); 
          if(v.y>.015){ vec2 q=v.xz/(v.y+.16)*1.5+t*.004; float f=n(q)*.5+n(q*2.1+3.)*.27+n(q*4.3)*.15+n(q*8.7)*.08; float cl=smoothstep(.5,.78,f)*smoothstep(.015,.22,v.y); c=mix(c,mix(hor*1.12+sc*.1,vec3(.10,.13,.2),night),cl*mix(.62,.35,night)); 
            vec2 g=v.xz/(v.y+.35)*95.; vec2 id=floor(g); float st=step(.985,h(id))*smoothstep(.34,.0,length(fract(g)-.5)); c+=vec3(.8,.87,1.)*st*night*(1.-cl)*(.5+.5*sin(t*2.+h(id)*40.)); }
          float disc=mix(smoothstep(.99955,.9998,s),smoothstep(.9996,.99985,s),night); c+=mix(sc*3.,vec3(.95,.97,1.)*(.75+.25*n(v.xy*160.)),night)*disc*(1.-fk*.8);
          c=mix(c,fog,clamp(fk*smoothstep(.75,0.,y)+smoothstep(.10,0.,y)*.55,0.,1.));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -62; c.right = c.top = 62; c.near = 1; c.far = 320; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .06; this.sun.shadow.mapSize.set(2048, 2048); scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xffffff, .002);
    this.k = null; this.name = null;
  }
  parse(n) { const t = TIMES[n], a = t.az*Math.PI/180, e = t.el*Math.PI/180; return { dir: new THREE.Vector3(Math.sin(a)*Math.cos(e), Math.sin(e), -Math.cos(a)*Math.cos(e)), sun: new THREE.Color(t.sun), zen: new THREE.Color(t.zen), hor: new THREE.Color(t.hor), hs: new THREE.Color(t.hemiS), hg: new THREE.Color(t.hemiG), fog: new THREE.Color(t.fog), sunI: t.sunI, hemiI: t.hemiI, fogD: t.fogD, lamp: t.lamp, exp: t.exp, night: n === 'night' ? 1 : 0 }; }
  set(n, now) { this.name = n; this.to = this.parse(n); if (now || !this.k) { this.k = this.parse(n); this.dirty = true; } }
  setFog(on, now) { this.fogT = on ? 1 : 0; if (now) this.fogOn = this.fogT; this.dirty = true; }
  update(dt, p) {
    const k = this.k, to = this.to, f = 1 - Math.exp(-dt*2.6);
    k.dir.lerp(to.dir, f).normalize(); for (const c of ['sun','zen','hor','hs','hg','fog']) k[c].lerp(to[c], f); for (const c of ['sunI','hemiI','fogD','lamp','exp','night']) k[c] = lerp(k[c], to[c], f); this.fogOn = lerp(this.fogOn, this.fogT, f);
    const F = this.fogOn, day = 1 - k.night, fogC = k.fog.clone().lerp(new THREE.Color(.74, .77, .78).multiplyScalar(day*.95 + .05), F*.55*day);
    U.uSun.value.copy(k.dir); this.sun.color.copy(k.sun); this.sun.intensity = k.sunI*(1 - F*.62); U.uSunCol.value.copy(k.sun).multiplyScalar(this.sun.intensity);
    this.hemi.color.copy(k.hs); this.hemi.groundColor.copy(k.hg); this.hemi.intensity = k.hemiI*(1 + F*.25*day); this.scene.fog.color.copy(fogC); this.scene.fog.density = (k.fogD*.78 + F*.0125)/(1 + Math.max(0, p.y - 12)/(F > .5 ? 400 : 85)); U.uLamp.value = k.lamp; U.uDappleAmt.value = 1 - F*.45;
    this.u.zen.value.copy(k.zen); this.u.hor.value.copy(k.hor); this.u.sc.value.copy(k.sun); this.u.night.value = k.night; this.u.fog.value.copy(fogC); this.u.fk.value = F; this.r.toneMappingExposure = k.exp;
    const g = 4, x = Math.round(p.x/g)*g, z = Math.round(p.z/g)*g; this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).addScaledVector(k.dir, 160); this.dome.position.copy(p);
  }
}
