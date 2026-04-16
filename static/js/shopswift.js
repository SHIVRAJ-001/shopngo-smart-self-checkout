
/* ShopSwift – Main JS */
// Particle background
(function(){
  const cv=document.getElementById('bgCanvas');
  if(!cv)return;
  const ctx=cv.getContext('2d');
  let W,H,pts=[];
  function resize(){W=cv.width=window.innerWidth;H=cv.height=window.innerHeight}
  window.addEventListener('resize',resize);resize();
  function Pt(){this.x=Math.random()*W;this.y=Math.random()*H;this.vx=(Math.random()-.5)*.32;this.vy=(Math.random()-.5)*.32;this.r=Math.random()*1.3+.3}
  for(let i=0;i<80;i++)pts.push(new Pt());
  function draw(){ctx.clearRect(0,0,W,H);pts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle='rgba(41,121,255,.5)';ctx.fill()});for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.sqrt(dx*dx+dy*dy);if(d<130){ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.strokeStyle=`rgba(41,121,255,${.16*(1-d/130)})`;ctx.lineWidth=.6;ctx.stroke()}}requestAnimationFrame(draw)}
  draw();
})();

// Flash message auto-dismiss
document.addEventListener('DOMContentLoaded',function(){
  setTimeout(function(){
    document.querySelectorAll('.flash-item[data-auto]').forEach(function(el){
      el.style.transition='opacity .4s';el.style.opacity='0';
      setTimeout(()=>el.remove(),400);
    });
  },4500);
  // Payment method selection
  document.querySelectorAll('.pay-method').forEach(function(el){
    el.addEventListener('click',function(){
      document.querySelectorAll('.pay-method').forEach(x=>x.classList.remove('selected'));
      this.classList.add('selected');
      const r=this.querySelector('input[type=radio]');
      if(r)r.checked=true;
    });
  });
});
