import {project} from './scan_geometry.js';

const clamp=(v,max)=>Math.max(-max,Math.min(v,max));

// Texture the measured surface with the matching, unmirrored camera frame.
function surface(indices) {
  const layer=document.createElement('canvas');
  const gl=layer.getContext('webgl',{alpha:true,antialias:true});
  if(!gl)return null;
  const program=gl.createProgram();
  function shader(type,source){
    const obj=gl.createShader(type);
    gl.shaderSource(obj,source);
    gl.compileShader(obj);
    gl.attachShader(program,obj);
    gl.deleteShader(obj);
  }
  shader(gl.VERTEX_SHADER,'attribute vec3 pos;attribute vec2 uv;varying vec2 st;void main(){st=uv;gl_Position=vec4(pos,1.0);}');
  shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec2 st;uniform sampler2D photo;void main(){gl_FragColor=texture2D(photo,st);}');
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  for(const [name,size,offset] of [['pos',3,0],['uv',2,12]]){
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,offset);
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  let last;
  return {
    draw(ctx,frame,points){
      const {width,height}=ctx.canvas;
      if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      if(last!==frame){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame.image);
        last=frame;
      }
      const data=points.flatMap(({x,y,z},i)=>[2*x/width-1,1-2*y/height,z,frame.points[i].x,frame.points[i].y]);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      ctx.drawImage(layer,0,0);
    },
    close(){gl.getExtension('WEBGL_lose_context')?.loseContext()}
  };
}

export function viewer(canvas,controls,indices,atlas,onVisible,onAngle){
  const ctx=canvas.getContext('2d'),mesh=indices&&surface(indices);
  const pointers=new Map();
  let frame,code,zoom=1,yaw=0,pitch=0,dx=0,dy=0,request=0;
  const [minus,reset,plus]=controls.children;
  function draw(){
    request=0;
    if(!frame)return;
    const ratio=Math.min(devicePixelRatio,2);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(!w||!h)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.clearRect(0,0,w,h);
    const {image,points}=frame;
    const scale=Math.min(w/image.width,h/image.height)*zoom;
    const center=points[168];
    const cx=w/2+dx*ratio,cy=h/2+dy*ratio;
    const cos=Math.cos(yaw),sin=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const rotated=points.map(p=>{
      const x=p.x-center.x,y=(p.y-center.y)*image.height/image.width,z=(p.z??0)-(center.z??0);
      const depth=sin*x+cos*z;
      return {x:cx+(cos*x-sin*z)*image.width*scale,
        y:cy+(cp*y-sp*depth)*image.width*scale,z:sp*y+cp*depth};
    });
    if(mesh&&(yaw||pitch))mesh.draw(ctx,frame,rotated);
    else ctx.drawImage(image,cx-center.x*image.width*scale,cy-center.y*image.height*scale,image.width*scale,image.height*scale);
    const dots=[];
    for(const entry of atlas){
      if(code&&entry[0]!==code)continue;
      if(!project(points,entry))continue;
      const dot=project(rotated,entry);
      if(dot)dots.push(dot);
    }
    ctx.strokeStyle='#062d2a';ctx.fillStyle=code?'#ffbd28':'#74ffd1';ctx.lineWidth=ratio;
    for(const {x,y} of dots){
      ctx.beginPath();ctx.arc(x,y,(code?5:2)*ratio,0,2*Math.PI);ctx.fill();ctx.stroke();
    }
    // One shared label for a bilateral pair, even when the dots nearly touch.
    const visible=dots.filter(p=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h);
    if(code&&visible.length){
      const x=visible.reduce((s,p)=>s+p.x,0)/visible.length;
      const y=Math.min(...visible.map(p=>p.y))-10*ratio;
      ctx.font='bold '+15*ratio+'px system-ui';ctx.textAlign='center';ctx.lineWidth=3*ratio;
      ctx.strokeText(code,x,y);ctx.fillText(code,x,y);
    }
    reset.textContent='↺ '+zoom.toFixed(1)+'×';
    onVisible(dots.length);
  }
  function paint(){request ||= requestAnimationFrame(draw)}
  function home(){zoom=1;dx=dy=yaw=pitch=0;paint()}
  function resize(factor,x=0,y=0){
    const next=Math.max(1,Math.min(6,zoom*factor));
    dx=x+(dx-x)*next/zoom;dy=y+(dy-y)*next/zoom;
    zoom=next;
    if(zoom===1)dx=dy=0;
    paint();
  }
  minus.onclick=()=>resize(1/1.3);
  plus.onclick=()=>resize(1.3);
  reset.onclick=home;
  canvas.onwheel=e=>{
    e.preventDefault();
    resize(Math.exp(-e.deltaY*.002),e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2);
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  };
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    pointers.set(e.pointerId,e);
    const x=e.clientX-prev.clientX,y=e.clientY-prev.clientY;
    if(pointers.size===2){
      const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
      const distance=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
      const rect=canvas.getBoundingClientRect();
      resize(distance(e)/Math.max(1,distance(prev)),(prev.clientX+other.clientX-rect.width)/2-rect.left,(prev.clientY+other.clientY-rect.height)/2-rect.top);
      dx+=x/2;dy+=y/2;
    }else if(e.shiftKey||!mesh&&zoom>1){dx+=x;dy+=y}
    else if(mesh){
      yaw=clamp(yaw+x*.007,.78);pitch=clamp(pitch+y*.007,.48);
    }else if(Math.max(Math.abs(x),Math.abs(y))>4){
      onAngle(Math.abs(x)>Math.abs(y)?(x>0?1:2):(y>0?4:3));
      pointers.clear();
    }
    dx=clamp(dx,canvas.clientWidth*zoom*.48);dy=clamp(dy,canvas.clientHeight*zoom*.48);
    paint();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  const observer=new ResizeObserver(paint);
  observer.observe(canvas);
  return {
    show(next,filter){
      if(frame!==next)home();
      frame=next;code=filter;paint();
    },
    close(){observer.disconnect();cancelAnimationFrame(request);mesh?.close()}
  };
}
