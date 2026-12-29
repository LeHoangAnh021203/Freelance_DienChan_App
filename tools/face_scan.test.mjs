import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pose,ready,project} from '../mobile/web/scan_geometry.js';

const atlas=JSON.parse(fs.readFileSync('mobile/web/scan_atlas.json'));
const face=fs.readFileSync('mobile/assets/models/canonical_face_model.obj','utf8')
  .split('\n').filter(s=>s.startsWith('v ')).map(line=>{
    const [,x,y]=line.split(' ');
    return {x:.5+x/32,y:.5-y/32};
  });
const sample=(yaw,pitch,faces=[face])=>pose({
  faceLandmarks:faces,
  facialTransformationMatrixes:[{data:[1,0,0,0,0,1,0,0,Math.tan(yaw*Math.PI/180),Math.tan(pitch*Math.PI/180),1,0,0,0,0,1]}]
});
test('Reject missing, multiple and off-center faces',()=>{
  assert.equal(sample(0,0,[]).error,'missing');
  assert.equal(sample(0,0,[face,face]).error,'multiple');
  assert.equal(sample(0,0,[face.map(p=>({...p,x:p.x+.2}))]).error,'center');
});
test('Require the requested angle and direction relative to front',()=>{
  const views=[[0,0],[30,0],[-30,0],[0,18],[0,-18]].map(([y,p])=>sample(y,p));
  views.forEach((p,i)=>views.forEach((_,j)=>assert.equal(ready(j,p,views[0]),i===j)));
});
test('Each projected point follows its own image landmarks and hides on reversed triangles',()=>{
  const moved=face.map(({x,y})=>({x:x+.01,y}));
  const reversed=face.map(({x,y})=>({x:1-x,y}));
  assert.ok(atlas.length>200);
  for(const item of atlas){
    const dot=project(face,item);
    assert.ok(dot && dot.x>0&&dot.x<1&&dot.y>0&&dot.y<1,item[0]);
    assert.ok(Math.abs(project(moved,item).x-dot.x-.01)<1e-6);
    assert.equal(project(reversed,item),null);
  }
});
