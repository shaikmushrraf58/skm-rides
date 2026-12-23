/* hero: the bike rides in along the dirt track once, brakes and stays parked at the lower right */
(function(){
  var hero=document.querySelector('.hero'),photo=hero&&hero.querySelector('img');
  if(!photo||!window.requestAnimationFrame)return;
  // photo is 1672 x 941; the bike picture is 1168 x 652, tyres on line 636, wheelbase 1.42 m
  var PW=1672,PH=941,IW=1168,IH=652,GY=636,M=436,HZ=440;
  var W=[{x:247,y:502,r:137,a:35},{x:866,y:490,r:147,a:-66}];
  var keep=[[[195,508],[232,500],[228,456],[262,448],[287,468],[290,486],[348,474],[392,398],[402,400],[402,500],[215,534]],
    [[704,532],[712,450],[745,395],[826,338],[828,372],[850,440],[892,546],[868,554],[838,515],[806,512],[808,452],[790,438],[762,425],[742,450],[730,532]]];
  function cv(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c}
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
  // lift the bike off its black backdrop and light it like the photo: high clear sun, warm light from the ground
  function cut(img){
    var c=cv(IW,IH),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,IW,IH);
    var d=g.getImageData(0,0,IW,IH),p=d.data,n=IW*IH,out=new Uint8Array(n),st=[],i,x,y;
    function push(i){if(!out[i]&&Math.max(p[i*4],p[i*4+1],p[i*4+2])<17){out[i]=1;st.push(i)}}
    for(x=0;x<IW;x++){push(x);push(n-1-x)}for(y=0;y<IH;y++){push(y*IW);push(y*IW+IW-1)}
    while(st.length){i=st.pop();x=i%IW;if(x)push(i-1);if(x<IW-1)push(i+1);if(i>=IW)push(i-IW);if(i<n-IW)push(i+IW)}
    for(i=0;i<n;i++){
      x=i%IW;y=(i/IW)|0;var j=i*4,a=out[i]?0:255;
      if((x>698&&x<740&&y<53)||(x>896&&y>238&&y<258)||(x>788&&x<812&&y>158&&y<232&&p[j]>p[j+2]+14))a=0;
      W.forEach(function(w){if(Math.hypot(x-w.x,y-w.y)<w.r*.74){var m=Math.max(p[j],p[j+1],p[j+2]);a=Math.max(0,Math.min(255,(m-10)*8))}});
      var l=.3*p[j]+.59*p[j+1]+.11*p[j+2],t=y/IH,k=1.12-.24*t,s=.86,q=(rnd()-.5)*9,dust=Math.max(0,t-.6)*.55;
      var r=(l+(p[j]-l)*s)*k*1.02+9+q,e=(l+(p[j+1]-l)*s)*k+8+q,b=(l+(p[j+2]-l)*s)*k*.95+9+q;
      p[j]=r+(128-r)*dust;p[j+1]=e+(106-e)*dust;p[j+2]=b+(84-b)*dust;p[j+3]=a;
    }
    g.putImageData(d,0,0);return c;
  }
  function layers(src,k){
    function fit(c){var s=c;while(s.width*.5>c.width*k){var h=cv(s.width/2,s.height/2);h.getContext('2d').drawImage(s,0,0,h.width,h.height);s=h}return s}
    var b=cv(IW,IH),g=b.getContext('2d');g.drawImage(src,0,0);
    W.forEach(function(w,i){g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(w.x,w.y,w.r+7,0,7);g.fill();g.restore();
      g.save();g.beginPath();keep[i].forEach(function(q,n){g[n?'lineTo':'moveTo'](q[0],q[1])});g.closePath();g.clip();g.beginPath();g.arc(w.x,w.y,w.r+8,0,7);g.clip();g.drawImage(src,0,0);g.restore()});
    // shadow: the bike's own outline, softened
    var s=cv(IW/4,IH/4),q=s.getContext('2d');q.filter='blur(3px)';q.drawImage(src,0,0,IW/4,IH/4);W.forEach(function(w){q.globalAlpha=.6;q.beginPath();q.arc(w.x/4,w.y/4,w.r/4,0,7);q.fill()});q.globalAlpha=1;q.filter='none';
    q.globalCompositeOperation='source-in';q.fillStyle='#17100c';q.fillRect(0,0,IW,IH);
    return {body:fit(b),shade:s,wheels:W.map(function(w){
      var c=cv(300,300),q=c.getContext('2d'),z=Math.PI/180;
      for(var i=0;i<3;i++){q.save();q.translate(150,150);q.rotate(i*120*z);q.beginPath();q.moveTo(0,0);q.arc(0,0,w.r+1,(w.a-.4)*z,(w.a+120.4)*z);q.closePath();q.clip();q.drawImage(src,-w.x,-w.y);q.restore()}
      return fit(c)})};
  }
  function puff(rgb){
    var c=cv(128,128),g=c.getContext('2d');
    for(var i=0;i<46;i++){var a=rnd()*6.3,d=rnd()*34,r=12+rnd()*18,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,h=g.createRadialGradient(x,y,0,x,y,r);
      h.addColorStop(0,'rgba('+rgb+',.2)');h.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=h;g.fillRect(0,0,128,128)}
    return c;
  }
  function start(img){
    var cvs=document.createElement('canvas');cvs.className='ride';cvs.setAttribute('aria-hidden','true');photo.after(cvs);
    var g=cvs.getContext('2d'),src=cut(img),haze=puff('214,188,158'),earth=puff('96,72,52'),L,A,B,dpr,s,ox,oy,top,size,gy,f,k,from,to,parked=false;
    function measure(){
      var w=hero.clientWidth,h=hero.clientHeight,pos=getComputedStyle(photo).objectPosition.split(' ').map(parseFloat);
      s=Math.max(w/PW,h/PH);ox=(w-PW*s)*pos[0]/100;oy=(h-PH*s)*pos[1]/100;
      // wide screens: near wheel track. Narrow screens: far wheel track, smaller with the same perspective
      gy=w/s<900?698:795;size=450*(gy-HZ)/(795-HZ);f=size/IW;
      var l=-ox/s,r=(w-ox)/s;
      to=Math.min(1385,r-size*.55);from=l-size*.62;
      dpr=Math.min(2,window.devicePixelRatio||1);top=Math.max(0,Math.floor(oy+(gy-size*.75)*s));
      cvs.style.top=top+'px';cvs.width=Math.ceil(w*dpr);cvs.height=Math.ceil((h-top)*dpr);cvs.style.width=w+'px';cvs.style.height=h-top+'px';
      k=f*s*dpr;L=layers(src,k);A=cv(IW*k+60,IH*k+40);B=cv(A.width,A.height);
    }
    // the ground under a tyre, so both wheels meet the same stones one after the other
    function ground(x){return 4+Math.sin(x*.071)*2.1+Math.sin(x*.163+1.3)*1.5+Math.sin(x*.031+.4)*2.4}
    var S;
    function reset(){S={t:0,x:from,v:0,turn:0,yf:0,yr:0,vf:0,vr:0,hf:0,hr:0,dust:[],due:0}}
    function plan(){var v=2.75*M*f,T=2.8;return {v:v,T:T,c:Math.max(0,(to-from-v*T/2)/v)}}
    var P;
    function tick(dt){
      var q=(S.t-P.c)/P.T,v=q<=0?P.v:q>=1?0:P.v*(1-q*q*(3-2*q)),brake=q>0&&q<1?4*q*(1-q):0,m=v/P.v;
      var dx=v*dt;S.x=q>=1?to:S.x+dx;S.v=v;S.turn+=dx/f/142;S.t+=dt;
      S.hr=ground(S.x+(247-IW/2)*f);S.hf=ground(S.x+(866-IW/2)*f);
      var w=14,z=.36;
      S.vf+=(w*w*(S.hf*1.2+brake*10-S.yf)-2*z*w*S.vf)*dt;S.yf+=S.vf*dt;
      S.vr+=(w*w*(S.hr*1.2-brake*5-S.yr)-2*z*w*S.vr)*dt;S.yr+=S.vr*dt;
      S.due+=dt*(m*62+brake*m*50);
      while(S.due>1){S.due--;var fr=rnd()<.25,stone=rnd()<.16;
        S.dust.push({x:S.x+((fr?866:225)-IW/2)*f+(rnd()-.5)*14,y:gy-2,vx:v*(stone?-.1:.22)-rnd()*70,vy:-(stone?70+rnd()*90:8+rnd()*30),n:0,life:stone?.5:1+rnd()*1.1,r:(fr?9:13)+rnd()*9,a:(fr?.4:.85)*(.45+.55*m),rot:rnd()*6.3,stone:stone,front:rnd()<.45})}
      S.dust=S.dust.filter(function(d){d.n+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.stone)d.vy+=520*dt;else{d.vx*=1-1.5*dt;d.vy*=1-1.3*dt}return d.n<d.life&&(!d.stone||d.y<gy+5)});
    }
    function dust(front){
      S.dust.forEach(function(d){if(d.front!==front)return;var t=d.n/d.life;
        if(d.stone){g.globalAlpha=.8;g.fillStyle='#6f5a48';g.beginPath();g.arc(d.x,d.y,1.3,0,7);g.fill();return}
        var r=d.r*(1+t*3.4)*size/450;g.save();g.globalAlpha=d.a*Math.min(1,t*7)*(1-t)*(1-t);g.translate(d.x,d.y-r*.3);g.scale(1.35,.8);g.rotate(d.rot);g.drawImage(haze,-r,-r,r*2,r*2);g.restore()});
      g.globalAlpha=1;
    }
    function draw(){
      var X=k/f,a=A.getContext('2d'),b=B.getContext('2d'),i,n;
      a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,A.width,A.height);a.setTransform(k,0,0,k,30,20);a.imageSmoothingQuality='high';
      // a camera shutter: moving wheels and bodywork smear, a stopped bike is sharp
      var arc=S.v/80/f/142,N=arc>.01?7:1;
      W.forEach(function(w,j){var h=j?S.hf:S.hr;a.globalCompositeOperation='lighter';a.globalAlpha=1/N;
        for(i=0;i<N;i++){a.save();a.translate(w.x,w.y+h);a.rotate(S.turn-arc*i/N);a.drawImage(L.wheels[j],-150,-150,300,300);a.restore()}});
      a.globalAlpha=1;a.globalCompositeOperation='source-over';
      var tilt=(S.yf-S.yr)/619;a.save();a.translate(247,502+S.yr);a.rotate(tilt);a.translate(-247,-502);a.drawImage(L.body,0,0,IW,IH);a.restore();
      var smear=S.v/120*X;n=smear>.6?Math.min(6,Math.ceil(smear)+1):1;
      b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,B.width,B.height);b.globalCompositeOperation='lighter';b.globalAlpha=1/n;
      for(i=0;i<n;i++)b.drawImage(A,n>1?-smear*(i/(n-1)-.5):0,0);
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cvs.width,cvs.height);
      g.setTransform(X,0,0,X,ox*dpr,(oy-top)*dpr);
      // cast shadow on the track, then the dark contact under each tyre
      g.save();g.translate(S.x,gy-3);g.transform(f,0,f*.13,-f*.17,0,0);g.translate(-IW/2,-GY);g.globalAlpha=.62;g.drawImage(L.shade,0,0,IW,IH);g.restore();
      [[556,430,22,.34],[247,105,17,.95],[866,110,17,.95]].forEach(function(e){g.save();g.translate(S.x+(e[0]-IW/2)*f,gy-1);g.scale(f,f*e[2]/e[1]);
        var r=g.createRadialGradient(0,0,0,0,0,e[1]);r.addColorStop(0,'rgba(20,13,9,'+e[3]+')');r.addColorStop(.5,'rgba(20,13,9,'+e[3]*.55+')');r.addColorStop(1,'rgba(20,13,9,0)');g.fillStyle=r;g.beginPath();g.arc(0,0,e[1],0,7);g.fill();g.restore()});
      dust(false);
      g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(B,(ox+(S.x)*s)*dpr-IW/2*k-30,(oy-top+gy*s)*dpr-GY*k-20);g.restore();
      // a little loose earth banks up around the tyres
      [247,866].forEach(function(x){g.save();g.globalAlpha=.55;g.translate(S.x+(x-IW/2)*f,gy-1);g.scale(1,.13);g.drawImage(earth,-62*f,-62*f,124*f,124*f);g.restore()});
      dust(true);
    }
    function settle(){reset();S.t=1e3;S.x=to;P=plan();S.hr=ground(to+(247-IW/2)*f);S.hf=ground(to+(866-IW/2)*f);S.yf=S.hf*1.2;S.yr=S.hr*1.2;parked=true;draw()}
    measure();
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)settle();
    else{
      reset();P=plan();var last=0,left=0;
      requestAnimationFrame(function step(t){
        if(parked)return;
        left+=Math.min(.05,last?(t-last)/1000:0);last=t;while(left>=1/240){tick(1/240);left-=1/240}
        draw();if(S.t<P.c+P.T+2.4)requestAnimationFrame(step);else parked=true;
      });
    }
    var w0=hero.clientWidth;addEventListener('resize',function(){if(Math.abs(hero.clientWidth-w0)<2&&!parked)return;w0=hero.clientWidth;measure();settle()});
  }
  function load(){var i=new Image();i.onload=function(){setTimeout(function(){start(i)},350)};i.src='/assets/WhatsApp%20Image%202026-12-22%20at%203.24.29%20PM.jpeg'}
  if(photo.complete&&photo.naturalWidth)load();else photo.addEventListener('load',load,{once:true});
})();
