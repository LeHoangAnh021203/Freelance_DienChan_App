// MediaPipe outputs column-major transforms. Use the face normal, not
// screen-space nose displacement, which also changes with camera distance.
export function pose(detection) {
  const faces = detection.faceLandmarks;
  if (!faces?.length) return {error:'missing'};
  if (faces.length !== 1) return {error:'multiple'};
  const points = faces[0], m = detection.facialTransformationMatrixes?.[0]?.data;
  if (points.length < 468 || m?.length !== 16 || !m.every(Number.isFinite)) return {error:'missing'};
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  const x=(l+r)/2,y=(t+b)/2;
  if (b-t<.35 || r-l<.19) return {error:'near'};
  if (b-t>.88 || r-l>.9) return {error:'far'};
  if (Math.min(l,t,1-r,1-b)<.02 || Math.abs(x-.5)>.14 || Math.abs(y-.5)>.14) return {error:'center'};
  const deg = 180/Math.PI;
  if (Math.abs(Math.atan2(m[1],m[0])*deg)>12) return {error:'tilt'};
  return {points,x,y,yaw:Math.atan2(m[8],m[10])*deg,pitch:Math.atan2(m[9],m[10])*deg};
}

export function ready(step,p,front) {
  if (p.error) return false;
  if (!step) return Math.abs(p.yaw)<9 && Math.abs(p.pitch)<12;
  const y=p.yaw-front.yaw, v=p.pitch-front.pitch;
  // A turn to the user's left moves the nose right in the raw camera frame.
  if (step<=2) return Math.abs(v)<13 && (step===1?y:-y)>=22 && Math.abs(y)<=49;
  return Math.abs(y)<12 && (step===3?v:-v)>=13 && Math.abs(v)<=32;
}

export function project(points,[code,ids,weights]) {
  const [a,b,c]=ids.map(i=>points[i]);
  // The image Y axis points down. Cull triangles facing away from the camera.
  if ((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>=-1e-7) return null;
  const avg=k=>ids.reduce((s,id,i)=>s+weights[i]*points[id][k],0);
  return {code,x:avg('x'),y:avg('y')};
}
