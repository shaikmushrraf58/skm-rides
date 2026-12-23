/* hero: the bike rides in along the road once, then stays parked at the bend */
(function(){
  var hero=document.querySelector('.hero'),photo=hero&&hero.querySelector('img');
  if(!photo||!window.requestAnimationFrame)return;
  var U=1882,V=U*2/3,IW=1168,IH=700,GY=636;
  // x, wheel line, both in photo units measured on the front road
  var road=[[-200,735],[60,737],[300,757],[450,772],[600,782],[800,785],[1000,783],[1200,776],[1400,768],[1540,764]];
  // foreground slope and bushes that pass in front of the bike
  var near=[[0,556],[60,570],[110,592],[170,622],[205,640],[235,655],[243,690],[250,715],[258,745],[275,732],[300,728],[322,738],[328,760],[322,778],[350,782],[385,787],[420,797],[480,806],[560,815],[640,822],[690,812],[730,806],[790,800],[812,785],[838,764],[870,744],[895,737],[905,722],[930,702],[965,698],[1000,703],[1015,715],[1060,712],[1110,714],[1150,722],[1168,745],[1180,770],[1190,745],[1205,722],[1235,706],[1265,705],[1290,720],[1305,730],[1350,728],[1385,735],[1397,760],[1400,790],[1428,795],[1440,778],[1470,770],[1505,768],[1530,785],[1545,805],[1552,830],[1600,842],[1700,852],[1882,862]];
  function el(t,c){var e=document.createElement(t);e.className=c;e.setAttribute('aria-hidden','true');return e}
  function cv(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c}
  function at(x){for(var i=1;i<road.length-1&&x>road[i][0];i++);var a=road[i-1],b=road[i],t=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t}
  function size(x){return 140+120*Math.max(0,Math.min(1,(x-60)/1465))}
  function poly(g,p){g.beginPath();p.forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1])});g.closePath()}
  function edge(){
    var o=[],s=7;function r(){s=(s*16807)%2147483647;return s/2147483647-.5}
    near.forEach(function(b,i){var a=near[i-1];if(a){var n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(var k=1;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n+r()*4,a[1]+(b[1]-a[1])*k/n+r()*7])}o.push(b)});
    o.push([U,871],[0,871]);
    return 'polygon('+o.map(function(p){return (p[0]/U*100).toFixed(2)+'% '+((V-871+p[1])/V*100).toFixed(2)+'%'}).join(',')+')';
  }
  var W=[{x:247,y:502,r:137,a:35},{x:866,y:490,r:147,a:-66}];
  var keep=[[[195,508],[232,500],[228,456],[262,448],[287,468],[290,486],[348,474],[392,398],[402,400],[402,500],[215,534]],
    [[704,532],[712,450],[745,395],[826,338],[828,372],[850,440],[892,546],[868,554],[838,515],[806,512],[808,452],[790,438],[762,425],[742,450],[730,532]]];
  function cut(img){
    var c=cv(IW,652),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,IW,652);
    var d=g.getImageData(0,0,IW,652),p=d.data,n=IW*652,out=new Uint8Array(n),st=[],i,x,y;
    function dark(i){return Math.max(p[i*4],p[i*4+1],p[i*4+2])<17}
    function push(i){if(!out[i]&&dark(i)){out[i]=1;st.push(i)}}
    for(x=0;x<IW;x++){push(x);push(n-1-x)}for(y=0;y<652;y++){push(y*IW);push(y*IW+IW-1)}
    while(st.length){i=st.pop();x=i%IW;if(x)push(i-1);if(x<IW-1)push(i+1);if(i>=IW)push(i-IW);if(i<n-IW)push(i+IW)}
    for(i=0;i<n;i++){
      x=i%IW;y=(i/IW)|0;var j=i*4,a=out[i]?0:255;
      if((x>698&&x<740&&y<53)||(x>896&&y>238&&y<258)||(x>788&&x<812&&y>158&&y<232&&p[j]>p[j+2]+14))a=0;
      W.forEach(function(w){if(Math.hypot(x-w.x,y-w.y)<w.r*.74){var m=Math.max(p[j],p[j+1],p[j+2]);a=Math.max(0,Math.min(255,(m-10)*8))}});
      // dusk light: lower, cooler, less saturated, so it belongs to the photograph
      var l=.3*p[j]+.59*p[j+1]+.11*p[j+2],k=.8-.22*y/652;
      p[j]=(l+(p[j]-l)*.72)*k*.96+9;p[j+1]=(l+(p[j+1]-l)*.72)*k*.98+10;p[j+2]=(l+(p[j+2]-l)*.72)*k*1.03+13;p[j+3]=a;
    }
    g.putImageData(d,0,0);return c;
  }
  function layers(src,k){
    function fit(c){var s=c;while(s.width*.5>c.width*k){var h=cv(s.width/2,s.height/2);h.getContext('2d').drawImage(s,0,0,h.width,h.height);s=h}return s}
    var b=cv(IW,652),g=b.getContext('2d');g.drawImage(src,0,0);
    W.forEach(function(w,i){g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(w.x,w.y,w.r+7,0,7);g.fill();g.restore();
      g.save();poly(g,keep[i]);g.clip();g.beginPath();g.arc(w.x,w.y,w.r+8,0,7);g.clip();g.drawImage(src,0,0);g.restore()});
    return {body:fit(b),wheels:W.map(function(w){
      var s=cv(300,300),q=s.getContext('2d'),z=Math.PI/180,i;
      for(i=0;i<3;i++){q.save();q.translate(150,150);q.rotate(i*120*z);q.beginPath();q.moveTo(0,0);q.arc(0,0,w.r+1,(w.a-.4)*z,(w.a+120.4)*z);q.closePath();q.clip();q.drawImage(src,-w.x,-w.y);q.restore()}
      var f=cv(300,300),h=f.getContext('2d');
      for(i=0;i<16;i++){h.globalAlpha=1/(i+1);h.save();h.translate(150,150);h.rotate(i*7.5*z);h.drawImage(s,-150,-150);h.restore()}
      return {sharp:fit(s),fast:fit(f)}})};
  }
  function start(img){
    var stage=el('div','ride'),track=el('div','ride-stage'),bike=document.createElement('canvas'),fore=photo.cloneNode(false);
    fore.alt='';fore.removeAttribute('fetchpriority');fore.setAttribute('aria-hidden','true');fore.style.clipPath=edge();
    track.appendChild(bike);track.appendChild(fore);stage.appendChild(track);photo.after(stage);
    var src=cut(img),L,g,u,from,to,done=false,t0=0,T=7200;
    function measure(){
      var h=hero.getBoundingClientRect(),t=track.getBoundingClientRect();u=t.width/U;
      var l=(h.left-t.left)/u,r=(h.right-t.left)/u;
      to=1525;while(to+size(to)*.56>r&&to>200)to-=5;
      if(to<1400)to=Math.min(to,700);
      from=l>40?l-size(l)*.6:40;
      var px=size(to)*u*Math.min(2,window.devicePixelRatio||1),k=px/IW;
      bike.width=Math.ceil(px);bike.height=Math.ceil(IH*k);bike.style.width=size(to)*u+'px';
      L=layers(src,k);g=bike.getContext('2d');g.imageSmoothingQuality='high';
    }
    function draw(p,sec){
      // steady cruise, then a long smooth brake to a stop
      var c=.5,m=2/(1+c),q=p<c?m*p:m*(p-(p-c)*(p-c)/(2*(1-c))),v=p<c?1:(1-p)/(1-c);
      var x=from+(to-from)*q,s=size(x),y=at(x),k=bike.width/IW;
      var tilt=Math.atan2(at(x+45)-at(x-45),90)*.6,bump=v*(Math.sin(sec*23)*1.6+Math.sin(sec*37+1)*1.1);
      var dive=p>c&&p<1?Math.sin(Math.PI*Math.min(1,(p-c)/(1-c)))*.014:0;
      var turn=-(to-x)/(s*.121);
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bike.width,bike.height);g.setTransform(k,0,0,k,0,0);
      [[560,520,30,.5],[247,150,17,.6],[870,155,17,.6]].forEach(function(e){g.save();g.translate(e[0],GY+2);g.scale(1,e[2]/e[1]);var r=g.createRadialGradient(0,0,0,0,0,e[1]);r.addColorStop(0,'rgba(4,5,8,'+e[3]+')');r.addColorStop(.55,'rgba(4,5,8,'+e[3]*.6+')');r.addColorStop(1,'rgba(4,5,8,0)');g.fillStyle=r;g.beginPath();g.arc(0,0,e[1],0,7);g.fill();g.restore()});
      W.forEach(function(w,i){var f=Math.min(1,v*1.6);g.save();g.translate(w.x,w.y);g.rotate(turn);
        g.globalAlpha=1;if(f<1)g.drawImage(L.wheels[i].sharp,-150,-150,300,300);g.globalAlpha=f;if(f>0)g.drawImage(L.wheels[i].fast,-150,-150,300,300);g.restore()});
      g.save();g.translate(866,490);g.rotate(dive);g.translate(-866,-490+bump);g.drawImage(L.body,0,0,IW,652);g.restore();
      var z=s/size(to);
      bike.style.transform='translate('+(x*u-size(to)*u/2)+'px,'+((V-871+y)*u-GY*k*(size(to)*u/bike.width))+'px) rotate('+tilt+'rad) scale('+z+')';
    }
    bike.style.transformOrigin='50% '+GY/IH*100+'%';
    measure();
    function step(t){t0=t0||t;var p=Math.min(1,(t-t0)/T);draw(p,(t-t0)/1000);if(p<1)requestAnimationFrame(step);else done=true}
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){done=true;draw(1,0)}else{draw(0,0);requestAnimationFrame(step)}
    var w=hero.clientWidth;addEventListener('resize',function(){if(Math.abs(hero.clientWidth-w)<2&&!done)return;w=hero.clientWidth;measure();if(done)draw(1,0)});
  }
  function load(){var i=new Image();i.onload=function(){start(i)};i.src='/assets/WhatsApp%20Image%202026-12-22%20at%203.24.29%20PM.jpeg'}
  if(photo.complete&&photo.naturalWidth)load();else photo.addEventListener('load',load,{once:true});
})();
