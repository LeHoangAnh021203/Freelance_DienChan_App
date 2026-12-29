// Offline correspondence between the two reference meshes. Only map points
// inside the visible facial surface. No extrapolation to ears or scalp.
const fs = require('node:fs');
global.window = global;
require('../web-3d/huyet.js');
require('../web-3d/du-lieu.js');
const mesh = fs.readFileSync('mobile/assets/models/canonical_face_model.obj','utf8').split('\n');
const vertices = mesh.filter(s=>s.startsWith('v ')).map(s=>s.split(' ').slice(1).map(Number));
const triangles = mesh.filter(s=>s.startsWith('f ')).map(s=>s.split(' ').slice(1).map(v=>Number(v.split('/')[0])-1));
// Midline correspondences: chin, chin crease, lips, nose base, bridge,
// brow and forehead. These are approximate registration anchors.
const anchors = [[-7.1,152],[-5.1,200],[-3.52,61],[-.851,2],[1.1,5],[4.05,168],[5.92,9],[8.45,151],[10.6,10]];
function project(x,y) {
  const i = anchors.findIndex(([level])=>level>=y);
  if(i<1) return;
  const [lo,a]=anchors[i-1], [hi,b]=anchors[i];
  const py=vertices[a][1]+(y-lo)/(hi-lo)*(vertices[b][1]-vertices[a][1]);
  const px=x*(y<0 ? .94 : 1);
  let best,depth=-Infinity;
  for(const ids of triangles){
    const [A,B,C]=ids.map(id=>vertices[id]);
    const cross=(P,Q,R)=>(Q[0]-P[0])*(R[1]-P[1])-(Q[1]-P[1])*(R[0]-P[0]);
    const area=cross(A,B,C);
    if(area<=1e-7) continue;
    const u=cross([px,py],B,C)/area, v=cross(A,[px,py],C)/area,w=1-u-v;
    if(Math.min(u,v,w)<-1e-6) continue;
    const z=u*A[2]+v*B[2]+w*C[2];
    if(z>depth){depth=z;best=[ids,[u,v,w].map(t=>+t.toFixed(6))]}
  }
  return best;
}
const atlas=[];
for(const [id,side,,,precision,x,y,z,,,nz] of HUYET){
  if(z<4 || nz<=0) continue;
  const signs=side==='G'||Math.abs(x)<.02?[0]:side==='P'?[-1]:side==='T'?[1]:[-1,1];
  for(const sign of signs){
    const hit=project(Math.abs(x)*sign,y);
    if(hit) atlas.push([String(SO(id)),...hit]);
  }
}
console.log(new Set(atlas.map(p=>p[0])).size,'mapped codes');
fs.writeFileSync('mobile/web/scan_atlas.json',JSON.stringify(atlas));

// MediaPipe canonical mesh topology, Apache 2.0 (mobile/assets/models/MEDIAPIPE_LICENSE).
fs.writeFileSync('mobile/web/scan_faces.json',JSON.stringify(triangles.flat()));
