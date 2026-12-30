import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { taoDongTac } from './dong-tac.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const NEN = 0x0B5D57, GIAM = matchMedia('(prefers-reduced-motion:reduce)');
const giai = (s, K) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new K(a.buffer); };
function khoi(m) {
  const g = new THREE.BufferGeometry(), p = Float32Array.from(giai(m.p, Int16Array), v => v / 1600);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(giai(m.n, Int16Array), 3, true));
  if (m.u) g.setAttribute('uv', new THREE.BufferAttribute(giai(m.u, Uint16Array), 2, true));
  if (m.d) g.setAttribute('aD', new THREE.BufferAttribute(Float32Array.from(giai(m.d, Int16Array), v => v / 4000), 1));
  g.setIndex(new THREE.BufferAttribute(giai(m.i, Uint16Array), 1));
  return g;
}
const veCanvas = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; };

export async function taoCanh(san, nhan) {
  const mobile = matchMedia('(pointer: coarse), (max-width: 899px)').matches;
  const r = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .98;
  r.shadowMap.enabled = !mobile; r.shadowMap.type = THREE.PCFShadowMap;
  san.prepend(r.domElement);
  r.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    const loading = document.getElementById('tai');
    if (loading) {
      loading.textContent = 'Đang khôi phục gương mặt 3D…';
      loading.hidden = false;
    }
  });
  r.domElement.addEventListener('webglcontextrestored', () => {
    const loading = document.getElementById('tai');
    if (loading) loading.hidden = true;
    ban = 1;
  });
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 300);
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const chinh = new THREE.DirectionalLight(0xfff1e2, 1.4); chinh.position.set(-17, 22, 34); chinh.castShadow = true;
  chinh.shadow.mapSize.set(1024, 1024); Object.assign(chinh.shadow.camera, { left: -14, right: 14, top: 18, bottom: -18, near: 5, far: 80 }); chinh.shadow.bias = -.0006; chinh.shadow.normalBias = .09; chinh.shadow.radius = 9;
  const phu = new THREE.DirectionalLight(0xffd9c2, .55); phu.position.set(24, 4, 22);
  const vien = new THREE.DirectionalLight(0xd6f5ee, 1.1); vien.position.set(16, 12, -26);
  const vien2 = new THREE.DirectionalLight(0xd6f5ee, .6); vien2.position.set(-20, 6, -22);
  const theo = new THREE.DirectionalLight(0xfff0e4, .75); // đèn đi theo máy quay
  sc.add(chinh, phu, vien, vien2, theo);

  // ---- da ----
  const tl = new THREE.TextureLoader(), anh = u => tl.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const [tMat, tDau] = await Promise.all([anh('da-mat.jpg'), anh('da-dau.jpg')]);
  const hat = new THREE.CanvasTexture(veCanvas(256, (x, n) => { x.fillStyle = '#999'; x.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const a = Math.random() * n, b = Math.random() * n, s = .5 + Math.random() * 1.2; x.fillStyle = `rgba(${Math.random() < .6 ? '40,40,40' : '230,230,230'},${.05 + Math.random() * .16})`; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } }));
  hat.wrapS = hat.wrapT = THREE.RepeatWrapping; hat.repeat.set(9, 9);
  const mo = { value: new THREE.Color(NEN) };
  const lamDa = (map, them) => {
    const m = new THREE.MeshPhysicalMaterial({ map, roughness: .56, bumpMap: hat, bumpScale: .35, sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color(0xffb59a), specularIntensity: .55, envMapIntensity: .62, transparent: true, ...them });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float moi=smoothstep(1.02,1.42,diffuseColor.r/max(.001,diffuseColor.g)*.62)*step(7.,vO.z)*step(abs(vO.y+3.4),1.3)*step(abs(vO.x),2.7); roughnessFactor=mix(roughnessFactor,.34,moi);
          float dau=exp(-pow(vO.x/2.6,2.))*exp(-pow((vO.y-4.5)/6.,2.))*step(8.,vO.z); roughnessFactor-=.09*dau;`)
        .replace('#include <opaque_fragment>', `float vienDa=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6); outgoingLight+=diffuseColor.rgb*vec3(.17,.07,.05)*vienDa;
          #include <opaque_fragment>\ngl_FragColor.a*=smoothstep(-16.6,-10.5,vO.y);`);
    };
    return m;
  };
  const dau = new THREE.Group(); sc.add(dau);
  const them = (g, m, o = {}) => { const k = new THREE.Mesh(g, m); k.castShadow = o.b !== 0; k.receiveShadow = true; k.renderOrder = o.r || 0; dau.add(k); return k; };
  const M = window.MESH, mat = them(khoi(M.face), lamDa(tMat)), co = them(khoi(M.head), lamDa(tDau, { bumpScale: .1 }));
  them(khoi(M.sock), new THREE.MeshStandardMaterial({ color: 0xb9705f, roughness: .5 }), { b: 0 });
  them(khoi(M.mouth), new THREE.MeshStandardMaterial({ color: 0x5a1f22, roughness: .6 }), { b: 0 });

  // ---- mắt ----
  const trong = new THREE.CanvasTexture(veCanvas(1024, (x, n) => {
    const c = n / 2, R = n * .118; let g = x.createRadialGradient(c, c, R, c, c, n * .42); g.addColorStop(0, '#f1ece6'); g.addColorStop(.45, '#e9dfd8'); g.addColorStop(1, '#d9b4a8'); x.fillStyle = g; x.fillRect(0, 0, n, n);
    x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = Math.random() * 7; let q = n * .40; x.strokeStyle = `rgba(190,80,70,${.05 + Math.random() * .1})`; x.lineWidth = .6 + Math.random(); x.beginPath(); let b = a; x.moveTo(c + q * Math.cos(b), c + q * Math.sin(b)); while (q > n * .2) { q -= 12; b += (Math.random() - .5) * .07; x.lineTo(c + q * Math.cos(b), c + q * Math.sin(b)); } x.stroke(); }
    g = x.createRadialGradient(c, c, 0, c, c, R * 1.05); g.addColorStop(0, '#1f0f09'); g.addColorStop(.45, '#41230f'); g.addColorStop(.78, '#331b0d'); g.addColorStop(.93, '#1d0f0a'); g.addColorStop(1, 'rgba(30,18,14,0)'); x.fillStyle = g; x.beginPath(); x.arc(c, c, R * 1.05, 0, 7); x.fill();
    for (let i = 0; i < 220; i++) { const a = Math.random() * 7; x.strokeStyle = `rgba(${Math.random() < .5 ? '150,96,52' : '30,14,8'},${.12 + Math.random() * .2})`; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); x.moveTo(c + R * .42 * Math.cos(a), c + R * .42 * Math.sin(a)); x.lineTo(c + R * (.7 + Math.random() * .25) * Math.cos(a), c + R * (.7 + Math.random() * .25) * Math.sin(a)); x.stroke(); }
    x.fillStyle = '#080404'; x.beginPath(); x.arc(c, c, R * .40, 0, 7); x.fill();
    g = x.createLinearGradient(0, c + R * 1.25, 0, c - R * .4); g.addColorStop(0, 'rgba(40,18,14,.5)'); g.addColorStop(.35, 'rgba(40,18,14,.2)'); g.addColorStop(1, 'rgba(40,18,14,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
  })); trong.colorSpace = THREE.SRGBColorSpace; trong.anisotropy = 8;
  const cau = new THREE.SphereGeometry(1.5, 64, 48); { const p = cau.attributes.position, u = cau.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / 1.5, a = Math.acos(Math.max(-1, Math.min(1, z))) / Math.PI, l = Math.hypot(p.getX(i), p.getY(i)) || 1; u.setXY(i, .5 + a * p.getX(i) / l * .86, .5 + a * p.getY(i) / l * .86); } }
  const mMat = new THREE.MeshPhysicalMaterial({ map: trong, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .8 });
  for (const s of [-1, 1]) { const e = them(cau, mMat, { b: 0 }); e.position.set(3.2 * s, 3.6, 8.1); e.rotation.y = -.03 * s; e.rotation.x = .02; }

  // ---- lông mi: từng sợi cong theo bờ mi ----
  { const v = [], id = [], soi = (a, h, dai, day) => { let t = new THREE.Vector3().crossVectors(h, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(day); const n0 = v.length / 3, N = 5; for (let i = 0; i <= N; i++) { const k = i / N, p = a.clone().addScaledVector(h, dai * k); p.y += dai * .55 * k * k * (h.y > 0 ? 1 : -.35); const w = 1 - k * .95; v.push(p.x - t.x * w, p.y - t.y * w, p.z, p.x + t.x * w, p.y + t.y * w, p.z); if (i < N) { const q = n0 + i * 2; id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } };
    const tren = new THREE.CatmullRomCurve3(M.mi.map(p => new THREE.Vector3(...p)));
    const duoi = new THREE.CatmullRomCurve3([[2.4, 3.1, 9.42], [2.95, 3.0, 9.45], [3.5, 2.99, 9.38], [3.95, 3.1, 9.2], [4.38, 3.36, 8.78]].map(p => new THREE.Vector3(...p)));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 62; i++) { const k = i / 61, a = tren.getPoint(k), h = new THREE.Vector3((k - .42) * 1.1 + (Math.random() - .5) * .22, .12, 1).normalize(); a.x *= s; h.x *= s; soi(a, h, (.34 + .24 * Math.sin(Math.PI * Math.min(1, k * .8 + .2))) * (.8 + Math.random() * .35), .019); }
      for (let i = 0; i < 40; i++) { const k = i / 39, a = duoi.getPoint(k), h = new THREE.Vector3((k - .4) * .9 + (Math.random() - .5) * .2, -.42, 1).normalize(); a.x *= s; h.x *= s; soi(a, h, .17 + Math.random() * .08, .011); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); them(g, new THREE.MeshBasicMaterial({ color: 0x1a0f0c, side: THREE.DoubleSide }), { b: 0 }); }

  // ---- tóc búi ----
  const BUI = new THREE.Vector3(0, 11.2, -8.6), TAM = new THREE.Vector3(0, 5.5, .5);
  const mToc = loai => { const m = new THREE.MeshPhysicalMaterial({ color: 0x33211a, roughness: .5, envMapIntensity: .55, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'toc' + loai; m.onBeforeCompile = s => {
    s.uniforms.uT = { value: BUI.clone().sub(TAM).normalize() }; s.uniforms.uC = { value: loai ? BUI : TAM };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying float vD;varying vec2 vS;\n' + (loai ? '' : 'attribute float aD;')).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position;vD=${loai ? '9.' : 'aD'};vS=uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO;varying float vD;varying vec2 vS;uniform vec3 uT,uC;
      float hh(float n){return fract(sin(n*127.1)*43758.5453);} float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hh(i),hh(i+1.),f);}
      float n2(vec2 p){float i=floor(p.y),f=fract(p.y);f=f*f*(3.-2.*f);return mix(n1(p.x+i*57.),n1(p.x+i*57.+57.),f);}
      vec2 toaDo(vec3 o){vec3 q=o-uC,a=normalize(cross(uT,vec3(1,0,0))),b=cross(uT,a);${loai ? 'vec3 w=normalize(q);return vec2(dot(w,uT)*1.6+.35*atan(dot(w,a),dot(w,b)),atan(dot(w,a),dot(w,b)));' : 'return vec2(vS.x*6.2832,vS.y*3.);'}}
      vec3 gT;float gS;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 td=toaDo(vO); float s1=n2(vec2(td.x*46.,td.y*1.6)),s2=n1(td.x*150.),s3=n1(td.x*420.); gS=s1*.5+s2*.3+s3*.2;
      float e1=n1(td.x*760.),e2=n1(td.x*2100.); if(vD<-.22+.5*e1*e1+.34*e2) discard;
      diffuseColor.rgb*=.42+1.25*gS; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.02,.86),s1);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 phu=${loai ? 'normalize(cross(vO-uC,uT)+.35*uT)' : 'normalize(uT*dot(normalize(vO-uC),uT)-uT+.001)'}; ${loai ? '' : 'phu=normalize(uT-normalize(vO-uC)*dot(uT,normalize(vO-uC)));'}
      gT=normalize((viewMatrix*vec4(phu,0.)).xyz); vec3 bi=normalize(cross(normal,gT)); normal=normalize(normal+bi*((s1-.5)*.55+(s2-.5)*.5));`)
      .replace('#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition); vec3 ll=normalize((viewMatrix*vec4(-.35,.62,.55,0.)).xyz),hw=normalize(ll+vv); float th=dot(gT,hw)+(gS-.5)*.28;
      float sp=pow(max(0.,1.-th*th),46.)*smoothstep(-.1,.5,dot(normal,ll)); outgoingLight+=vec3(.42,.29,.22)*sp*(.35+gS*.8);
      #include <opaque_fragment>`); }; return m; };
  const toc = them(khoi(M.hair), mToc(0), { r: 1 }); toc.receiveShadow = false;
  const bui = them(new THREE.SphereGeometry(3.1, 64, 48), mToc(1)); bui.position.copy(BUI); bui.scale.set(1.12, 1, .92); { const g = bui.geometry; g.applyMatrix4(new THREE.Matrix4().compose(BUI, new THREE.Quaternion(), bui.scale)); bui.position.set(0, 0, 0); bui.scale.set(1, 1, 1); g.computeVertexNormals(); }

  // ---- lưới tuyến ----
  const luoi = new THREE.Group(); luoi.visible = false; sc.add(luoi);
  const tenTuyen = [];
  { const v = []; for (const [t, d] of window.LUOI) for (const s of [1, -1]) { if (t === 'O' && s < 0) continue; for (let i = 1; i < d.length; i++) v.push(d[i - 1][0] * s, d[i - 1][1], d[i - 1][2], d[i][0] * s, d[i][1], d[i][2]); }
    for (const [t, d] of window.LUOI) { const so = /\d/.test(t), a = so ? d[Math.min(d.length - 1, 25)] : d[Math.floor(d.length * ('ACEHLN'.includes(t) ? .045 : .13))]; if (!tenTuyen.some(k => k.t === t)) tenTuyen.push({ t, p: new THREE.Vector3(...a) }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); luoi.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0b6f67, transparent: true, opacity: .75 }))); }

  // ---- vùng đồ hình: vẽ lên canvas rồi chiếu thẳng vào mặt ----
  const MAUV = ['#E4572E', '#2E86DE', '#8E44AD', '#F2A900', '#0FA3A3', '#D6336C', '#5B8C00', '#A0522D', '#4B5BD7', '#C2410C'];
  // Hai tấm: tấm thẳng chiếu theo (x, y), tấm nghiêng chiếu theo (z, y). [mép trái, mép trên, bề rộng] tính bằng cm.
  const TAM_V = [[-10.25, 12, 20.5], [-12, 17, 26]], NV = mobile ? 1024 : 2048, NI = mobile ? 512 : 1024;
  const tamVe = TAM_V.map(([l, tr, w]) => { const c = veCanvas(NV, () => {}), i = veCanvas(NI, () => {}), tx = new THREE.CanvasTexture(c); tx.anisotropy = 8; return { l, tr, w, g: c.getContext('2d'), i: i.getContext('2d', { willReadFrequently: true }), tx }; }), nhap = veCanvas(NV, () => {}).getContext('2d');
  const vMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { t: { value: tamVe[0].tx }, n: { value: tamVe[1].tx }, hai: { value: 0 } },
    vertexShader: 'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t,n;uniform float hai;varying vec3 vP,vN;void main(){vec3 N=normalize(vN);vec4 a=texture2D(t,vec2((vP.x+10.25)/20.5,1.-(12.-vP.y)/20.5)),b=texture2D(n,vec2((vP.z+12.)/26.,1.-(17.-vP.y)/26.));
      a.a*=smoothstep(-.05,.12,N.z)*step(abs(vP.x),10.2)*step(vP.y,11.95);b.a*=smoothstep(-.02,.14,hai>.5?abs(N.x):N.x);float k=a.a+b.a*(1.-a.a);if(k<.01)discard;gl_FragColor=vec4((a.rgb*a.a+b.rgb*b.a*(1.-a.a))/k,k);}` });
  const lopVung = [mat, co, toc].map(m => { const k = new THREE.Mesh(m.geometry, vMat); k.renderOrder = m === toc ? 2 : 1; k.visible = false; m.parent.add(k); return k; });
  let vung = null, tenVung = [];
  const dam = (c, k = .52) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString(), khung = (g, l, n, s) => { const k = n / l.w; g.setTransform(k * s, 0, 0, -k, -l.l * k, l.tr * k); };
  // Vẽ đường trong hệ cm; trả về bề rộng nếu là dải.
  function duong(g, k) { g.beginPath(); if (k[0] === 'e') { g.ellipse(k[1], k[2], k[3], k[4], k[5] || 0, 0, 7); return 0; }
    if (k[0] === 'p') { const n = (k.length - 1) / 2, P = i => { i = (i % n + n) % n; return [k[1 + 2 * i], k[2 + 2 * i]]; }; g.moveTo(...P(0)); for (let i = 0; i < n; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 7, b[1] + (c[1] - a[1]) / 7, c[0] - (d[0] - b[0]) / 7, c[1] - (d[1] - b[1]) / 7, ...c); } g.closePath(); return 0; }
    const q = k.slice(k[0] === 'n' ? 1 : 2), n = q.length / 2; g.moveTo(q[0], q[1]); for (let i = 1; i < n - 1; i++) { const cuoi = i === n - 2; g.quadraticCurveTo(q[2 * i], q[2 * i + 1], cuoi ? q[2 * i + 2] : (q[2 * i] + q[2 * i + 2]) / 2, cuoi ? q[2 * i + 3] : (q[2 * i + 1] + q[2 * i + 3]) / 2); } if (n === 2) g.lineTo(q[2], q[3]); return k[0] === 'n' ? 0 : k[1]; }
  // Tô một vùng: viền ngoài trước, ruột sau, nên các khối liền nhau thành một hình.
  function to(g, l, n, d, ruot, vien, bv) { const S = d.s && !d.b ? [1, -1] : [1]; g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'source-over';
    if (bv) for (const s of S) { khung(g, l, n, s); for (const k of d.v) { const w = duong(g, k); g.strokeStyle = g.fillStyle = vien; g.lineWidth = w + bv * 2; g.stroke(); if (!w) g.fill(); } }
    if (!ruot) g.globalCompositeOperation = 'destination-out'; for (const s of S) { khung(g, l, n, s); for (const k of d.v) { const w = duong(g, k); g.strokeStyle = g.fillStyle = ruot || '#000'; if (w) { g.lineWidth = w; g.stroke(); } else g.fill(); } }
    g.globalCompositeOperation = 'source-over'; if (d.nt && bv) for (const s of S) { khung(g, l, n, s); g.strokeStyle = vien; g.lineWidth = .075; for (const k of d.nt) { duong(g, k); g.stroke(); } } g.setTransform(1, 0, 0, 1, 0, 0); }
  const xoa = (g, n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); };
  function veVung({ vung: ds, nen, hai, net, khung: kh, phu }, chon) { vMat.uniforms.hai.value = hai ? 1 : 0; for (const l of tamVe) { xoa(l.g, NV); xoa(l.i, NI); }
    const dan = (d, mo, ruot, vien, bv) => { const l = tamVe[d.b ? 1 : 0]; xoa(nhap, NV); to(nhap, l, NV, d, ruot, vien, bv); l.g.globalAlpha = mo; l.g.drawImage(nhap.canvas, 0, 0); l.g.globalAlpha = 1; };
    for (const d of nen || []) dan(d, chon < 0 ? .72 : .5, d.m, dam(d.m), .03);
    ds.forEach((d, i) => { const m = d.m || MAUV[i % 10]; if (i !== chon && !net) dan(d, chon < 0 ? .74 : .55, m, dam(m), .045); to(tamVe[d.b ? 1 : 0].i, tamVe[d.b ? 1 : 0], NI, d, `rgb(${i + 1},0,0)`); });
    for (const d of phu || []) dan(d, chon < 0 ? .8 : .55, d.m, dam(d.m), .03);
    if (chon >= 0) { const ro = [...(ds[chon].kem || []), chon]; for (const i of ro) { const d = ds[i]; dan({ ...d, nt: null }, 1, d.m || MAUV[i % 10], '#ffffff', .16); } for (const i of ro) { const d = ds[i], m = d.m || MAUV[i % 10]; dan(d, 1, m, dam(m), .05); } }
    if (net || kh) { const g = tamVe[0].g; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#141414'; g.lineWidth = .085; g.globalAlpha = .92; for (const s of [1, -1]) { khung(g, tamVe[0], NV, s); for (const k of net || kh) { duong(g, k); g.stroke(); } } g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); }
    for (const l of tamVe) l.tx.needsUpdate = true; }
  const soVung = k => { const doc = (l, x) => { const i = l.i.getImageData(Math.round((x - l.l) / l.w * NI), Math.round((l.tr - k.point.y) / l.w * NI), 1, 1).data; return i[3] > 250 && i[0] <= vung.dh.vung.length ? i[0] - 1 : -1; }; let i = k.face.normal.z > 0 ? doc(tamVe[0], k.point.x) : -1; if (i < 0 && (k.face.normal.x > 0 || vung.dh.hai)) i = doc(tamVe[1], k.point.z); return i; };

  // ---- huyệt ----
  const H = new Map(); for (const [n, ben, doc, ngang, rieng, x, y, z, a, b, c] of window.HUYET) H.set(n, { n, ben, doc, ngang, rieng, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(a, b, c) });
  const T = 560, hinh = new THREE.CircleGeometry(1, 28), vong = new THREE.RingGeometry(1, 1.38, 32);
  const bo = (g, r0) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), T); m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.renderOrder = r0; m.count = 0; sc.add(m); return m; };
  const ra = new THREE.Raycaster();
  const cham = bo(hinh, 3), quanh = bo(vong, 3);
  let dem = [], tt = { ds: [], on: -1, canh: new Set(), all: true }, ban = 1;
  const cot = (n, ben) => { const h = H.get(n); if (!h) return []; let b = ben || h.ben; const nua = s => ({ n, h, p: new THREE.Vector3(Math.abs(h.p.x) * s, h.p.y, h.p.z), v: new THREE.Vector3(Math.abs(h.v.x) * s, h.v.y, h.v.z) }); if (b === 'G' || Math.abs(h.p.x) < .02) return [nua(1)]; if (b === 'P') return [nua(-1)]; if (b === 'T') return [nua(1)]; return [nua(-1), nua(1)]; };
  const $ben = document.getElementById('ben');
  // huyệt hay dùng được ưu tiên hiện số trước khi chật chỗ
  const HAY = new Set((window.PHACDO || []).flatMap(p => p.h.split(' ').map(s => parseInt(s)))), uuTien = n => HAY.has(n) ? 0 : H.get(n)?.rieng ? 1 : 2;
  const Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), mau = new THREE.Color();
  let pointsDirty = true;
  function xep() { pointsDirty = true; dem = []; for (const d of tt.ds) dem.push(...cot(d.n, d.ben)); nhan.replaceChildren(); dem.forEach(d => { const e = document.createElement('b'); e.textContent = window.SO(d.n); e.className = d.n === tt.on ? 'on' : tt.canh.has(d.n) ? 'canh' : ''; nhan.append(e); d.e = e; }); for (const k of tenTuyen) { k.e = document.createElement('b'); k.e.className = 't'; k.e.textContent = k.t; nhan.append(k.e); }
    tenVung = []; if (vung && !vung.dh.an && vung.chon >= 0) vung.dh.vung.forEach((d, i) => { if (vung.dh.net && vung.chon < 0 && !d.nh) return; if (vung.chon >= 0 && (vung.chon !== i && !(vung.dh.vung[vung.chon].kem || []).some(j => j === i && d.t === vung.dh.vung[vung.chon].t) || tt.ds.length)) return; for (const s of d.b ? vung.dh.goc === 'tren' ? [1] : vung.dh.hai ? [-1, 1] : [1] : d.s && Math.abs(d.c[0]) > .05 ? [-1, 1] : [1]) { let [x, y] = d.c; if (vung.chon >= 0) { const lay = gan => d.v.flatMap(k => { if (k[0] === 'e') return [k[2] - Math.max(k[3], k[4]), k[2] + Math.max(k[3], k[4])]; const q = k.slice(k[0] === 'd' ? 2 : 1), r = []; for (let j = 0; j < q.length; j += 2) if (!gan || Math.abs(q[j] - x) < gan) r.push(q[j + 1]); return r; }), Y = lay(1.1).length > 1 ? lay(1.1) : lay(0), t = Math.min(...Y) - .5; y = t > -6.9 ? t : Math.max(...Y) + .5; } if (d.b) ra.set(new THREE.Vector3(40 * s, y, x), new THREE.Vector3(-s, 0, 0)); else ra.set(new THREE.Vector3(x * s, y, 40), new THREE.Vector3(0, 0, -1)); const k = ra.intersectObjects(d.b ? [mat, co, toc] : [mat])[0]; if (!k) continue; const e = document.createElement('b'); e.className = 'vung' + (vung.chon >= 0 ? ' ro' : ''); e.textContent = vung.chon < 0 && d.nh ? d.t.split('.')[0] : d.t.replace(/ \(.*/, ''); nhan.append(e); tenVung.push({ e, b: d.b, tren: vung.dh.goc === 'tren', p: k.point.clone(), v: k.face.normal.clone(), s }); } }); ban = 1; }
  // px trên màn hình cho 1 đơn vị (khoảng 1 cm) ở tầm mặt
  const tiLe = () => Hh / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(8, cam.position.distanceTo(dk.target) - 6));
  // cỡ chấm (cm)
  const coCham = on => on ? (tt.ds.length > 1 && !tt.all ? .27 : .2) : tt.all === 'nha' ? .11 : tt.all ? .068 : .125;
  const markerPos = new THREE.Vector3(), markerSize = new THREE.Vector3();
  function datCham(t) {
    if (!pointsDirty && (tt.on < 0 || GIAM.matches)) return;
    pointsDirty = false;
    const nho = coCham(false); dem.forEach((d, i) => { const on = d.n === tt.on, s = on ? coCham(true) * (GIAM.matches ? 1 : 1 + .14 * Math.sin(t * .005)) : nho; q.setFromUnitVectors(Z, d.v); m4.compose(markerPos.copy(d.p).addScaledVector(d.v, .055), q, markerSize.setScalar(s)); cham.setMatrixAt(i, m4); quanh.setMatrixAt(i, m4); cham.setColorAt(i, mau.set(on ? 0xd3261c : tt.canh.has(d.n) ? 0xd07a00 : 0x0b5d57)); quanh.setColorAt(i, mau.set(0xffffff)); }); for (const m of [cham, quanh]) { m.count = dem.length; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }

  // ---- động tác xoa mặt ----
  let dtac = null, dangLam = null, dtNhip = 0;

  // ---- máy quay ----
  const dk = new OrbitControls(cam, r.domElement); dk.enablePan = false; dk.enableDamping = true; dk.dampingFactor = .12; dk.minDistance = 16; dk.maxDistance = 110; dk.minPolarAngle = .55; dk.maxPolarAngle = 2.25; dk.rotateSpeed = .75;
  const GOC = new THREE.Vector3(0, 2.4, 3.4); dk.target.copy(GOC);
  let W = 1, Hh = 1, bay = null, xa = 60;
  const cuXa = () => Math.max(28.5 / (2 * Math.tan(cam.fov * Math.PI / 360)), 25 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect));
  function co_() { const b = san.getBoundingClientRect(), cu = xa; if (!b.width || !b.height || (cam.userData.ok && W === b.width && Hh === b.height)) return; W = b.width; Hh = b.height; r.setSize(W, Hh); cam.aspect = W / Hh; cam.updateProjectionMatrix(); xa = cuXa(); if (bay) bay.s1.radius *= xa / cu; else { const v = cam.position.clone().sub(dk.target); if (v.length() < 2) v.set(0, .03, 1); cam.position.copy(dk.target).add(v.setLength(cam.userData.ok ? v.length() * xa / cu : xa)); cam.userData.ok = 1; } ban = 1; }
  function toi(huong, ty = 1, tam = GOC) { const s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(dk.target)), s1 = new THREE.Spherical().setFromVector3(huong); s1.radius = xa * ty; let d = s1.theta - s0.theta; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); bay = { t: performance.now(), s0, s1, d, a: dk.target.clone(), b: tam.clone() }; if (GIAM.matches || !firstPaint) bay.t -= 1e4; ban = 1; }
  const v2 = new THREE.Vector2(), tam = new THREE.Vector3(), nh = new THREE.Vector3();
  const SAUTAI = new Set([15, 54, 55, 56, 200, 201, 202, 203, 204]); // chỉ hiện khi xoay ra phía sau tai
  const thay = d => nh.copy(cam.position).sub(d.p).normalize().dot(d.v) > (SAUTAI.has(d.n) ? .8 : .16);
  let ben = 0, xuong = null, khiCham = () => {}, khiVung = () => {}, chinhHuyet = null;
  r.domElement.addEventListener('pointerdown', e => { xuong = e.isPrimary ? [e.clientX, e.clientY] : null; bay = null; });
  r.domElement.addEventListener('pointercancel', () => { xuong = null; });
  r.domElement.addEventListener('pointerup', e => { if (!xuong || Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) > 7) return; const b = san.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (chinhHuyet) { ra.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / Hh * 2), cam); const k = ra.intersectObjects([mat, co])[0]; if (k) chinhHuyet(k.point.toArray(), k.face.normal.toArray()); return; }
    // A tap on a visible number must select that number, even in a dense cluster.
    const label = dem.find(d => d.box && x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3]);
    if (label) { khiCham(label.n); return; }
    let g = null, gd = 26; for (const d of dem) { if (!thay(d)) continue; tam.copy(d.p).project(cam); const l = Math.hypot((tam.x + 1) * W / 2 - x, (1 - tam.y) * Hh / 2 - y); if (l < gd) { gd = l; g = d; } } if (g) khiCham(g.n); else if (vung) { ra.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / Hh * 2), cam); const k = ra.intersectObjects([mat, co, toc])[0]; if (k) khiVung(soVung(k)); } });
  dk.addEventListener('change', () => { ban = 1; });
  const datNhan = (e, p, dy) => { tam.copy(p).project(cam); e.style.display = ''; e.style.transform = `translate(${((tam.x + 1) * W / 2).toFixed(1)}px,${((1 - tam.y) * Hh / 2 + dy).toFixed(1)}px) translate(-50%,-50%)`; return [(tam.x + 1) * W / 2, (1 - tam.y) * Hh / 2]; };
  // Số nằm sát cạnh chấm: thử 8 hướng, chọn hướng không đè số hay chấm khác. Hết chỗ thì ẩn, phóng to sẽ hiện.
  const HUONG = [[1, 0], [-1, 0], [0, -1], [0, 1], [.8, -.8], [-.8, -.8], [.8, .8], [-.8, .8]];
  function veNhan() { if ($ben) $ben.style.opacity = Math.abs(dk.getAzimuthalAngle()) < .6 && cam.position.distanceTo(dk.target) > xa * .8 ? 1 : 0;
    const k = tiLe(), co = tt.all === 'nha' ? Math.max(11, Math.min(17, k * .4)) : tt.all ? Math.max(12, Math.min(15, k * .3)) : Math.max(12, Math.min(17, k * .42)), O = 24, o = new Map(), ds = [];
    const oCua = (a, b, c, d, f) => { for (let x = Math.floor(a / O); x <= Math.floor(c / O); x++) for (let y = Math.floor(b / O); y <= Math.floor(d / O); y++) if (f(x + ',' + y)) return true; return false; };
    const them = r => { oCua(...r, h => { (o.get(h) || o.set(h, []).get(h)).push(r); }); };
    const dung = (r, bo) => oCua(...r, h => (o.get(h) || []).some(q => q !== bo && q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]));
    for (const d of dem) { d.box = null; if (!thay(d)) { d.e.style.display = 'none'; continue; } tam.copy(d.p).project(cam); const x = (tam.x + 1) * W / 2, y = (1 - tam.y) * Hh / 2; if (x < -20 || y < -20 || x > W + 20 || y > Hh + 20) { d.e.style.display = 'none'; continue; } const on = d.n === tt.on, r = coCham(on) * k * 1.38, q = [x - r, y - r, x + r, y + r]; them(q); ds.push({ d, x, y, r, q, on }); }
    if (tt.all === true) {
      them([0, 0, W, 30]);
      them([0, Hh - 55, W, Hh]);
    }
    ds.sort((a, b) => b.on - a.on || uuTien(a.d.n) - uuTien(b.d.n));
    // Huyệt đôi được xếp cùng lúc: số đối xứng hai bên và luôn cùng độ cao.
    const nhom = new Map(); for (const k of ds) (nhom.get(k.d.n) || nhom.set(k.d.n, []).get(k.d.n)).push(k);
    for (const g of nhom.values()) { g.sort((a, b) => a.x - b.x); const doi = g.length === 2, on = g[0].on, f0 = on ? Math.max(20, co * 1.45) : co; let f = f0, w, h; const doCo = s => { f = f0 * s; w = String(window.SO(g[0].d.n)).length * f * .66 + 4; h = f + 4; }; doCo(1);
      const o4 = (t, a, b) => { const cx = t.x + a * (t.r + w / 2 + (on ? 3 : 1)), cy = t.y + b * (t.r + h / 2 + 1); return [cx, cy, [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]]; };
      const tim = () => { const thu = HUONG.map(([a, b]) => g.map((t, i) => o4(t, doi && !i ? -a : a, b))); if (doi) for (const [a, b] of HUONG) if (a) thu.push(g.map(t => o4(t, a, b)));
        return [thu.find(v => v.every((s, i) => s[2][0]>=0 && s[2][1]>=0 && s[2][2]<=W && s[2][3]<=Hh && !dung(s[2], g[i].q)) && !(doi && v[0][2][2] > v[1][2][0] && v[0][2][0] < v[1][2][2] && Math.abs(v[0][1] - v[1][1]) < h)), thu[0]]; };
      let [c, r0] = tim(); if (!c && !tt.all) for (const s of [.85, .7]) { doCo(on ? 1 : s); [c] = tim(); if (c) break; } if (!c && on) c = r0;
      g.forEach((t, i) => { const e = t.d.e; if (!c) { e.style.display = 'none'; return; } t.d.box = c[i][2]; them(t.d.box); e.style.display = ''; e.style.fontSize = f + 'px'; e.style.transform = `translate(${c[i][0].toFixed(1)}px,${c[i][1].toFixed(1)}px) translate(-50%,-50%)`; }); }
    const cv = Math.max(10.5, Math.min(17, k * .5)); for (const t of tenVung) { if ((t.b && !t.tren && cam.position.x * t.s < -4) || !(t.tren && ben > 0) && nh.copy(cam.position).sub(t.p).normalize().dot(t.v) < .12) { t.e.style.display = 'none'; continue; } t.e.style.display = ''; t.e.style.fontSize = cv + 'px'; tam.copy(t.p).project(cam); const x = (tam.x + 1) * W / 2, y = (1 - tam.y) * Hh / 2, w = t.e.offsetWidth, h = t.e.offsetHeight; let c = null; for (const [a, b] of [[0, 0], [0, .7], [0, -.7], [.5, 0], [-.5, 0], [0, 1.2], [0, -1.2]]) { const q = [x + a * w - w / 2, y + b * h - h / 2, x + a * w + w / 2, y + b * h + h / 2]; if (!dung(q)) { c = q; break; } } if (!c) { t.e.style.display = 'none'; continue; } them(c); t.e.style.transform = `translate(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px)`; }
    for (const k of tenTuyen) { if (!luoi.visible) { k.e.style.display = 'none'; continue; } if (nh.copy(k.p).normalize().dot(tam.copy(cam.position).sub(dk.target).normalize()) < .1) { k.e.style.display = 'none'; continue; } datNhan(k.e, k.p, 0); } }
  let firstPaint = false, last = 0;
  const hostFrame = window.frameElement;
  function lap(t) {
    requestAnimationFrame(lap);
    if (document.hidden || hostFrame?.inert) return;
    if (mobile && t-last < 30) return;
    if (bay) { let k = Math.min(1, (performance.now() - bay.t) / 750); k = k * k * (3 - 2 * k); const s = new THREE.Spherical(bay.s0.radius + (bay.s1.radius - bay.s0.radius) * k, bay.s0.phi + (bay.s1.phi - bay.s0.phi) * k, bay.s0.theta + bay.d * k); dk.target.lerpVectors(bay.a, bay.b, k); cam.position.setFromSpherical(s).add(dk.target); if (k >= 1) bay = null; ban = 1; }
    dk.update(); const dap = (tt.on >= 0 || dangLam) && !GIAM.matches; if (dangLam && dap) dtac.nhip((performance.now() - dtNhip) / 1000); if (!ban && !dap) return; datCham(t); if (ban) { cam.updateMatrixWorld(); theo.position.copy(cam.position).add(tam.set(0, 14, 0)); veNhan(); } r.render(sc, cam); firstPaint = true; last = t; ban = 0; }
  new ResizeObserver(co_).observe(san); co_(); xep(); requestAnimationFrame(lap);

  const api = {
    H, san, camera: cam, MAUV,
    dongTac(i) { if (i < 0 && !dtac) return; dtac ||= taoDongTac(sc); dangLam = dtac.dat(i); dtNhip = performance.now() - (dangLam?.kieu === 'mot' ? 0 : 0); if (dangLam) toi(new THREE.Vector3(...dangLam.cam).normalize(), .98, new THREE.Vector3(0, dangLam.y ?? 1.6, dangLam.cam[2] < 0 || Math.abs(dangLam.cam[0]) > .5 ? 1 : 3.4)); ban = 1; },
    vung(dh, chon = -1) { const cu = vung; vung = dh ? { dh, chon } : null; for (const l of lopVung) l.visible = !!dh; bui.visible = !dh?.hai; if (dh && (cu?.dh !== dh || cu.chon !== chon)) veVung(dh, chon); }, khiVung(f) { khiVung = f; },
    hien(ds, on = -1, canh = [], all = false) { tt = { ds, on, canh: new Set(canh), all }; xep(); },
    nhin(kieu, ty = 1) { if (kieu === 'tren') { ben = 1; return toi(new THREE.Vector3(.85, .8, .28), ty * 1.12, new THREE.Vector3(0, 5.5, 1.5)); } if (kieu === 'ben' || kieu === 'cheo') { ben = kieu === 'ben' ? 1 : 0; return toi(kieu === 'ben' ? new THREE.Vector3(1, .06, .16) : new THREE.Vector3(.85, .06, .8), ty * (kieu === 'ben' ? 1.12 : .95), kieu === 'ben' ? new THREE.Vector3(0, 3.5, 1.2) : new THREE.Vector3(1, 3.6, 3)); } ben = kieu === 'nghieng' ? -ben || 1 : 0; toi(kieu === 'nghieng' ? new THREE.Vector3(ben, .03, .2) : new THREE.Vector3(0, .02, 1), ty, kieu === 'nghieng' ? new THREE.Vector3(0, 2.4, 1) : vung ? new THREE.Vector3(0, .35, 3.4) : tt.all === 'nha' ? new THREE.Vector3(0, 1.9, 3.4) : tt.all || tt.ds.length > 1 ? new THREE.Vector3(0, 1.2, 3.4) : GOC); },
    toiHuyet(n, ben, ty = .62, keo = .55) { const c = cot(n, ben); if (!c.length) return; const cu = cam.position.clone().sub(dk.target).normalize(); const d = c.sort((a, b) => b.v.dot(cu) - a.v.dot(cu))[0]; const h = d.v.clone(); h.y *= .45; if (c.length > 1 && h.z > .55) h.x *= .25; toi(h.normalize(), ty, new THREE.Vector3(0, tt.ds.length > 1 ? .7 : 2.4, 3.4).lerp(new THREE.Vector3(c.length > 1 && d.v.z > .55 ? 0 : d.p.x, d.p.y, d.p.z), keo)); },
    luoi(b) { luoi.visible = b; ban = 1; }, khiCham(f) { khiCham = f; }, chinh(f) { chinhHuyet = f; r.domElement.style.cursor = f ? 'crosshair' : ''; },
    dat(n, p, v) { const h = H.get(n); h.goc ||= [h.p.clone(), h.v.clone()]; h.p.set(...p); h.v.set(...v); if (h.ben === 'G') { h.p.x = 0; h.v.x = 0; h.v.normalize(); } xep(); }, traLai(n) { const h = H.get(n); if (h.goc) { h.p.copy(h.goc[0]); h.v.copy(h.goc[1]); xep(); } }
  };
  return api;
}
