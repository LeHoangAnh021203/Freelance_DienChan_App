import {viewer} from './scan_view.js';
import {pose,ready} from './scan_geometry.js';

export function scan(en) {
  if(document.querySelector('#faceScan')) return;
  const tr=(vi,eng)=>en?eng:vi;
  const names=en?['Front','Left','Right','Up','Down']:['Thẳng','Trái','Phải','Lên','Xuống'];
  const prompts=en?['Look straight ahead','Turn to your left','Turn to your right','Raise your chin slightly','Lower your chin slightly']:
    ['Nhìn thẳng','Quay mặt sang trái','Quay mặt sang phải','Hơi ngẩng mặt lên','Hơi cúi mặt xuống'];
  const errors={
    near:tr('Lại gần hơn','Move closer'),far:tr('Lùi ra một chút','Move back slightly'),
    missing:tr('Đưa mặt vào khung','Move your face into view'),multiple:tr('Chỉ một người trong khung','Only one face at a time'),
    center:tr('Đưa mặt vào giữa','Center your face'),tilt:tr('Giữ đầu không nghiêng','Keep your head level')
  };
  const dialog=document.createElement('dialog');
  dialog.id='faceScan';
  dialog.innerHTML=`<style>
  #faceScan{background:#072d2c;color:white;border:0;padding:0;width:min(100%,540px);height:100dvh;max-width:100%;max-height:100%;font:16px system-ui;text-align:center;overscroll-behavior:contain}
  #faceScan::backdrop{background:#051c1d}
  #faceScan [hidden]{display:none!important}
  #faceScan main{display:flex;flex-direction:column;gap:12px;height:100%;box-sizing:border-box;padding: max(14px,env(safe-area-inset-top)) 14px max(16px,env(safe-area-inset-bottom))}
  #faceScan header,#faceScan nav{display:flex;align-items:center;justify-content:space-between;gap:4px}
  #faceScan button,#faceScan input{border:0;border-radius:15px;padding:10px 8px;min-height:44px;font:600 15px system-ui;color:inherit;background:#174b48;cursor:pointer}
  #faceScan button.active{color:#043832;background:#7ce5bf}
  #faceScan nav button{flex:1;padding:6px 2px;font-size:14px}
  #faceScan input{box-sizing:border-box;width:100%;background:white;color:#123430;text-align:center}
  #faceScan section{position:relative;flex:1;min-height:160px;background:#041e1d;border-radius:24px;overflow:hidden}
  #faceScan video,#faceScan canvas{width:100%;height:100%;object-fit:contain;position:absolute;inset:0}
  #faceScan canvas{touch-action:none;cursor:grab}
  #faceScan canvas:active{cursor:grabbing}
  #faceScan footer{display:flex;gap:4px;position:absolute;bottom:5px;left:50%;transform:translateX(-50%)}
  #faceScan footer button{min-width:44px;white-space:nowrap;background:#073832df}
  #faceScan video{transform:scaleX(-1)}
  #faceScan article{position:absolute;inset:0;margin:auto;width:0;height:0;border-radius:50%;box-shadow:0 0 0 100vmax #031d1c85;pointer-events:none}
  #faceScan progress{position:absolute;clip-path:inset(50%);width:1px;height:1px}
  #faceScan article svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  #faceScan article path{fill:none;stroke:#ffffff85;stroke-width:4;stroke-linecap:round}
  #faceScan article path:last-child{stroke:#74f1c4;stroke-dasharray:100 100;stroke-dashoffset:var(--start,100);transition:stroke-dashoffset .16s ease-out}
  #faceScan article.holding path:last-child{stroke-dashoffset:var(--target);transition:stroke-dashoffset var(--duration) linear}
  #faceScan article i{position:absolute;inset:0;border-radius:50%;overflow:hidden;opacity:0;transition:opacity .12s}
  #faceScan article.holding i{opacity:1}
  #faceScan article i:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 75%,#59ffce38 99%,#beffeb 100%);transform:translateY(-100%)}
  #faceScan article.holding i:after{animation:faceSweep var(--duration) linear both}
  @keyframes faceSweep{to{transform:translateY(0)}}
  #faceScan output{min-height:2.5em;display:grid;place-items:center}
  #faceScan article span{box-sizing:border-box;position:absolute;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;top:calc(50% - 20px);left:calc(50% - 20px);font:bold 28px system-ui;background:#053730e8;color:#aeffe2;border:1px solid #83f9d0}
  #faceScan article span:empty{display:none}
  #faceScan article[data-step="1"] span{left:6px}
  #faceScan article[data-step="2"] span{left:calc(100% - 46px)}
  #faceScan article[data-step="3"] span{top:6px}
  #faceScan article[data-step="4"] span{top:calc(100% - 46px)}
  #faceScan article.done span{color:#053730;background:#7ce5bf;animation:scanMark .24s ease-out}
  @keyframes scanMark{from{transform:scale(.65);opacity:.3}to{transform:scale(1);opacity:1}}
  @media(prefers-reduced-motion:reduce){#faceScan article i:after{display:none}#faceScan article.done span{animation:none}#faceScan article path:last-child{transition:none!important;stroke-dashoffset:var(--start,100)!important}}
  #faceScan small{color:#bddbd7}
  #faceScan h2{font-size:21px;margin:0}
  </style><main>
  <header><b>${tr('Quét khuôn mặt','Face scan')}</b><button id="closeScan">${tr('Đóng','Close')} ×</button></header>
  <h2 aria-live="polite"></h2><progress max="5" value="0"></progress>
  <section><video autoplay playsinline muted></video><article aria-hidden="true"><i></i>
    <svg><path pathLength="100"/><path pathLength="100"/></svg>
    <span></span></article><canvas hidden></canvas>
  <footer hidden><button aria-label="${tr('Thu nhỏ','Zoom out')}">−</button><button aria-label="${tr('Đặt lại','Reset')}">↺ 1×</button><button aria-label="${tr('Phóng to','Zoom in')}">+</button></footer></section>
  <nav hidden></nav><input hidden maxlength="5" placeholder="${tr('Nhập số huyệt • để trống để xem tất cả','Enter point number • blank for all')}">
  <output></output><small></small><button id="again" hidden></button>
  </main>`;
  document.body.append(dialog);
  dialog.showModal();
  const $=s=>dialog.querySelector(s);
  const video=$('video'),canvas=$('canvas'),title=$('h2'),note=$('output'),again=$('#again'),input=$('input');
  const frames=[];
  let stream,timer,atlas,indices,view,current=0;
  // Size the oval against the visible video, including letterboxing.
  const guide=$('article');
  const holdMs=650;
  guide.style.setProperty('--duration',holdMs+'ms');
  function feedback(step,hold=0,state='waiting',hint=''){
    const completed=step+hold;
    $('progress').value=completed;
    // Let the browser animate between detections. Only a confirmed view
    // fills the last part of its arc, even on a slow camera.
    if(guide.className!==state || guide.dataset.step!==String(step) || (state==='holding' && hold===0)){
      const start=100-20*step;
      guide.style.setProperty('--start',state==='done'?start-20:start);
      guide.style.setProperty('--target',start-19);
      if(state==='holding' && guide.className==='holding'){
        for(const animation of guide.querySelector('i').getAnimations({subtree:true}))animation.cancel();
        guide.className='waiting';
        void guide.offsetWidth;
      }
      guide.className=state;
      guide.dataset.step=state==='done'?0:step;
    }
    const badge=guide.querySelector('span');
    const label=state==='done'?'✓':hint;
    if(badge.textContent!==label)badge.textContent=label;
  }
  function fitGuide(){
    if(!video.videoWidth || !video.videoHeight) return;
    const scale=Math.min(video.clientWidth/video.videoWidth,video.clientHeight/video.videoHeight);
    // Draw both strokes on the same ellipse in CSS pixels, starting at 12 o’clock.
    const ry=Math.round(Math.min(.73*video.videoHeight,.84*video.videoWidth/.74)*scale/2);
    const rx=Math.round(.74*ry);
    guide.style.width=2*rx+'px';
    guide.style.height=2*ry+'px';
    const arc=`A ${rx} ${ry} 0 0 1 ${rx}`;
    for(const path of guide.querySelectorAll('path')){
      path.setAttribute('d',`M ${rx} 0 ${arc} ${2*ry} ${arc} 0 Z`);
    }
  }
  const observer=new ResizeObserver(fitGuide);
  observer.observe(video);
  video.onresize=fitGuide;
  const dismiss=()=>dialog.close();
  window.addEventListener('pagehide',dismiss);
  function stop(){
    clearTimeout(timer);
    observer.disconnect();
    video.onresize=null;
    window.removeEventListener('pagehide',dismiss);
    stream?.getTracks().forEach(t=>t.stop());
    video.srcObject=null;
  }
  $('#closeScan').onclick=()=>dialog.close();
  dialog.onclose=()=>{view?.close();stop();frames.length=0;dialog.remove()};
  again.onclick=()=>{dialog.close();dialog.remove();scan(en)};
  function show(index){
    current=index;
    const frame=frames[index];
    [...$('nav').children].forEach((el,i)=>el.classList.toggle('active',index===i));
    const code=input.value.trim().toUpperCase();
    title.textContent=names[index]+(code?' · '+tr('Huyệt ','Point ')+code:'');
    view.show(frame,code);
  }
  function visibility(count){
    note.textContent=count?tr('Vị trí ước tính, chỉ để tham khảo.','Estimated positions for reference only.'):
      tr('Không có điểm ở góc này. Thử góc khác hoặc kiểm tra mã.','No point in this view. Change angle or check the code.');
  }
  function review(){
    stop();
    video.hidden=$('article').hidden=$('progress').hidden=true;
    canvas.hidden=$('nav').hidden=input.hidden=again.hidden=false;
    again.textContent=tr('Quét lại','Scan again');
    $('small').textContent=tr('Kéo để xoay · Chụm hai ngón để thu phóng · Kéo hai ngón để di chuyển','Drag to rotate · Pinch to zoom · Two fingers to pan');
    names.forEach((name,i)=>{
      const button=document.createElement('button');
      button.textContent=name;button.onclick=()=>show(i);$('nav').append(button);
    });
    input.oninput=()=>show(current);
    $('footer').hidden=false;
    view=viewer(canvas,$('footer'),indices,atlas,visibility,show);
    show(0);
  }
  function fail(error){
    stop();
    if(!dialog.open)return;
    feedback(frames.length);
    title.textContent=tr('Chưa thể quét','Scan unavailable');
    note.textContent=error.name==='NotAllowedError'?tr('Hãy cấp quyền camera.','Allow camera access.'):
      tr('Kiểm tra camera và kết nối để tải mô hình.','Check your camera and network to load the model.');
    again.hidden=false;again.textContent=tr('Thử lại','Retry');
  }
  async function start(){
    title.textContent=tr('Đang khởi động camera…','Starting camera…');
    $('small').textContent=tr('Giữ máy ngang mắt, đủ sáng. Ảnh chỉ nằm trong phiên quét này.','Hold at eye level in good light. Photos stay in this session.');
    video.muted=true;
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
    if(!dialog.open)return stop();
    video.srcObject=stream;
    await video.play();
    if(!dialog.open)return stop();
    fitGuide();
    stream.getVideoTracks()[0].onended=()=>{if(dialog.open && frames.length<5)fail(Error('Camera stopped'))};
    title.textContent=tr('Đang tải mô hình…','Loading face model…');
    const [model,data,faces]=await Promise.all([import('./face_landmarker.js').then(m=>m.getLandmarker()),fetch('scan_atlas.json').then(r=>r.json()),fetch('scan_faces.json').then(r=>r.json()).catch(()=>null)]);
    if(!dialog.open)return stop();
    atlas=data;indices=faces;
    const image=document.createElement('canvas'),ctx=image.getContext('2d');
    let base=null,since=0,lastTime=-1,previous=0,samples=0;
    function tick(){
      if(!dialog.open)return;
      if(document.hidden||video.currentTime===lastTime){
        if(document.hidden||performance.now()-previous>550){
          base=null;feedback(frames.length);
        }
        timer=setTimeout(run,100);return;
      }
      lastTime=video.currentTime;
      if(!video.videoWidth||!video.videoHeight)throw Error('Camera stopped');
      if(image.width!==video.videoWidth||image.height!==video.videoHeight){
        image.width=video.videoWidth;image.height=video.videoHeight;
      }
      ctx.drawImage(video,0,0);
      const p=pose(model.detect(image)),step=frames.length,now=performance.now();
      if(now-previous>550)base=null;
      previous=now;
      const ok=ready(step,p,frames[0]);
      title.textContent=(step+1)+'/5 · '+prompts[step];
      note.textContent=errors[p.error]||(ok?tr('Giữ yên…','Hold still…'):tr('Di chuyển chậm theo hướng dẫn','Move slowly as directed'));

      if(!ok)base=null;
      else if(!base||Math.hypot(p.x-base.x,p.y-base.y)>.025||Math.hypot(p.yaw-base.yaw,p.pitch-base.pitch)>5){
        base=p;since=now;samples=0;
      }
      if(ok)samples++;
      const hold=ok?Math.min(1,(now-since)/holdMs,samples/4):0;
      feedback(step,hold,ok?'holding':'waiting',ok||p.error?'':['','←','→','↑','↓'][step]);
      if(hold===1){
        const photo=document.createElement('canvas');
        photo.width=image.width;photo.height=image.height;
        photo.getContext('2d').drawImage(image,0,0);
        frames.push({yaw:p.yaw,pitch:p.pitch,image:photo,points:p.points.slice(0,468)});
        base=null;
        feedback(step,1,'done');
        const complete=frames.length===5;
        note.textContent=complete?tr('Quét hoàn tất','Scan complete'):tr('Đã ghi nhận góc mặt','View captured');
        if(complete)stop();
        timer=setTimeout(complete?review:run,complete?480:330);
        return;
      }
      timer=setTimeout(run,100);
    }
    function run(){try{tick()}catch(e){fail(e)}}
    run();
  }
  start().catch(fail);
}
