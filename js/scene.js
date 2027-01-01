// ESCENA: solo el mar y la caña, vistos casi desde arriba y pintados a baja resolución con contorno de tinta como en Drift Flip.
import * as THREE from 'three';
import { createSea, U, W, waveH } from './sea.js';
import { solid, geo, boxGeo, shadow, SIL } from './models.js';
import { tema } from './mar-temas.js';
import { createActors } from './actors.js';
THREE.ColorManagement.enabled = false;

export const RAYS = new THREE.MeshBasicMaterial({ vertexColors: true });
const SHINE = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2e1a00 }), FRONT = ['cangrejo', 'temporal', 'globo', 'botella', 'cofre'], SHOW = { payaso: 1.5, salmon: 2.4, loro: 2.05, luna: 2.6, espada: 3, sardina: 1.35, dorada: 1.9, atun: 2.8, dorado: 1.9, botella: 1.7 };   // de frente, y cuánto ocupan
// CALIDAD: 0 la buena, 1 y 2 para móviles que no llegan: se pinta más pequeño. Baja sola si los fotogramas van lentos y se recuerda unos días; ?lite=1 fuerza la 2
const ALTO = [[560, 420], [440, 330], [340, 260]], LENTO = 27, GUARDA = 'pique.calidad', DIAS = 7;
const recuerda = n => { try { localStorage.setItem(GUARDA, JSON.stringify([n, Date.now()])); } catch {} }, sabida = () => { try { const [n, t] = JSON.parse(localStorage.getItem(GUARDA)); return Date.now() - t < DIAS * 864e5 && ALTO[n] ? n : null; } catch { return null; } };
const NB = 320, ICE = [[1, 1, 1], [.78, .94, 1], [.6, .85, .96]];
export function createScene(canvas) {
  let nivel = new URLSearchParams(location.search).get('lite') ? 2 : sabida() ?? (navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 ? 1 : 0), prev = 0, venia = 0, salta = false, fijo = false, nf = 0, suma = 0, malos = 0, antes = 0;
  // mide el tiempo real entre fotogramas, de 80 en 80. Un parón largo (cambiar de app) no cuenta
  const mide = () => { const n = performance.now(), d = n - antes; antes = n; if (d > 250 || fijo) return; suma += d; if (d > 45) malos++; const ahogo = ++nf >= 24 && malos > nf * .8 && !prev && !salta; if (nf < 80 && !ahogo) return; const m = suma / nf; nf = suma = malos = 0; if (salta) { salta = false; return; }
    if (prev) { if (m > prev * .88) { nivel = venia; fijo = true; recuerda(nivel); api.resize(); return; } prev = 0; }   // si bajar no ha servido (ahorro de batería: 30 fotogramas fijos), se deja como estaba
    if (m > LENTO && nivel < 2) { venia = nivel; nivel = ahogo ? 2 : nivel + 1; prev = m; salta = true; recuerda(nivel); api.resize(); } };   // si va ahogado no espera: de golpe a la más ligera
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1, .3, 400); scene.add(cam);
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); scene.add(sun, hemi); sun.color.setHex(0xfff0d0); sun.intensity = 1.7; sun.position.set(-25, 60, 30); hemi.color.setHex(0xfffaf0); hemi.groundColor.setHex(0xcfe6dc); hemi.intensity = 2.31;
  const sea = createSea(scene);
  // mar de cada ronda: los colores pasan poco a poco de uno a otro
  let look = null, mix = 0; const tint = new THREE.Color(), WATER = ['uAbyss', 'uDeep', 'uMid', 'uLight', 'uFoam'];
  const blend = k => { const to = (c, h) => c.lerp(tint.setHex(h), k); WATER.forEach((u, i) => to(U[u].value, look.agua[i])); to(SIL.value, look.pez); to(sun.color, look.sol[0]); to(hemi.color, look.cielo[0]); sun.intensity += (look.sol[1] - sun.intensity) * k; hemi.intensity += (look.cielo[1] - hemi.intensity) * k; };

  // caña (seis tramos que se doblan) y sedal
  const rod = new THREE.Group(); cam.add(rod); const segs = []; let at = rod;
  const skin = [], paint = c => segs.forEach((g, i) => { if (skin[i]) { g.remove(skin[i]); skin[i].geometry.dispose(); }
    const w = .1 - i * .012, len = [w, w, .56, i % 2 ? 0xfff3d6 : c, 0, 0, -.28];
    g.add(skin[i] = solid(boxGeo(i ? [len] : [len, [.16, .16, .8, 0x7a4a2a, 0, 0, .1], [.2, .26, .2, 0x3a3a4c, 0, -.18, -.2], [.3, .06, .06, 0xffcf6e, .16, -.18, -.2]]))); });
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.z = i ? -.55 : 0; at.add(g); segs.push(g); at = g; }
  const tipO = new THREE.Object3D(); tipO.position.z = -.55; at.add(tipO);
  paint(0xff6b57);
  const LN = 16, lp = new Float32Array(LN * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false; line.renderOrder = 4; scene.add(line);
  const bob = solid(geo('corcho')); scene.add(bob);

  // gotas, chispas y trozos de hielo: un lote de cubos
  const cube = new THREE.BoxGeometry(1, 1, 1), bits = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), NB), P = [], o = new THREE.Object3D(), col = new THREE.Color();
  bits.frustumCulled = false; bits.renderOrder = 2; bits.count = 0; bits.setColorAt(0, col); scene.add(bits);

  const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, uStorm: U.uStorm, uTime: U.uTime }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t, d; uniform vec2 px; uniform float uStorm, uTime; varying vec2 u;
      float iz(vec2 o){ float z = texture2D(d, u + o * px).r * 2. - 1.; return (400.3 - z * 399.7) / 240.; } float H(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      void main(){ vec4 c = texture2D(t, u); float w = iz(vec2(0.)), l = iz(vec2(1., 0.)) + iz(vec2(-1., 0.)) + iz(vec2(0., 1.)) + iz(vec2(0., -1.)) - 4. * w;
        c.rgb = mix(c.rgb, vec3(.27, .15, .12), smoothstep(.08, .18, -l / w) * step(.5, c.a) * (1. - smoothstep(60., 150., 1. / w)) * .9);
        float g = dot(c.rgb, vec3(.3, .59, .11)); c.rgb = mix(vec3(g), c.rgb, 1.1 - uStorm * .4); c.rgb *= 1. - uStorm * .22; float fib = H(vec2(floor(gl_FragCoord.x / 3.), floor(gl_FragCoord.y / 2.))); c.rgb *= .97 + .05 * fib;
        vec2 r = floor(gl_FragCoord.xy / vec2(1., 9.)); float x = gl_FragCoord.x + gl_FragCoord.y * .25; c.rgb += step(.985, H(vec2(floor(x), floor(gl_FragCoord.y / 14. + uTime * 26. + H(vec2(floor(x), 1.)) * 40.)))) * uStorm * .3;
        gl_FragColor = vec4(c.rgb, 1.); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), ps = new THREE.Scene(), pc = new THREE.Camera(); quad.frustumCulled = false; ps.add(quad);
  const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); post.uniforms.t.value = rt.texture; post.uniforms.d.value = rt.depthTexture;

  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), ray = new THREE.Raycaster(), M = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let rips = 0, holes = 0, bend = .06, swing = 0, colour = 0xff6b57;
  const api = {
    THREE, scene, cam, bob, waveH, U, menu: 1, broken: false, storm: 0, cold: 0, get lite() { return nivel > 1; }, shake: 0, push: 0, bare: false, lineTo: null, bend: 0, halfW: 9,
    resize() { const w = innerWidth, h = innerHeight, H = Math.round(Math.min(h, ALTO[nivel][h > w ? 0 : 1])), X = Math.round(H * w / h); gl.setSize(X, H, false); rt.setSize(X, H); post.uniforms.px.value.set(1 / X, 1 / H); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 66 : 54; cam.updateProjectionMatrix(); api.halfW = Math.min(11, Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 13); rod.position.set(Math.min(1.3, cam.aspect * 1.05), -1.25, -2.3); },
    sea(k) { const t = tema(k); if (t === look) return; const first = !look; look = t; mix = 3; if (first) blend(1); },
    rod(c) { const n = parseInt(c.slice(1), 16); if (n !== colour) paint(colour = n); },
    pick(x, y) { ray.setFromCamera(M.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); return ray.ray.intersectPlane(plane, V) ? { x: Math.max(-api.halfW, Math.min(api.halfW, V.x)), z: Math.max(-18, Math.min(-1, V.z)) } : { x: 0, z: -14 }; },
    toScreen(x, y, z) { V.set(x, y, z).project(cam); return [(V.x * .5 + .5) * innerWidth, (.5 - V.y * .5) * innerHeight]; },
    tip: v => tipO.getWorldPosition(v), swing() { swing = 1; },
    ripple(x, z, p) { U.uRip.value[rips++ % 4].set(x, z, 0, p); },
    splash(x, y, z, n, v, c = [1, 1, 1], s = .22) { for (let i = 0; i < n && P.length < NB; i++) { const a = Math.random() * 6.28, q = v * (.2 + Math.random() * .6); P.push({ x, y, z, vx: Math.cos(a) * q, vy: v * (.7 + Math.random()), vz: Math.sin(a) * q, s: s * (.6 + Math.random()), t: 0, c }); } },
    // rompe el hielo donde se toca: abre un agujero y saltan trozos
    crack(x, z) { U.uHole.value[holes++ % 8].set(x, z, 1.5 + Math.random() * .9); for (const c of ICE) api.splash(x, .5, z, 7, 5, c, .34); },
    shatter() { for (let i = 0; i < 16; i++) api.splash((Math.random() * 2 - 1) * api.halfW, .5, -1 - Math.random() * 15, 5, 5, ICE[i % 3], .4); },
    photo() { gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(ps, pc); return canvas; },   // photo: pinta el mar ahora mismo (tras girar el móvil no habría nada) y hay que copiarlo en ese momento
    tipColour: () => colour, shadow, item(k) {   // lo que se enseña al pescarlo: cada pez a su tamaño, y siempre dentro de un móvil
      const m = solid(geo(k)), b = new THREE.Box3().setFromObject(m).getSize(V2), front = FRONT.includes(k), w = front ? Math.max(b.x, b.y) : Math.max(b.y, b.z, b.x * .6); m.userData.yaw = front ? .25 : k === 'barco' ? 1 : Math.PI / 2 - .35; m.scale.setScalar(Math.min(1.3, (SHOW[k] || 2) / w));
      if (k === 'dorado') { const r = m.userData.rays = new THREE.Mesh(geo('rayos'), RAYS); r.renderOrder = 2; r.position.set(.7, .1, -.1); r.scale.setScalar(.8); m.material = SHINE; m.add(r); } return m; },
    // foto de cada figura, con su contorno de tinta y sin fondo, para los iconos: { clave: imagen }. Se hacen todas de una vez
    fotos(L) {
      const N = 300, F = 120, G = 5, t = new THREE.WebGLRenderTarget(N, N), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, .3, 40), luz = new THREE.DirectionalLight(0xfff0d0, 1.7), cielo = new THREE.HemisphereLight(0xfffaf0, 0xcfe6dc, 2.31), px = new Uint8Array(N * N * 4), out = {};
      const lienzo = n => { const e = document.createElement('canvas'); e.width = e.height = n; return [e, e.getContext('2d', { willReadFrequently: true })]; };
      luz.position.set(-25, 60, 30); s.add(luz, cielo); c.position.set(0, 3, 8.5); c.lookAt(0, 0, 0);
      for (const k of L) {
        const m = api.item(k); m.rotation.y = m.userData.yaw; s.add(m); gl.setRenderTarget(t); gl.setClearColor(0, 0); gl.clear(); gl.render(s, c); gl.readRenderTargetPixels(t, 0, 0, N, N, px); s.remove(m);
        const [a, g] = lienzo(N), d = g.createImageData(N, N); let x0 = N, x1 = 0, y0 = N, y1 = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, j = (y * N + x) * 4; if (!px[i + 3]) continue; for (let q = 0; q < 4; q++) d.data[j + q] = px[i + q]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        g.putImageData(d, 0, 0); const [tinta, h] = lienzo(N); h.drawImage(a, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#452a1f'; h.fillRect(0, 0, N, N);
        const w = x1 - x0 + 1, v = y1 - y0 + 1, e = (F - G * 2) / Math.max(w, v), [f, p] = lienzo(F), pon = (q, ox, oy) => p.drawImage(q, x0, y0, w, v, (F - w * e) / 2 + ox, (F - v * e) / 2 + oy, w * e, v * e);
        p.imageSmoothingQuality = 'high'; for (let i = 0; i < 16; i++) pon(tinta, Math.cos(i * Math.PI / 8) * (G - 1), Math.sin(i * Math.PI / 8) * (G - 1)); pon(a, 0, 0); out[k] = f.toDataURL();
      }
      gl.setRenderTarget(null); t.dispose(); return out;
    },
    frame(dt, t) {
      mide();
      if (mix > 0) { mix -= dt; blend(mix > 0 ? Math.min(1, dt * 2.2) : 1); }
      const fz = U.uFrost; fz.value = Math.max(0, Math.min(1, fz.value + dt * (api.cold ? 1.5 : -2.6))); if (!fz.value) for (const h of U.uHole.value) h.z = 0;
      W.t += dt * (1 - fz.value); W.amp += (.42 + api.storm * 1.15 - W.amp) * Math.min(1, dt * 1.6); U.uStorm.value += (api.storm - U.uStorm.value) * Math.min(1, dt * 2);
      for (const r of U.uRip.value) { r.z += dt; if (r.z > 2) r.w = 0; }
      const m = api.menu, sw = Math.sin(t * .5) * .12 + Math.sin(t * 1.3) * api.storm * .25; cam.position.set(m * Math.sin(t * .12) * 2, 13 + sw, 3); cam.lookAt(m * Math.sin(t * .12) * 2, 0, -7); cam.rotation.z += Math.sin(t * .9) * api.storm * .06;
      rod.visible = m < .5 && !api.bare;
      swing = Math.max(0, swing - dt * 3.2); const b = .05 + api.bend * .3; bend += (b - bend) * Math.min(1, dt * 12); rod.rotation.set(.62 + Math.sin((1 - swing) * Math.PI) * (swing > 0 ? .7 : 0) + api.shake * .05, .16 + api.shake * .05, api.shake * .06);
      segs.forEach((g, i) => { if (i) g.rotation.x = -bend * (i / 3); if (i === 3) g.visible = !api.broken; }); if (api.broken) segs[2].rotation.x = -1.1;
      cam.updateMatrixWorld(true);
      if (fz.value > .3) bob.position.y += (waveH(bob.position.x, bob.position.z) * .12 + .45 - bob.position.y) * Math.min(1, dt * 6);
      line.visible = bob.visible = !!api.lineTo && !api.broken && !api.bare && m < .5;
      if (line.visible) { api.tip(V); V2.set(bob.position.x, bob.position.y + .8, bob.position.z); const sag = 1.6 * (1 - Math.min(1, api.bend * 2)); for (let i = 0; i < LN; i++) { const k = i / (LN - 1); lp[i * 3] = V.x + (V2.x - V.x) * k; lp[i * 3 + 1] = V.y + (V2.y - V.y) * k - Math.sin(k * Math.PI) * sag; lp[i * 3 + 2] = V.z + (V2.z - V.z) * k; } lg.attributes.position.needsUpdate = true; }
      U.uHull.value[0].set(bob.position.x, bob.position.z, line.visible && bob.position.y < 1.5 ? .15 : -1);
      let n = 0; for (let i = P.length; i--;) { const p = P[i]; p.t += dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t > 1.6 || p.y < -1) P.splice(i, 1); }
      for (const p of P) { o.position.set(p.x, p.y, p.z); o.rotation.set(0, 0, 0); o.scale.setScalar(p.s * Math.max(.2, 1 - p.t * .6)); o.updateMatrix(); bits.setMatrixAt(n, o.matrix); bits.setColorAt(n++, col.setRGB(...p.c)); }
      bits.count = n; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;
      actors.frame(dt, t);
      sea.update(cam, m > .001); gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(ps, pc);
    },
  };
  const actors = api.actors = createActors(scene, segs, api, waveH); api.resize(); addEventListener('resize', api.resize); return api;
}
