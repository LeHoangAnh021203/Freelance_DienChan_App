// Mô phỏng động tác xoa mặt: hai bàn tay ôm theo mặt, đi theo đường của từng động tác.
import * as THREE from 'three';
const D = Math.PI / 180, giai = (s, K) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new K(a.buffer); };
const TL = .8; // cỡ bàn tay so với mặt
// Mốc khóa cho TAY PHẢI người bệnh (bên trái màn hình): [góc quanh đầu, cao, hướng ngón tay, nhấc khỏi da]. Hướng 0 là ngón chỉ lên, 90 là chỉ sang trái người bệnh.
// g: điểm trên tay đi theo đường (dọc bàn tay). ng: nghiêng lòng bàn tay khỏi da. kieu: vong = khép kín, qua = tới lui, mot = một chiều rồi nhấc tay.
const DT = [
  { tay: 'mo', g: -.5, kieu: 'vong', gio: 5, k: [[-20, 3.2, 12, 3.4], [-20, 3.2, 12, .5], [-20, 3.2, 12, .1], [-20, 3.2, 12, .1], [-20, 3.2, 12, .5]], doi: 1, duong: 0, cam: [0, .03, 1] },
  { tay: 'mo', g: 12, ng: .2, kieu: 'vong', gio: 5, k: [[-5, -1, 16, .1], [-7, 3, 16, .1], [-9, 6, 16, .1], [-19, 6.9, 14, .1], [-31, 5.4, 10, .1], [-29, 2.5, 10, .1], [-17, 1.4, 14, .1], [-9, 1.4, 16, .1]], doi: 1, cam: [0, .03, 1] },
  { tay: 'mo', g: 1, kieu: 'vong', gio: 3.6, k: [[-20, -4.2, 14, .1], [-34, -1, 8, .1], [-37, 3, 4, .1], [-32, 7, 10, .1], [-20, 8.6, 18, .1], [-17, 5, 18, .1], [-19, 1, 16, .1]], doi: 1, cam: [0, .03, 1] },
  { tay: 'mo', g: 4, kieu: 'qua', gio: 1.6, k: [[-13, -3.3, 90, .1], [13, -3.3, 90, .1]], cam: [0, .03, 1] },
  { tay: 'ba', g: 12, ng: .24, kieu: 'qua', gio: 3.4, k: [[0, -1.3, 0, .1], [0, 3, 0, .1], [0, 6.5, 0, .1], [0, 10.2, 0, .1]], cam: [0, .03, 1] },
  { tay: 'mo', g: 4, kieu: 'qua', gio: 2, k: [[-18, 8.2, 90, .1], [18, 8.2, 90, .1]], cam: [0, .03, 1] },
  { tay: 'v', g: 5.6, ng: .05, kieu: 'qua', gio: 1.8, k: [[-96, -2.6, 0, .1], [-96, 3, 0, .1]], doi: 1, cam: [-1, .05, .62] },
  { tay: 'mo', g: 3, kieu: 'mot', gio: 4.4, k: [[-6, -7.6, 70, .1], [-4, -10, 74, .1], [0, -12.6, 78, .1]], phien: 1, cam: [-.35, -.12, 1], y: -4 },
  { tay: 'mo', g: 4, kieu: 'qua', gio: 2, k: [[-150, -5, -90, .2], [-205, -5, -90, .2]], cam: [-.55, .02, -1], y: -1 },
  { tay: 'mo', g: 12, ng: .16, kieu: 'mot', gio: 4, cau: [[-2.6, 10, 9], [-3.2, 14, 3], [-3.6, 12.5, -5], [-3.4, 6, -9], [-3, 0, -8.5]], doi: 1, cam: [-.9, .75, .75], y: 5 },
  { tay: 'mo', g: -.5, kieu: 'vong', gio: .9, k: [[-98, 1, -84, .1], [-98, 1, -84, .1]], doi: 1, go: 1, duong: 0, cam: [-1, .1, -.75] },
  { luoi: 1, gio: 4, k: [[19, -3.4], [13, -1.9], [0, -1.6], [-13, -1.9], [-19, -3.4], [-13, -5], [0, -5.4], [13, -5]], kieu: 'vong', cam: [0, .03, 1] }
];
export function taoDongTac(cha) {
  const { tay, tru, cau } = window.TAY, rT = Float32Array.from(giai(tru.r, Uint16Array), v => v / 2000), rC = Float32Array.from(giai(cau.r, Uint16Array), v => v / 2000);
  const mauM = (R, nx, ny, a, b) => { a = ((a / (Math.PI * 2)) % 1 + 1) % 1 * nx; b = Math.max(0, Math.min(ny - 1.001, b)); const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, q = (x, y) => R[(x % nx) * ny + y]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  const RT = (t, y) => mauM(rT, tru.nt, tru.ny, t, (y - tru.y0) / (tru.y1 - tru.y0) * (tru.ny - 1)), RC = (t, p) => mauM(rC, cau.nt, cau.np, t, (p / Math.PI + .5) * (cau.np - 1));
  const khuon = {}; for (const [k, h] of Object.entries(tay)) khuon[k] = { p: Float32Array.from(giai(h.p, Int16Array), v => v / 1500), i: giai(h.i, Uint16Array), m: giai(h.m, Uint8Array) };
  const vl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .58, sheen: .25, sheenColor: new THREE.Color(0xffb59a), sheenRoughness: .5, envMapIntensity: .45, transparent: true });
  const nhom = new THREE.Group(); cha.add(nhom); nhom.visible = false;
  const vang = new THREE.MeshBasicMaterial({ color: 0xffc24b, transparent: true, opacity: .95, toneMapped: false });
  let dt = null, ds = [], phu = [];
  const C = new THREE.Vector3(...cau.c), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const tren = (t, y, w) => { const r = RT(t, y) + w; return [Math.sin(t) * r, y, 1 + Math.cos(t) * r]; };
  function taoTay(k, guong) { const K = khuon[k], n = K.p.length / 3, g = new THREE.BufferGeometry(), c = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const v = K.p[3 * i + 1], mo = K.m[i] / 255, d = Math.min(1, Math.max(0, (v + 9.4) / 4.6)); c[4 * i] = .60 + .16 * mo; c[4 * i + 1] = .335 + .14 * mo; c[4 * i + 2] = .215 + .15 * mo; c[4 * i + 3] = d * d * .95; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const id = K.i.slice(); if (guong) for (let i = 0; i < id.length; i += 3) { const q = id[i]; id[i] = id[i + 1]; id[i + 1] = q; } g.setIndex(new THREE.BufferAttribute(id, 1));
    const m = new THREE.Mesh(g, vl); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 6; nhom.add(m); return { K, g, m, s: guong ? -1 : 1 }; }
  const noi = (ks, f, kin) => { const n = ks.length, x = kin ? f * n : f * (n - 1), i = Math.min(Math.floor(x), kin ? n - 1 : Math.max(0, n - 2)), u = x - i, a = q => ks[kin ? (q + n) % n : Math.max(0, Math.min(n - 1, q))], [p0, p1, p2, p3] = [a(i - 1), a(i), a(i + 1), a(i + 2)]; return p1.map((_, j) => .5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u * u * u)); };
  // vị trí theo thời gian: trả về [mốc, nhấc thêm]
  function luc(d, t) { const f = (t / d.gio) % 1, ks = d.cau || d.k; if (d.kieu === 'vong') return [noi(ks, f, true), 0]; if (d.kieu === 'qua') return [noi(ks, .5 - .5 * Math.cos(f * Math.PI * 2), false), 0];
    if (f < .68) { const u = f / .68; return [noi(ks, u * u * (3 - 2 * u), false), 0]; } const u = (f - .68) / .32, s = u * u * (3 - 2 * u); return [noi(ks, 1 - s, false), Math.sin(u * Math.PI) * 4.2]; }
  const e1 = v3(), e2 = v3(), d0 = v3(), q3 = v3(), P = [0, 0, 0];
  function uon(h, d, t) { const { K, g, s } = h, ar = g.attributes.position.array, n = K.p.length / 3, [k, nhac] = luc(d, t), G = d.g || 0, ng = d.ng || 0, go = d.go ? Math.max(0, Math.sin(t / d.gio * Math.PI * 2)) * 1.5 : 0;
    let t0, y0, ca, sa, ro, w0 = nhac;
    if (d.cau) { const f2 = luc(d, t + .06)[0], f1 = luc(d, t - .06)[0]; d0.set(k[0] * s, k[1], k[2]).sub(C).normalize(); e1.set((f2[0] - f1[0]) * s, f2[1] - f1[1], f2[2] - f1[2]); if (nhac > 0) e1.negate(); e1.addScaledVector(d0, -e1.dot(d0)).normalize(); e2.crossVectors(e1, d0); ro = RC(Math.atan2(d0.x, d0.z), Math.asin(d0.y)); }
    else { t0 = k[0] * D * s; y0 = k[1]; const a = k[2] * D * s; ca = Math.cos(a); sa = Math.sin(a); w0 += k[3]; ro = Math.max(5, Math.min(10, RT(t0, y0))); }
    for (let i = 0; i < n; i++) { const u = K.p[3 * i] * TL * s, vv = K.p[3 * i + 1], v = (vv - G) * TL; let w = K.p[3 * i + 2] * TL + 1.02 + w0; if (ng) w += Math.max(0, G - vv) * ng * TL; if (go && vv > 4) w += go * (vv - 4) / 9; const co = vv < -4 ? (-4 - vv) * .22 : 0; w += co;
      if (d.cau) { const L = Math.hypot(u, v), a = L / ro, sn = L > 1e-4 ? Math.sin(a) / L : 0; q3.copy(d0).multiplyScalar(Math.cos(a)).addScaledVector(e1, v * sn).addScaledVector(e2, u * sn); const r = RC(Math.atan2(q3.x, q3.z), Math.asin(Math.max(-1, Math.min(1, q3.y)))) + w; ar[3 * i] = C.x + q3.x * r; ar[3 * i + 1] = C.y + q3.y * r; ar[3 * i + 2] = C.z + q3.z * r; }
      else { const U = u * ca + v * sa, Vv = -u * sa + v * ca, th = t0 + U / ro, y = y0 + Vv, r = RT(th, y) + w; ar[3 * i] = Math.sin(th) * r; ar[3 * i + 1] = y; ar[3 * i + 2] = 1 + Math.cos(th) * r; } }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
  function veDuong(d, s) { const ks = d.cau || d.k, kin = d.kieu === 'vong', N = 60, ds = []; for (let i = 0; i <= N; i++) { const k = noi(ks, Math.min(i / N, .9999), kin); if (d.cau) { q3.set(k[0] * s, k[1], k[2]).sub(C).normalize(); const r = RC(Math.atan2(q3.x, q3.z), Math.asin(q3.y)) + .25; ds.push(C.clone().addScaledVector(q3, r)); } else ds.push(v3(...tren(k[0] * D * s, k[1], .22))); }
    const cv = new THREE.CatmullRomCurve3(ds, false), o = new THREE.Mesh(new THREE.TubeGeometry(cv, 90, .1, 8), vang); phu.push(o); nhom.add(o);
    for (const [f, dau] of kin ? [[.2, 1], [.7, 1]] : d.kieu === 'mot' ? [[.98, 1]] : [[.98, 1], [.02, -1]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.34, .85, 14), vang); c.position.copy(cv.getPointAt(f)); c.quaternion.setFromUnitVectors(v3(0, 1, 0), cv.getTangentAt(f).multiplyScalar(dau)); phu.push(c); nhom.add(c); } }
  return { ds: DT,
    dat(i) { for (const h of ds) { nhom.remove(h.m); h.g.dispose(); } for (const o of phu) { nhom.remove(o); o.geometry.dispose(); } ds = []; phu = []; dt = i >= 0 ? DT[i] : null; nhom.visible = !!dt; if (!dt) return null;
      if (dt.duong !== 0) for (const s of dt.doi ? [1, -1] : [1]) veDuong(dt, s);
      if (dt.luoi) { const b = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 18), new THREE.MeshStandardMaterial({ color: 0xe2566b, roughness: .35 })); phu.push(b); nhom.add(b); dt.bi = b; } else ds = (dt.doi || dt.phien ? [false, true] : [false]).map(g => taoTay(dt.tay, g));
      this.nhip(dt.kieu === 'mot' ? dt.gio * .3 : 0); return dt; },
    nhip(t) { if (!dt) return; if (dt.luoi) { const k = luc(dt, t)[0]; dt.bi.position.set(...tren(k[0] * D, k[1], .15)); return; } ds.forEach((h, i) => { if (dt.phien) { const n = Math.floor(t / dt.gio) % 2; h.m.visible = n === i; if (!h.m.visible) return; } uon(h, dt, t); }); } };
}
