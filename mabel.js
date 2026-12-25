(function mabelRoom(options){
 'use strict';
 if(window.top!==window||!document.head||!document.body||globalThis.sunroom)return 'skip';
 const make=(tag,c)=>{const el=document.createElement(tag);el.className=c;return el};
 const sheetText=options.css;
 const style=make('style','');style.id='mabel-window-theme';style.textContent=sheetText;
 document.head.append(style);
 if(!style.sheet)throw Error('Theme CSS unavailable');
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion:reduce)'), forced=matchMedia('(forced-colors:active)');
 const sky=make('div','mbl-sky'),art=make('canvas','mbl-art'),toolbar=make('div','mbl-controls');
 sky.setAttribute('aria-hidden','true');
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','梅贝尔背景');
 const fields=options.photos.map(url=>{
   const im=make('img','mbl-photo');im.src=url;im.alt='';im.draggable=false;sky.append(im);return im;
 });
 sky.append(art);
 const buildRig=__RIG__;
 let rig=null,playing=!reduced.matches,tint=24,panelTint=36,id=0,phase=0,px=0,py=0,gx=0,gy=0;
 let host=null,frame=null,box=null,thread=null,side=null,right=null,oldStop=null,seenStop=null;
 let raf=0,last=0,dirty=true,pending=0,glass=new Set(),dimensions=[];
 const key='mabel.starwindow.motion.v2';
 const papers={light:'浅绯红',ribbon:'蝴蝶结红',pleat:'裙褶红'};
 let paper='ribbon';
 try{const opt=JSON.parse(localStorage.getItem(key)||'{}');
   if(opt.playing===false)playing=false;
   if(Number.isFinite(opt.tint))tint=Math.min(72,Math.max(0,opt.tint));
   if(Number.isFinite(opt.panelTint))panelTint=Math.min(88,Math.max(0,opt.panelTint));
   if(Object.hasOwn(papers,opt.paper))paper=opt.paper;
 }catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)||'{}'),playing,tint,panelTint,paper}))}catch{}}
 // This layer is part of the fixed paper behind the native navigation.
 // No insertion into the scrolling list and no controls in the tab order.
 const motifs=make('div','mbl-motifs');
 motifs.setAttribute('aria-hidden','true');motifs.inert=true;
 const marks=[
   ['mbl-face mbl-a',.77,.115,1],['mbl-wine',.52,.302,1.06],
   ['mbl-face mbl-b',.705,.49,1],['mbl-chess',.235,.684,1.16],
   ['mbl-face mbl-c',.745,.873,1]
 ].map(([c,x,y,k])=>{
   const n=make('span','mbl-motif '+c);motifs.append(n);return {n,x,y,k};
 });
 let layoutKey='',markTimer=0;
 function arrangeMarks(){
   markTimer=0;
   if(!side||document.hidden||!motifs.isConnected)return;
   const w=side.clientWidth,h=side.clientHeight;
   if(w<148||h<400)return;
   const bounds=motifs.getBoundingClientRect();
   if(!bounds.width||!bounds.height)return;
   const key=w+'/'+h,reflow=key!==layoutKey;
   const size=Math.round(Math.min(40,h*.069,Math.max(28,w*.148)));
   // Only use rectangle geometry. Leave long conversation titles and status
   // icons legible, without scanning or storing their text.
   const ink=[],range=document.createRange(),clips=new WeakMap([[side,bounds]]);
   function clipBox(n){
     if(!n)return bounds;
     if(clips.has(n))return clips.get(n);
     const outer=clipBox(n.parentElement),style=getComputedStyle(n);
     let box=outer;
     if(style.overflowY!=='visible'||style.overflowX!=='visible'){
       const r=n.getBoundingClientRect();
       box={left:Math.max(outer.left,r.left),right:Math.min(outer.right,r.right),
         top:Math.max(outer.top,r.top),bottom:Math.min(outer.bottom,r.bottom)};
     }
     clips.set(n,box);return box;
   }
   const addRect=(r,n)=>{
     if(r.width<=0||r.height<=0||r.bottom<bounds.top||r.top>bounds.bottom||r.right<bounds.left||r.left>bounds.right)return;
     const clip=clipBox(n.parentElement);
     const l=Math.max(clip.left,r.left),a=Math.max(clip.top,r.top);
     const b=Math.min(clip.right,r.right),z=Math.min(clip.bottom,r.bottom);
     if(b>l&&z>a)ink.push([l-bounds.left-2,a-bounds.top-2,b-bounds.left+2,z-bounds.top+2]);
   };
   const walk=document.createTreeWalker(side,NodeFilter.SHOW_TEXT);
   let t,limit=360;
   while((t=walk.nextNode())&&limit-->0){
     range.selectNodeContents(t);
     for(const r of range.getClientRects())addRect(r,t);
   }
   for(const n of side.querySelectorAll('svg,img,input,canvas,[role=img],[data-sidebar-profile]')){
     const r=n.getBoundingClientRect();if(r.height<85)addRect(r,n);
   }
   for(const m of marks){
     const d=Math.round(m.k*size),r=d/2;
     function coverage(x,y){
       let area=0;
       for(const [l,a,b,z] of ink){
         if(l>=x+r||b<=x-r||a>=y+r||z<=y-r)continue;
         const w=Math.min(x+r,b)-Math.max(x-r,l),h=Math.min(y+r,z)-Math.max(y-r,a);
         area+=w*h;
       }
       return Math.min(1,area/(d*d));
     }
     if(reflow){
       let best=Infinity;
       for(const dy of [0,-.022,.022,-.04,.04]){
         for(const x of [m.x,.66,.72,.58,.79,.85,.48,.36,.25,.14]){
           const cx=Math.max(r+8,Math.min(w-r-9,Math.round(w*x)));
           const cy=Math.max(52+r,Math.min(h-56-r,Math.round(h*(m.y+dy))));
           const cost=Math.abs(cx/w-m.x)+Math.abs(dy)*4+coverage(cx,cy)*2.5;
           if(cost<best){m.cx=cx;m.cy=cy;best=cost}
         }
       }
       Object.assign(m.n.style,{left:Math.round(m.cx-r)+'px',top:Math.round(m.cy-r)+'px',width:d+'px',height:d+'px'});
     }
     const overlap=coverage(m.cx,m.cy);
     m.n.style.opacity=Math.max(.22,.90-1.55*overlap).toFixed(2);
   }
   layoutKey=key;
 }
 function shadeMarks(){
   if(!markTimer)markTimer=setTimeout(arrangeMarks,105);
 }
 const markWatch=new MutationObserver(shadeMarks);
 function attachMarks(){
   if(!side||motifs.parentElement===side)return;
   if(getComputedStyle(side).position==='static')side.setAttribute('data-mbl-pos','');
   side.append(motifs);layoutKey='';
   side.addEventListener('scroll',shadeMarks,{passive:true,capture:true});
   markWatch.observe(side,{childList:true,subtree:true,characterData:true});
   arrangeMarks();
 }
 const status=make('span','mbl-status'),slides=make('div','mbl-slides'),pause=make('button','mbl-pause');
 function slider(type,label,value,max,change){
   const row=make('label',''),s=make('input',type);
   s.type='range';s.min=0;s.max=max;s.step=2;s.value=value;
   s.setAttribute('aria-label',label+'底色不透明度');
   const describe=()=>{s.title=label+'底色 '+s.value+'%';s.setAttribute('aria-valuetext',s.value+'%')};
   s.addEventListener('input',()=>{change(Number(s.value));describe();save();paintControls()});
   describe();row.append(label,s);slides.append(row);
 }
 const swatches=make('div','mbl-papers');
 swatches.setAttribute('role','group');swatches.setAttribute('aria-label','左栏底色');
 swatches.append('左栏');
 for(const [id,name] of Object.entries(papers)){
   const button=make('button','mbl-swatch');button.type='button';button.dataset.paper=id;
   button.title=name;button.setAttribute('aria-label',name);
   button.addEventListener('click',()=>{paper=id;save();paintControls()});
   swatches.append(button);
 }
 slides.append(swatches);
 slider('mbl-panel-tint','右栏',panelTint,88,v=>panelTint=v);
 slider('mbl-tint','对话',tint,72,v=>tint=v);
 pause.type='button';toolbar.tabIndex=0;toolbar.append(status,slides,pause);
 function paintControls(){
   const desc=id?'处理任务 · 07':'空闲 · 01';
   if(status.textContent!==desc)status.textContent=desc;
   const label=playing?'暂停人物与星空动画':'播放人物与星空动画';
   if(pause.title!==label){pause.title=label;pause.setAttribute('aria-label',label)}
   if(pause.textContent!==(playing?'Ⅱ':'▷'))pause.textContent=playing?'Ⅱ':'▷';
   if(frame){
    frame.style.setProperty('--mb-tint',tint/100);
    frame.style.setProperty('--mb-panel-tint',panelTint/100);
    if(side&&side.dataset.mblPaper!==paper)side.dataset.mblPaper=paper;
    for(const b of swatches.children){
      const selected=String(b.dataset.paper===paper);
      if(b.getAttribute('aria-pressed')!==selected)b.setAttribute('aria-pressed',selected);
    }
    frame.dataset.mblFrame=id?'7':'1';
    frame.toggleAttribute('data-mbl-chat',!!thread);
    frame.toggleAttribute('data-mbl-still',!playing);
    frame.toggleAttribute('data-mbl-day',!root.matches('[data-theme=dark],.dark,[data-color-mode=dark]')&&getComputedStyle(root).colorScheme!=='dark');
   }
 }
 pause.addEventListener('click',()=>{playing=!playing;save();paintControls();start()});
 function resize(){
   if(!host)return;
   const w=sky.clientWidth,h=sky.clientHeight;
   if(!w||!h)return;
   const d=Math.min(devicePixelRatio,2,2280/w,1410/h);
   if(art.width!==Math.round(w*d)||art.height!==Math.round(h*d)){
    art.width=Math.round(w*d);art.height=Math.round(h*d);
   }
   const pad=side?Math.min(.38,side.getBoundingClientRect().width/w):0;
   const edge=right?.getBoundingClientRect();
   const end=edge?.width>80&&edge.height>h*.42?Math.min(1,(edge.left-sky.getBoundingClientRect().left)/w):1;
   const split=end<.98&&end>pad+.16;
   if(side){
     side.toggleAttribute('data-mbl-compact',side.clientWidth<148||side.clientHeight<400);
     if(side.clientWidth+'/'+side.clientHeight!==layoutKey)arrangeMarks();
   }
   dimensions=fields.map((im,i)=>{
     const aspect=i?1824/862:1810/869;
     const focus=i?.498:.626;
     const goal=split?pad+(end-pad)*(i?.50:.60):focus+pad*(1-focus)*.42;
     const base=Math.max(w,h*aspect)*1.071/w;
     const sx=split?Math.min(base*1.16,Math.max(base,(1.018-goal)/(1-focus))):base;
     const sy=sx*w/aspect/h;
     const ox=Math.min(-.016,Math.max(1.018-sx,goal-focus*sx));
     const oy=(1-sy)*(split?.31:.48);
     Object.assign(im.style,{width:sx*100+'%',height:sy*100+'%',left:ox*100+'%',top:oy*100+'%'});
     return {sx,sy,ox,oy};
   });
   dirty=true;draw();
 }
 function draw(){
   if(!host||!dimensions[id]||document.hidden)return;
   if(rig){
    // A renderer reset should leave the correct full-size still in place.
    try{rig(id,phase,px,py,playing,dimensions[id])}catch{rig=null}
   }
   art.hidden=!rig;
   fields.forEach((im,i)=>{const hide=!!rig||i!==id;if(im.hidden!==hide)im.hidden=hide});
   dirty=false;
 }
 function tick(now){
   raf=0;
   if(!playing||!host||document.hidden||!rig)return;
   const dt=Math.min(.10,(now-last)/1000);
   if(dt>=.031||dirty){
    last=now;phase+=dt;
    const ease=1-Math.exp(-dt*4.2);
    px+=(gx-px)*ease;py+=(gy-py)*ease;
    draw();
   }
   raf=requestAnimationFrame(tick);
 }
 function start(){
   cancelAnimationFrame(raf);raf=0;last=performance.now();dirty=true;
   draw();
   if(playing&&host&&!document.hidden&&rig)raf=requestAnimationFrame(tick);
 }
 function loadArt(){
   try{rig=buildRig(art,fields)}catch{rig=null}
   art.hidden=!rig;resize();start();
 }
 Promise.all(fields.map(im=>im.decode())).then(loadArt).catch(()=>{art.hidden=true;rig=null;draw()});
 art.addEventListener('webglcontextlost',e=>{e.preventDefault();rig=null;start()});
 art.addEventListener('webglcontextrestored',loadArt);
 const watch=new ResizeObserver(resize);
 const panelSelector='aside[data-app-shell-focus-area="right-panel"],[data-app-shell-trailing-sidebar]';
 const rightContent=panelSelector+',[data-app-shell-tab-panel-controller="right"]';
 const excluded='[hidden],[inert],[aria-hidden=true]:not([data-aria-hidden=true]),[data-app-shell-active-page=false],[role=dialog],dialog,[role=menu],.monaco-editor,.cm-editor,.messaging-root,[data-terminal],[data-diff-view],[data-settings-panel],'+rightContent;
 const main='main,[role=main],[data-app-shell-main-content-layout]';
 const surface='[class*="ComposerLayoutRoot"],[data-composer-surface-variant],.composer-surface-chrome';
 const visible=n=>!!n&&n.getClientRects().length>0&&!n.closest(excluded)&&n.checkVisibility({visibilityProperty:true});
 const getActivePage=()=>box?.closest('[data-app-shell-active-page=true]')||thread?.closest('[data-app-shell-active-page=true]')||host;
 function action(b){
   return (b.getAttribute('aria-label')||b.getAttribute('title')||b.getAttribute('data-tooltip')||'').trim().replace(/\s*[(（].*$/,'').trim().toLowerCase();
 }
 function isWorking(){
   if(!host)return false;
   const current=getActivePage();
   const turns=current.querySelectorAll('[data-talvt-turn-state]');
   let turn=null;
   for(let i=turns.length-1;i>=0;i--){
    const n=turns[i];
     if(!n.closest(excluded)&&n.getClientRects().length){turn=n;break}
   }
   const state=turn?.getAttribute('data-talvt-turn-state')||'';
   if(/^(in_progress|streaming|running|generating)$/.test(state))return true;
   if(!box)return false;
   let stop=null,send=false;
   const zone=box.querySelector('[data-composer-trailing-controls]')||box;
   for(const b of zone.querySelectorAll('button,[role=button]')){
     if(!visible(b)||b.closest('[data-dictation-button],[data-composer-voice-start],[contenteditable=true]'))continue;
     const name=action(b);
     if(/^(停止|中止|停止生成|停止响应|停止回复|停止运行|停止任务|中断|stop|stop generating|stop response|stop streaming|stop task|interrupt)$/.test(name)
       &&!b.matches(':disabled,[aria-disabled=true],[aria-busy=true]'))stop=b;
     else if(/^(发送|发送消息|send|send message)$/.test(name))send=true;
   }
   if(oldStop&&oldStop!==stop)oldStop=null;
   seenStop=stop;
   return !!stop&&stop!==oldStop&&!send;
 }
 function checkState(){
   if(!host||document.hidden)return;
   const next=isWorking()?1:0;
   if(next===id)return;
   id=next;
   if(playing&&sky.animate&&!reduced.matches)sky.animate([{filter:'brightness(.69)'},{filter:'brightness(1)'}],{duration:420,easing:'ease-out'});
   paintControls();start();
 }
 function release(){
   cancelAnimationFrame(raf);watch.disconnect();sky.remove();toolbar.remove();
   markWatch.disconnect();clearTimeout(markTimer);markTimer=0;layoutKey='';
   side?.removeEventListener('scroll',shadeMarks,true);motifs.remove();side?.removeAttribute('data-mbl-pos');
   for(const k of ['data-mbl-frame','data-mbl-chat','data-mbl-still','data-mbl-day','data-mbl-pos'])frame?.removeAttribute(k);
   frame?.style.removeProperty('--mb-tint');frame?.style.removeProperty('--mb-panel-tint');host?.removeAttribute('data-mbl-room');
   side?.removeAttribute('data-mbl-compact');side?.removeAttribute('data-mbl-paper');
   host?.removeAttribute('data-mbl-pos');box?.removeAttribute('data-mbl-editor');side?.removeAttribute('data-mbl-side');
   for(const n of glass)n.removeAttribute('data-mbl-clear');
   glass.clear();frame=host=box=thread=side=right=null;
 }
 function sync(){
   if(document.hidden||!document.head||!document.body)return;
   // Restoring a window can rebuild the head, the workspace or only its
   // canvas. Reuse the same elements, controls and local preferences.
   if(!style.firstChild)style.textContent=sheetText;
   if(!style.isConnected)document.head.append(style);
   if(art.parentElement!==sky||fields.some(im=>im.parentElement!==sky)){
     sky.replaceChildren(...fields,art);dirty=true;
   }
   const find=selector=>Array.from(document.querySelectorAll(selector)).filter(n=>n.clientWidth>100&&visible(n)&&n.closest(main));
   const input=find(surface).filter(n=>n.querySelector('[contenteditable=true],[contenteditable=plaintext-only],textarea')).at(-1);
   const b=input?.closest('[class*="ComposerLayoutRoot"]')||input?.closest('[data-composer-surface-variant]')||input;
   const t=find('.thread-scroll-container').find(n=>!b||n.closest(main)===b.closest(main));
   const el=(b||t)?.closest(main);
   if(forced.matches||!el||el.clientHeight<210){if(host)release();return}
   const f=el.closest('[data-app-shell-frame]')||el.closest('[data-app-shell-workspace]')||el;
   const panel=['.app-shell-left-panel','[data-app-shell-left-panel-appearance]','[data-sidebar-navigation-root]'].map(sel=>Array.from(f.querySelectorAll(sel)).find(visible)).find(Boolean)||null;
   const pane=Array.from(f.querySelectorAll(panelSelector+', [data-app-shell-tabs]:has([data-app-shell-tab-panel-controller="right"])')).find(n=>!n.closest('[hidden],[inert],[aria-hidden=true]')&&n.clientHeight>f.clientHeight*.42&&n.clientWidth>0)||null;
   if(host!==el||frame!==f||box!==b||thread!==t||side!==panel||sky.parentElement!==f||
      toolbar.parentElement!==el||!el.hasAttribute('data-mbl-room')||!f.hasAttribute('data-mbl-frame')||
      (panel&&!panel.hasAttribute('data-mbl-side'))||(b&&!b.hasAttribute('data-mbl-editor'))){
     release();host=el;box=b;thread=t;frame=f;side=panel;
     if(getComputedStyle(host).position==='static')host.setAttribute('data-mbl-pos','');
     if(getComputedStyle(frame).position==='static')frame.setAttribute('data-mbl-pos','');
     host.setAttribute('data-mbl-room','');box?.setAttribute('data-mbl-editor','');
     side?.setAttribute('data-mbl-side','');frame.prepend(sky);host.append(toolbar);
     watch.observe(frame);if(side)watch.observe(side);watch.observe(host);
     id=isWorking()?1:0;resize();start();
   }
   if(right!==pane){if(right)watch.unobserve(right);right=pane;if(right)watch.observe(right);resize()}
   attachMarks();
   const clear=new Set();
   const column=t?.querySelector('[data-turn-key],[data-talvt-turn-state],[data-message-author-role],[data-markdown-text-style=assistant-message]');
   for(const el of [host,side,b,t,column?.parentElement]){
    for(let n=el;n&&n!==frame;n=n.parentElement){
     if(n===b||n===side||n.matches('[data-user-message-bubble],.markdown,article,[data-markdown-text-style],pre,code,[data-turn-key],[data-message-author-role]'))continue;
     if(n===host||n===t||n.matches('[data-thread-scroll-footer],[data-app-shell-main-surface],[data-app-shell-main-pane],[data-app-shell-active-page=true]')||
       (n.clientHeight>=host.clientHeight*.45&&(el!==column?.parentElement||n.clientWidth>=host.clientWidth*.60)))clear.add(n);
    }
   }
   for(const n of glass)if(!clear.has(n))n.removeAttribute('data-mbl-clear');
   for(const n of clear)if(!n.hasAttribute('data-mbl-clear'))n.setAttribute('data-mbl-clear','');
   glass=clear;paintControls();checkState();
   if(dirty)resize();
 }
 function schedule(){if(!pending)pending=setTimeout(()=>{pending=0;sync()},115)}
 const observer=new MutationObserver(schedule);
 observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-app-shell-active-page','data-talvt-turn-state','data-response-update-turn','data-final-response','data-composer-trailing-controls','aria-label','title','data-tooltip','aria-disabled','aria-busy','hidden','disabled','inert','contenteditable']});
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['class','data-theme','data-color-mode']});
 window.navigation?.addEventListener('currententrychange',()=>{oldStop=seenStop;schedule()});
 setInterval(()=>{
   if(document.hidden)return;
   if(!host?.isConnected||!style.isConnected||!style.firstChild||!sky.isConnected||
      !frame?.hasAttribute('data-mbl-frame')||!host.hasAttribute('data-mbl-room')||
      Array.from(glass).some(n=>!n.hasAttribute('data-mbl-clear')))schedule();
   else checkState();
 },760);
 addEventListener('resize',schedule,{passive:true});
 addEventListener('pointermove',e=>{if(playing){gx=e.clientX/window.innerWidth*2-1;gy=e.clientY/window.innerHeight*2-1}},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();start()});
 reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;paintControls();start()}});
 forced.addEventListener('change',sync);
 function state(){
   const layer=rig?art:fields[id];
   const painted=!!(host&&sky.isConnected&&layer.clientWidth&&layer.clientHeight&&(rig||layer.naturalWidth));
   const covers=frame?.querySelectorAll('[data-app-shell-surface-backing], [data-app-shell-main-surface] > :has(> [data-app-shell-main-pane]), [data-mbl-clear][class~="electron:before:bg-surface"]');
   const covered=Array.from(covers||[]).some(n=>{
     const s=getComputedStyle(n,'::before');
     return s.content!=='none'&&s.content!=='normal'&&s.display!=='none'&&s.backgroundColor!=='rgba(0, 0, 0, 0)';
   });
   return {css:!!style.sheet,active:!!host,painted,composerStyled:!!box,editorReady:!!box,rig:!!rig,busy:!!id,covered};
 }
 globalThis.sunroom={state};
 sync();return 'ready';
})
