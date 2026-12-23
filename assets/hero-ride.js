/* hero: the bike rides in along the Zanskar road once, from far away, then stays parked near the camera */
(function(){
  var hero=document.querySelector('.hero'),photo=hero&&hero.querySelector('img');
  if(!photo||!window.requestAnimationFrame)return;
  // photo is 1000 x 667 units; the bike picture is 1168 x 652 with its tyres on line 636
  var U=1000,V=U*2/3,IW=1168,GY=636,CH=1000,GC=800;
  // x, line the tyres follow, length of a 3 m lane dash there: all measured from the photograph
  var road=[[-60,398,12],[4,410,15],[24,414,15],[44,421,17],[69,430,21],[101,439,26],[144,450,35],[205,466,50],[293,487,78],[388,509,113],[444,520,137],[530,540,174],[618,560,213],[745,590,272],[835,611,315],[905,626,350]];
  function cv(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c}
  function poly(g,p){g.beginPath();p.forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1])});g.closePath()}
  function at(x,n){for(var i=1;i<road.length-1&&x>road[i][0];i++);var a=road[i-1],b=road[i];return a[n]+(b[n]-a[n])*(x-a[0])/(b[0]-a[0])}
  function line(x){return (at(x-30,1)+at(x-15,1)+at(x,1)+at(x+15,1)+at(x+30,1))/5}
  function size(x){return (line(x)-386)*1.13}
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
      // overcast mountain light, softer colour and a little grain, so it belongs to the photograph
      var l=.3*p[j]+.59*p[j+1]+.11*p[j+2],k=.95-.2*y/652,n2=((i*7919)%13-6)*.7;
      p[j]=(l+(p[j]-l)*.8)*k+8+n2;p[j+1]=(l+(p[j+1]-l)*.8)*k+8+n2;p[j+2]=(l+(p[j+2]-l)*.8)*k*1.02+10+n2;p[j+3]=a;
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
    var stage=document.createElement('div'),track=document.createElement('div'),bike=document.createElement('canvas');
    stage.className='ride';track.className='ride-stage';stage.setAttribute('aria-hidden','true');
    track.appendChild(bike);stage.appendChild(track);photo.after(stage);
    var src=cut(img),L,g,u,from,to,way,T,done=false,t0=0;
    function measure(){
      var h=hero.getBoundingClientRect(),t=track.getBoundingClientRect();u=t.width/U;
      var l=(h.left-t.left)/u,r=(h.right-t.left)/u,x,d=0;
      to=835;while(to+size(to)*.52>r&&to>100)to-=3;
      from=Math.max(-30,l-size(Math.max(l,0))*.5);
      way=[[from,0]];for(x=from+1;x<to;x++){d+=3/at(x,2);way.push([x,d])}way.push([to,d+3/at(to,2)]);
      T=Math.max(3800,Math.min(7500,2600+way[way.length-1][1]*110));
      var px=size(to)*u*Math.min(2,window.devicePixelRatio||1),k=px/IW;
      bike.width=Math.ceil(px);bike.height=Math.ceil(CH*k);bike.style.width=size(to)*u+'px';
      L=layers(src,k);g=bike.getContext('2d');g.imageSmoothingQuality='high';
    }
    function draw(p,sec){
      // even road speed, then a long smooth brake to a stop
      var c=.45,m=2/(1+c),q=p<c?m*p:m*(p-(p-c)*(p-c)/(2*(1-c))),v=p<c?1:(1-p)/(1-c);
      var all=way[way.length-1][1],d=all*q,i=1;while(i<way.length-1&&way[i][1]<d)i++;
      var a=way[i-1],b=way[i],x=p>=1?to:a[0]+(b[0]-a[0])*Math.min(1,(d-a[1])/(b[1]-a[1]));
      var z=size(x)/size(to),k=bike.width/IW,sx=.5+.42*Math.min(1,Math.max(0,x/600)),slope=(line(x+40)-line(x-40))/80;
      var bump=v*(Math.sin(sec*23)*1.6+Math.sin(sec*37+1)*1.1),dive=p>c&&p<1?Math.sin(Math.PI*(p-c)/(1-c))*.012:0,turn=-(all-d)/.33;
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bike.width,bike.height);
      g.setTransform(k*z*sx,k*z*sx*slope*.88,0,k*z,k*IW/2,k*GC);g.translate(-IW/2,-GY);
      [[560,500,34,.55],[247,150,18,.6],[866,155,18,.6]].forEach(function(e){g.save();g.translate(e[0],GY);g.scale(1,e[2]/e[1]);var r=g.createRadialGradient(0,0,0,0,0,e[1]);r.addColorStop(0,'rgba(6,7,9,'+e[3]+')');r.addColorStop(.55,'rgba(6,7,9,'+e[3]*.6+')');r.addColorStop(1,'rgba(6,7,9,0)');g.fillStyle=r;g.beginPath();g.arc(0,0,e[1],0,7);g.fill();g.restore()});
      W.forEach(function(w,i){var f=Math.min(1,v*1.6);g.save();g.translate(w.x,w.y);g.rotate(turn);
        g.globalAlpha=1;if(f<1)g.drawImage(L.wheels[i].sharp,-150,-150,300,300);g.globalAlpha=f;if(f>0)g.drawImage(L.wheels[i].fast,-150,-150,300,300);g.restore()});
      g.save();g.translate(866,490);g.rotate(dive);g.translate(-866,-490+bump);g.drawImage(L.body,0,0,IW,652);g.restore();
      bike.style.transform='translate('+(x-size(to)/2)*u+'px,'+(line(x)*u-GC/IW*size(to)*u)+'px)';
    }
    measure();
    function step(t){t0=t0||t;var p=Math.min(1,(t-t0)/T);draw(p,(t-t0)/1000);if(p<1)requestAnimationFrame(step);else done=true}
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){done=true;draw(1,0)}else{draw(0,0);requestAnimationFrame(step)}
    var w=hero.clientWidth;addEventListener('resize',function(){if(Math.abs(hero.clientWidth-w)<2&&!done)return;w=hero.clientWidth;measure();if(done)draw(1,0)});
  }
  function load(){var i=new Image();i.onload=function(){start(i)};i.src='/assets/WhatsApp%20Image%202026-12-22%20at%203.24.29%20PM.jpeg'}
  if(photo.complete&&photo.naturalWidth)load();else photo.addEventListener('load',load,{once:true});
})();
