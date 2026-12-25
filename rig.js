(function makePortrait(canvas,photos){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false});
 if(!gl)return null;

 // Separate meshes in native painting coordinates. Each contour encloses a lock,
 // with the root pinned and the free length increasing towards the tip.
 const layers=[
  [
   {box:[88,174,678,208],key:1,axis:1,
    path:'M104 304 C148 274 286 264 477 258 Q612 241 761 207 L761 290 C689 292 614 293 568 297 Q490 281 369 291 Q264 304 188 357 Q214 324 280 299 Q213 301 123 332 Q155 304 206 293 Q142 300 104 314 Z',
    threads:[
     [1.8,'M104 329 Q184 280 438 263 Q588 257 735 218'],
     [1.9,'M132 359 Q195 296 367 280'],
     [1.2,'M159 354 Q221 302 335 286'],
     [1.2,'M304 308 Q372 298 475 290']
    ]},
   {box:[104,253,566,313],key:2,axis:1,
    path:'M633 279 Q507 294 402 336 Q336 369 293 404 Q145 439 120 457 L123 460 Q184 443 266 430 Q205 489 176 546 Q231 491 310 423 Q386 374 495 339 L556 303 L633 293 Z',
    threads:[[1.6,'M239 417 Q499 286 643 277'],[1.2,'M252 433 Q398 335 536 301']]},
   {box:[170,286,504,392],key:3,axis:1,
    path:'M670 307 C520 323 377 394 305 470 Q240 527 186 608 L190 610 Q245 552 285 527 Q240 587 228 654 L232 655 L287 566 Q267 605 261 645 L266 644 Q299 569 370 525 Q348 563 341 617 L355 616 Q364 566 397 519 Q492 478 594 439 L669 388 Z',
    threads:[[1.45,'M194 565 C279 474 393 404 520 350'],[1.75,'M187 630 Q283 495 413 435'],[1.25,'M215 627 Q266 524 393 464'],[1.2,'M316 617 Q335 556 379 522']]},
   {box:[681,241,303,253],key:4,axis:0,
    path:'M964 256 Q895 307 814 348 Q740 390 709 423 L714 424 Q744 408 753 403 Q725 433 709 471 L713 472 Q743 428 800 394 Q898 345 960 277 Z',
    threads:[[1.6,'M701 456 Q760 373 849 326'],[1.5,'M765 380 Q800 352 902 296']]},
   {box:[1044,363,212,313],key:5,axis:0,
    path:'M1206 369 Q1177 428 1128 501 L1070 605 L1081 598 L1058 657 C1101 613 1179 493 1226 427 L1247 386 Z'},
   // Raised hand. The sleeve and the cheek are outside its silhouette.
   {box:[851,200,176,260],key:10,axis:0,
    path:'M868 444 L873 402 Q893 398 903 369 L924 310 Q954 262 971 225 Q982 209 992 222 Q997 238 977 306 Q986 319 976 338 L1000 313 Q1021 297 1012 320 C991 351 969 395 947 404 Q918 417 907 428 Z'}
  ],
  [
   {box:[299,443,315,423],key:6,axis:0,
    path:'M586 452 Q501 622 327 856 L549 856 L552 751 Q517 690 509 657 Q518 604 596 466 Z',
    threads:[[1.7,'M335 844 C401 750 509 587 577 457'],[1.35,'M363 848 Q491 633 550 521']]},
   {box:[1182,471,298,394],key:7,axis:0,
    path:'M1212 486 Q1271 648 1433 856 L1206 856 Q1204 807 1231 775 L1267 724 Q1229 641 1202 501 Z',
    threads:[[1.7,'M1216 489 C1276 632 1331 694 1446 855'],[1.3,'M1240 565 Q1309 680 1406 833']]},
   {box:[644,305,114,335],key:8,axis:0,
    path:'M679 312 Q672 412 662 498 L658 605 L663 630 L696 593 L695 548 Q704 519 731 550 L737 550 L730 408 L712 340 Z'},
   {box:[1051,357,107,326],key:9,axis:0,
    path:'M1075 443 L1071 571 L1076 644 L1097 668 L1124 663 Q1136 567 1141 380 L1119 400 Z',
    threads:[[1.65,'M1140 423 Q1144 537 1128 622']]},
   // The two palms sit in front of the book. Their thumbs sit behind it.
   {box:[515,599,290,263],key:11,axis:1,
    path:'M783 695 Q740 656 701 652 L660 648 L557 614 Q529 606 529 629 Q527 638 542 646 L607 669 L664 678 L666 702 Q661 708 613 706 L550 727 Q529 733 543 750 Q545 762 665 730 L678 749 L614 832 Q605 857 627 852 Q635 854 694 778 L718 815 L727 856 L748 856 L746 827 L733 793 L771 785 Z'},
   {box:[958,631,290,231],key:12,axis:1,
    path:'M972 800 L981 704 Q1003 678 1041 676 L1090 673 Q1146 657 1212 648 Q1231 645 1229 661 Q1230 673 1212 676 L1094 696 L1093 714 Q1184 717 1223 738 Q1245 746 1230 762 Q1225 769 1188 756 L1094 735 L1084 754 Q1138 775 1185 822 Q1201 839 1181 848 Q1173 852 1127 814 L1061 777 Q1032 808 1029 856 L1003 856 L1009 815 Z'},
   {box:[682,521,70,91],key:13,axis:0,path:'M700 593 Q687 529 709 534 Q731 534 737 595 Z'},
   {box:[1002,530,72,99],key:14,axis:0,path:'M1018 614 Q1015 542 1041 545 Q1066 544 1049 615 Z'}
  ]
 ];
 const vertex=`
 precision highp float;
 attribute vec2 grid;
 varying vec2 pt,local;
 varying float freeEnd;
 uniform vec2 scale,offset;
 uniform vec4 box;
 uniform float t,band,pass;
 void main(){
   local=grid;
   vec2 p=box.xy+grid*box.zw;
   pt=p;
   float x=p.x,y=p.y;
   vec2 d=vec2(0.);
   float f=0.;
   if(band>.5&&band<3.5){
    float lengthX=band<1.5?725.:(band<2.5?585.:580.);
    f=1.-smoothstep(98.,lengthX,x);
    if(band>2.5)f*=1.-smoothstep(525.,610.,y);
    float wave=t*1.35-.0043*(lengthX-x)+band*.47;
    float gust=.94+.14*sin(.63*t-.002*(lengthX-x));
    float w=(sin(wave)+.17*sin(1.9*wave+.5))*gust;
    float a=band<1.5?19.6:(band<2.5?14.9:11.8);
    if(band<1.5)f*=1.-.24*smoothstep(317.,357.,y);
    d=vec2(2.85*cos(wave)+1.6*w,a*w);
   }else if(band>3.5&&band<5.5){
    bool left=band<4.5;
    f=left?1.-smoothstep(691.,888.,x):smoothstep(424.,661.,y);
    float w=1.65*t-(left?(.009*(885.-x)):(.008*(y-424.)))+band;
    d=(left?vec2(5.2,3.3):vec2(6.7,2.9))*(sin(w)+.17*sin(2.13*w));
   }else if(band>5.5&&band<7.5){
    bool left=band<6.5;
    float edge=left?mix(507.,561.,smoothstep(652.,780.,y)):mix(1277.,1207.,smoothstep(723.,837.,y));
    float room=left?(edge-x):(x-edge);
    f=smoothstep(493.,864.,y)*smoothstep(4.,79.,room);
    float wave=1.25*t-.005*(y-451.)+(left?0.:.53);
    d=vec2((19.6*sin(wave)+3.7*sin(2.16*wave+.41))*(.94+.14*sin(t*.63)),0.);
   }else if(band>7.5&&band<9.5){
    bool left=band<8.5;
    f=left?smoothstep(347.,462.,y)*(1.-smoothstep(490.,530.,y)):smoothstep(404.,557.,y)*(1.-smoothstep(595.,642.,y));
    float wave=1.56*t-.0081*y+(left?1.4:.36);
    d=vec2((left?3.95:4.65)*(sin(wave)+.14*sin(2.1*wave)),0.);
   }else if(band>9.5&&band<10.5){
    // Wrist pivot with a restrained, delayed extension at the fingertips.
    vec2 arm=p-vec2(875.,433.);
    float angle=.0105*sin(t*1.46-.52)+.003*sin(t*2.76-.88);
    f=(1.-smoothstep(376.,435.,y))*(1.-.80*smoothstep(983.,1014.,x));
    d=vec2(-arm.y,arm.x)*angle+vec2(.45,.70)*sin(t*1.49+.32);
    d+=vec2(-.45,-.57)*sin(1.77*t-.6)*(1.-smoothstep(226.,290.,y));
   }else if(band>10.5&&band<12.5){
    bool left=band<11.5;
    float s=left?-1.:1.;
    vec2 pivot=left?vec2(779.,749.):vec2(978.,749.);
    vec2 palm=p-pivot;
    float reach=s*palm.x;
    float breath=t*1.51+(left?-.32:.33);
    float flex=t*1.88-.006*reach+(left?0.:.84);
    f=smoothstep(0.,68.,reach)*(1.-smoothstep(823.,856.,y));
    float turn=s*(.0069*sin(breath)+.0022*sin(2.01*breath-.85));
    d=vec2(-palm.y,palm.x)*turn+vec2(.42*s*cos(breath),.76*sin(breath-.44));
    float bend=smoothstep(93.,228.,reach);
    float index=1.-smoothstep(left?672.:694.,left?707.:718.,y);
    float ring=smoothstep(744.,806.,y);
    d.y+=bend*(mix(-.95*sin(flex+.74),1.36*sin(flex),index)+.43*ring*cos(flex));
    d.x+=s*(.5*bend*cos(flex-.5)+1.42*ring*sin(flex+.86));
   }else if(band>12.5){
    bool left=band<13.5;
    float phase=1.51*t+(left?-.47:.19);
    float bottom=left?595.:615.;
    f=1.-smoothstep(bottom-57.,bottom-3.,y);
    d=vec2((left?-1.:1.)*.84*cos(phase),.94*sin(phase));
   }
   freeEnd=f;
   vec2 dest=p+(pass>1.5?f*d:vec2(0.));
   gl_Position=vec4((dest*scale+offset)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 }`;

 const fragment=`
 precision highp float;
 varying vec2 pt;
 uniform sampler2D artwork;
 uniform vec2 size,gaze;
 uniform float pose,t,blink,amplitude;
 vec3 sampleAt(vec2 p){return texture2D(artwork,p/size).rgb;}
 float curve(vec3 y,float u){return mix(mix(y.x,y.y,u),mix(y.y,y.z,u),u);}
 // Upper and lower lid contours, with separate bounded iris look-at.
 vec3 eye(vec3 col,vec2 range,vec3 upper,vec3 lower,vec2 iris,vec2 radii){
   float u=(pt.x-range.x)/(range.y-range.x);
   if(u<=0.||u>=1.)return col;
   float a=curve(upper,u),b=curve(lower,u);
   if(pt.y<a-15.||pt.y>b+9.)return col;
   float rim=smoothstep(0.,.095,min(u,1.-u));
   float k=blink*rim;
   vec2 pos=pt-iris;
   float pupil=1.-smoothstep(.65,1.11,length(pos/radii));
   float visible=smoothstep(a-1.,a+3.,pt.y)*(1.-smoothstep(b-4.,b,pt.y));
   vec2 look=gaze*vec2(4.6,2.4)*amplitude;
   col=mix(col,sampleAt(pt-look),visible*pupil);
   vec2 ray=abs(pos-look);
   float sparkle=exp(-.028*dot(ray,ray))+.56*exp(-.12*min(ray.x,ray.y)*min(ray.x,ray.y)-.006*dot(ray,ray));
   col+=vec3(1.,.82,.40)*sparkle*(.11+.23*pow(.5+.5*sin(t*1.84),6.))*visible*amplitude;
   if(k<.002)return col;
   float seam=mix(a,b,.83)+4.*sin(3.14159*u);
   float lid=mix(a,seam,k),floorY=mix(b,seam,k);
   float y=pt.y;
   // Eyelid occludes the iris instead of scaling the whole eye.
   float grain=fract(sin(dot(floor(pt),vec2(7.63,41.8)))*3820.67)-.5;
   vec3 skin=mix(vec3(.87,.713,.665),vec3(1.,.89,.825),smoothstep(a-5.,b+9.,y))+.026*grain;
   vec3 lash=vec3(.067,.046,.075);
   float orig=smoothstep(a-9.,a-.5,y)*(1.-smoothstep(lid-2.,lid,y));
   float raise=smoothstep(floorY-1.,floorY+1.,y)*(1.-smoothstep(b+.5,b+6.,y));
   col=mix(col,skin,max(orig,raise)*smoothstep(.0,.27,k)*rim);
   float thickness=(2.6+2.2*sin(u*3.14159)+.36*grain)*(1.-k*.23);
   float crease=1.-smoothstep(.35,1.7,abs(y-(lid-7.2-2.8*sin(u*3.14159))));
   col=mix(col,vec3(.50,.29,.31),crease*.47*rim*k);
   float line=1.-smoothstep(thickness-1.,thickness+1.,abs(y-lid+1.));
   col=mix(col,lash,line*rim*smoothstep(.0,.19,k));
   return col;
 }
 // Pass 0 stays in screen space. Pass 1 fills just the part hidden under
 // each lock from two stationary neighbours. Pass 2 draws the lock itself.
 varying vec2 local;
 varying float freeEnd;
 uniform sampler2D matte;
 uniform float pass,axis,band;
 void main(){
   if(pass>.5){
     vec4 m=texture2D(matte,local);
     if(m.a<.002||freeEnd<.0002)discard;
     if(pass<1.5){
       vec2 dir=vec2(1.-axis,axis);
       vec2 reach=m.rg*255.;
       vec2 a=pt-dir*reach.x,b=pt+dir*reach.y;
       vec2 crossdir=dir.yx;
       vec3 lo=(sampleAt(a)+sampleAt(a-crossdir*1.6)+sampleAt(a+crossdir*1.6))/3.;
       vec3 hi=(sampleAt(b)+sampleAt(b-crossdir*1.6)+sampleAt(b+crossdir*1.6))/3.;
       float nearSide=reach.x/max(1.,reach.x+reach.y);
       vec3 under=mix(lo,hi,smoothstep(.12,.88,nearSide));
       if(band>9.5){
         // The thin gaps around the fingertips reveal cloth, book or hair.
         vec3 dark=vec3(.042,.039,.057);
         under=mix(dark,min(under,vec3(.26,.24,.32)),.74);
       }else if(band>3.5&&band<5.5){
         // Taper the shadow into the dark sleeve behind the two pointed locks.
         // Avoid copying every horizontal pen stroke into the uncovered strip.
         float cuff=band<4.5?smoothstep(380.,412.,pt.y):smoothstep(576.,611.,pt.y);
         float fabric=fract(sin(dot(floor(pt),vec2(6.25,34.7)))*4375.18)-.5;
         vec3 shadow=band<4.5?vec3(.166,.161,.172):vec3(.14,.136,.15);
         under=mix(under,shadow+.017*fabric,cuff);
       }else if(band<3.5){
         // A few pixels of starless sky sit behind these fine, overlapping tips.
         // Use a stationary colour field so that adjacent hair cannot leak in.
         float light=smoothstep(111.,530.,pt.x+.21*(pt.y-300.));
         float grain=fract(sin(dot(floor(pt),vec2(7.63,41.8)))*3820.67)-.5;
         vec3 sky=mix(vec3(.046,.062,.092),vec3(.211,.26,.399),light)+.016*grain;
         vec3 adjacent=reach.x<reach.y?lo:hi;
         float distanceToEdge=min(reach.x,reach.y);
         float confidence=(1.-smoothstep(.04,.135,length(adjacent-sky)))*(1.-smoothstep(8.,24.,distanceToEdge));
         under=mix(sky,adjacent,.77*confidence);
       }
       gl_FragColor=vec4(under,smoothstep(.025,.21,freeEnd)*m.a);
     }else{
       gl_FragColor=vec4(sampleAt(pt),m.a*smoothstep(0.,.029,freeEnd));
     }
     return;
   }
   // Only the bow breathes. Its support never reaches the jaw or hands.
   vec2 knot=mix(vec2(1050.,479.),vec2(895.,537.),pose);
   vec2 v=pt-knot;
   vec2 u=v/mix(vec2(108.,62.),vec2(117.,63.),pose);
   float lift=1.-smoothstep(.12,1.,dot(u,u));
   vec2 cloth=vec2(.32*sin(t*1.55-.4),2.1*sin(t*1.55-.5)+.45*sin(t*2.98));
   vec3 col=sampleAt(pt+cloth*lift*amplitude);
   if(pose>.5){
    if(pt.y>244.&&pt.y<365.){
     col=eye(col,vec2(758.,878.),vec3(274.,263.,317.),vec3(301.,347.,317.),vec2(817.,296.),vec2(41.,35.));
     col=eye(col,vec2(946.,1067.),vec3(327.,298.,315.),vec3(327.,382.,315.),vec2(996.,318.),vec2(42.,34.));
    }
   }else if(pt.y>201.&&pt.y<338.){
    col=eye(col,vec2(1024.,1089.),vec3(231.,230.,265.),vec3(245.,268.,267.),vec2(1062.,254.),vec2(23.,17.));
    col=eye(col,vec2(1151.,1234.),vec3(292.,277.,298.),vec3(296.,327.,298.),vec2(1189.,296.),vec2(28.,18.));
   }
   gl_FragColor=vec4(col,1.);
 }`;
 function shader(type,source){
   const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   return sh;
 }
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fragment));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const U=Object.fromEntries(['size','scale','offset','gaze','pose','t','blink','amplitude','artwork','matte','axis','pass','box','band'].map(n=>[n,gl.getUniformLocation(prog,n)]));
 const loc=gl.getAttribLocation(prog,'grid');gl.enableVertexAttribArray(loc);
 function mesh(cols,rows){
   const points=[],triangles=[];
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     points.push(i/cols,j/rows);
     if(i<cols&&j<rows){
       const k=j*(cols+1)+i,b=k+cols+1;
       triangles.push(k,k+1,b,k+1,b+1,b);
     }
   }
   const verts=gl.createBuffer(),faces=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,verts);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
   return ()=>{
     gl.bindBuffer(gl.ARRAY_BUFFER,verts);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
   };
 }
 function texture(){
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
   for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
   return tex;
 }
 const flat=mesh(1,1);
 const textures=photos.map(img=>{
   const tex=texture();
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);return tex;
 });
 // Rasterize only the hand-authored animation contours, once at startup.
 // Alpha is coverage. R and G give distances to the clear space on either
 // side of a strand. The image itself is always the original GPU texture.
 function prepare(lock,photo){
   const [x,y,w,h]=lock.box;
   const mask=document.createElement('canvas');mask.width=w;mask.height=h;
   const brush=mask.getContext('2d',{willReadFrequently:true});
   let source;
   const skin=lock.key>=10;
   if(lock.key<=3||skin){
     brush.drawImage(photo,x,y,w,h,0,0,w,h);
     source=brush.getImageData(0,0,w,h).data;
     brush.clearRect(0,0,w,h);
   }
   brush.translate(-x,-y);brush.lineCap='round';brush.lineJoin='round';
   const p=new Path2D(lock.path);
   brush.fill(p);brush.lineWidth=skin?14:source?16:2.6;brush.stroke(p);
   for(const [width,path] of lock.threads||[]){
     brush.lineWidth=source?13:width;brush.stroke(new Path2D(path));
   }
   const bytes=brush.getImageData(0,0,w,h).data;
   if(source){
     // Trace the blue-violet ink within each guide. Exclude all sky visible
     // between split tips. A short fringe retains the hand-drawn black outlines.
     const hit=new Uint8Array(w*h);
     for(let k=0;k<h*w;k++){
       const j=4*k;
       if(!bytes[j+3])continue;
       const r=source[j],g=source[j+1],b=source[j+2];
       if(skin){
         if(r>141&&g>110&&b>92&&r-g>=6)hit[k]=1;
       }else if((g-r<=6&&b-g>21&&r>17)||(g<11&&r<12&&b<20)||(r>49&&g-r<9&&b-g>30))hit[k]=1;
     }
     for(let k=0;k<h*w;k++){
       const j=k*4;
       if(!bytes[j+3]||hit[k])continue;
       const d=hit[k-1]||hit[k+1]||hit[k-w]||hit[k+w]||
         hit[k-1-w]||hit[k+1-w]||hit[k-1+w]||hit[k+1+w];
       const e=hit[k-2]||hit[k+2]||hit[k-2*w]||hit[k+2*w];
       const inner=hit[k-3]&&hit[k+3]||hit[k-3*w]&&hit[k+3*w];
       bytes[j+3]=d||inner?255:e?197:0;
     }
     // Smooth only the outside of the coverage ramp. The source pen strokes
     // and each strand's interior retain the exact painted detail.
     const ring=new Uint8Array(w*h);
     for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
       const k=y*w+x;
       if(hit[k]){ring[k]=255;continue}
       const j=4*k+3;
       ring[k]=(6*bytes[j]+4*(bytes[j-4]+bytes[j+4])+bytes[j-8]+bytes[j+8])>>4;
     }
     for(let k=2*w;k<w*(h-2);k++){
       if(!hit[k])bytes[k*4+3]=(6*ring[k]+4*(ring[k-w]+ring[k+w])+ring[k-2*w]+ring[k+2*w])>>4;
     }
   }
   const runs=lock.axis?w:h,len=lock.axis?h:w,step=4*(lock.axis?w:1);
   for(let k=0;k<runs;k++){
     const base=k*4*(lock.axis?1:w);
     for(let dir of [-1,1]){
       let edge=0,space=0;
       for(let r=0;r<len;r++){
         const c=dir<0?len-1-r:r,idx=base+c*step;
         if(bytes[idx+3]>2)space=0;else space++;
         if(space>=5||r===0)edge=r;
         bytes[idx+(dir===1?0:1)]=Math.min(255,Math.max(0,r-edge-2));
       }
     }
   }
   lock.mat=texture();
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bytes.buffer));
   const cell=skin?4:7;
   lock.draw=mesh(Math.ceil(w/cell),Math.ceil(h/cell));mask.width=mask.height=1;
 }
 layers.forEach((locks,i)=>locks.forEach(lock=>prepare(lock,photos[i])));
 gl.uniform1i(U.artwork,0);gl.uniform1i(U.matte,1);
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 // Two layers of stars travel around one pole in source coordinates. The
 // silhouette gates the light in sky space and never moves with the stars.
 function makeSky(){
   const cutouts=[
    "M16 22 H1034 Q931 107 846 169 Q735 207 462 245 Q212 247 95 279 L83 338 L136 390 L204 379 L261 328 L363 307 Q227 388 105 438 L102 488 L191 467 L153 536 L156 652 L219 678 L270 650 L271 682 L221 699 L205 853 H16 Z "+
    "M1313 22 H1797 V850 H1508 Q1461 781 1455 742 L1408 681 L1369 610 L1370 572 L1330 494 L1362 424 L1342 402 Q1345 327 1364 231 Q1384 111 1313 22 Z",
    "M18 24 H696 Q664 94 643 203 L607 347 L550 345 L545 421 L551 457 Q511 555 465 609 Q365 755 296 849 H18 Z "+
    "M1150 26 H1804 V849 H1476 Q1308 642 1234 486 L1250 381 L1196 381 L1204 338 Q1245 173 1150 26 Z"
   ];
   const masks=photos.map((img,i)=>{
     const m=document.createElement('canvas');m.width=Math.ceil(img.naturalWidth/4);m.height=Math.ceil(img.naturalHeight/4);
     const ctx=m.getContext('2d');
     ctx.scale(m.width/img.naturalWidth,m.height/img.naturalHeight);
     ctx.filter='blur(2.5px)';ctx.fillStyle='#fff';ctx.fill(new Path2D(cutouts[i]));
     const tex=texture();
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);
     m.width=m.height=1;return tex;
   });
   const sky=gl.createProgram();
   gl.attachShader(sky,shader(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec4 seed;
    uniform vec2 scale,offset,plate;
    uniform float time,zoom;
    varying vec2 at;
    varying vec3 tint;
    varying float glow,flare;
    void main(){
      float nearLayer=step(.62,seed.w);
      float rate=mix(.0062,.0148,nearLayer);
      float a=seed.x+time*rate;
      vec2 point=vec2(plate.x*.518,-470.)+seed.y*vec2(cos(a),sin(a));
      at=point/plate;
      gl_Position=vec4((point*scale+offset)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      float intensity=seed.z*seed.z;
      float phase=time*(1.13+.68*seed.z)+seed.x*21.3;
      float wave=.5+.5*sin(phase+.75*sin(time*.57+seed.w*8.));
      float flash=pow(wave,6.);
      flare=smoothstep(.60,.98,intensity)*(.26+.74*flash);
      gl_PointSize=max(8.,zoom*(9.+nearLayer*3.+intensity*11.+flare*7.));
      tint=mix(vec3(.56,.71,1.),vec3(.85,.91,1.),seed.w);
      tint=mix(tint,vec3(1.,.82,.54),smoothstep(.884,.946,seed.w));
      glow=(.38+.68*intensity)*(.60+.36*wave+.33*flash)*(.85+nearLayer*.15);
    }`));
   gl.attachShader(sky,shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    uniform sampler2D openness;
    varying vec2 at;
    varying vec3 tint;
    varying float glow,flare;
    void main(){
      vec2 q=abs(gl_PointCoord-.5)*2.;
      float r2=dot(q,q);
      float allow=smoothstep(.04,.96,texture2D(openness,at).a);
      float core=exp(-r2*108.);
      float halo=.18*exp(-r2*7.);
      float spike=exp(-q.x*26.-q.y*3.9)+.77*exp(-q.y*31.-q.x*5.);
      float alpha=allow*glow*(core+halo+.7*flare*spike);
      gl_FragColor=vec4(mix(tint,vec3(1.),.27*core),alpha);
    }`));
   gl.linkProgram(sky);
   if(!gl.getProgramParameter(sky,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sky));
   const args=Object.fromEntries(['scale','offset','plate','time','zoom','openness'].map(k=>[k,gl.getUniformLocation(sky,k)]));
   const id=gl.getAttribLocation(sky,'seed');
   let seed=675341;
   function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   const count=1680,points=new Float32Array(count*4);
   for(let n=0;n<count;n++){
     points.set([random()*Math.PI*2,Math.sqrt(452*452+random()*(1700*1700-452*452)),random(),random()],n*4);
   }
   const stars=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,stars);gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
   return (i,time,w,h,sx,sy,ox,oy)=>{
     gl.useProgram(sky);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,masks[i]);
     gl.uniform1i(args.openness,1);
     gl.uniform2f(args.scale,sx/w,sy/h);gl.uniform2f(args.offset,ox,oy);
     gl.uniform2f(args.plate,w,h);gl.uniform1f(args.time,time);
     gl.uniform1f(args.zoom,canvas.width*sx/w);
     gl.bindBuffer(gl.ARRAY_BUFFER,stars);gl.enableVertexAttribArray(id);
     gl.vertexAttribPointer(id,4,gl.FLOAT,false,0,0);
     gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
     gl.drawArrays(gl.POINTS,0,count);
     gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
     if(id!==loc)gl.disableVertexAttribArray(id);
     gl.useProgram(prog);
   };
 }
 const skyPass=makeSky();
 function closeAt(t){
   const s=t%15.6;
   let k=0;
   for(const start of [1.48,5.32,5.72,9.73,13.96]){
     const f=s-start;
     if(f>=0&&f<.285)k=Math.max(k,f<.097?f/.097:f<.14?1:1-(f-.14)/.145);
   }
   return k*k*(3-2*k);
 }
 return function render(i,time,x,y,on,dimensions){
   const img=photos[i],w=img.naturalWidth,h=img.naturalHeight;
   const {sx,sy,ox,oy}=dimensions;
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[i]);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,layers[i][0].mat);
   gl.uniform2f(U.size,w,h);gl.uniform2f(U.scale,sx/w,sy/h);gl.uniform2f(U.offset,ox,oy);
   gl.uniform2f(U.gaze,x*.72+.09*Math.sin(time*.8),y*.74+.06*Math.cos(time*1.7));
   gl.uniform1f(U.pose,i);gl.uniform1f(U.t,time);gl.uniform1f(U.amplitude,on?1:0);
   gl.uniform1f(U.blink,on?closeAt(time):0);
   gl.disable(gl.BLEND);
   gl.uniform4f(U.box,0,0,w,h);gl.uniform1f(U.pass,0);gl.uniform1f(U.band,0);flat();
   if(!on)return;
   gl.enable(gl.BLEND);
   skyPass(i,time,w,h,sx,sy,ox,oy);
   for(const pass of [1,2]){
     gl.uniform1f(U.pass,pass);
     for(const layer of layers[i]){
       gl.bindTexture(gl.TEXTURE_2D,layer.mat);
       gl.uniform1f(U.band,layer.key);gl.uniform1f(U.axis,layer.axis);
       gl.uniform4f(U.box,...layer.box);layer.draw();
     }
   }
   gl.disable(gl.BLEND);
 };
})

