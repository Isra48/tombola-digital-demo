/* Tómbola Digital · demo con la interfaz "Un cierre de altura".
   El modo se toma de <body data-modo="nieve | etapas">. Datos de ejemplo: nada se guarda. */
(function(){
  var MODO=document.body.dataset.modo||'nieve';
  var $=function(id){ return document.getElementById(id); };
  var stage=$('stage');
  // El escenario ocupa toda la ventana en unidades de diseño (base 1920 × 1080). Si la pantalla es más ancha o más
  // alta que 16:9, sobra espacio (EX, EY por lado) y el CSS reacomoda los grupos con --ex / --ey.
  var W=1920, H=1080, EX=0, EY=0, CX=996, CY=417;      // CX, CY: centro de la ruleta
  function fitStage(){
    var k=Math.min(innerWidth/1920, innerHeight/1080);
    W=innerWidth/k; H=innerHeight/k; EX=(W-1920)/2; EY=(H-1080)/2; CX=EX+996; CY=EY+417;
    stage.style.width=W+'px'; stage.style.height=H+'px';
    stage.style.setProperty('--ex', EX+'px'); stage.style.setProperty('--ey', EY+'px'); stage.style.setProperty('--fall', (H+130)+'px');
    stage.style.transform='translate(-50%,-50%) scale('+k+')';
  }
  addEventListener('resize', fitStage); fitStage();

  var first=['Ana','Luis','Sofía','Diego','Paola','Jorge','Valeria','Carlos','María','Andrés','Fernanda','Ricardo','Elena','Hugo','Lucía','Mateo','Regina','Iván','Camila','Óscar','Daniela','Emilio','Ximena','Raúl','Natalia','Sergio','Mariana','Pablo','Renata','Tomás','Karla','Adrián','Julia','Marco','Alicia','Rubén'];
  var last=['García','Hernández','López','Ramírez','Morales','Martínez','Torres','Pérez','Rodríguez','Vargas','Cruz','Flores','Gómez','Díaz','Reyes','Mendoza','Ortiz','Castillo','Ruiz','Aguilar','Chávez','Romero','Salazar','Navarro','Guzmán','Rojas','Luna','Campos','Vega','Ríos'];
  var pool=[], e=10000; first.forEach(function(f){ last.forEach(function(l,j){ pool.push({n:f+' '+l, e:e++}); pool.push({n:f+' '+last[(j+7)%last.length]+' '+l[0]+'.', e:e++}); }); });
  var cats=[
    {name:'Tarjetas', prizes:[{n:'Tarjeta $500',t:200,q:200},{n:'Tarjeta $1,000',t:120,q:120},{n:'Tarjeta $2,000',t:60,q:60}]},
    {name:'Electrónica', prizes:[{n:'Audífonos',t:80,q:80},{n:'Bocina',t:60,q:60},{n:'Tablet',t:40,q:40},{n:'Smart TV 50"',t:20,q:20}]},
    {name:'Hogar', prizes:[{n:'Cafetera',t:60,q:60},{n:'Licuadora',t:50,q:50},{n:'Freidora',t:40,q:40}]},
    {name:'Experiencias', prizes:[{n:'Cena para dos',t:30,q:30},{n:'Día de spa',t:20,q:20},{n:'Viaje a la playa',t:10,q:10}]}
  ];
  var QTYS=[1,2,3,5,10,20];
  var ci=0, pi=0, qi=0, turns=0, pending=null, winners=[], N=24;
  var wheel=$('wheel'), tint=$('tint'), pointer=$('pointer');
  var names=document.createElement('div'); names.className='names'; wheel.appendChild(names);   // grupo de nombres: un solo desenfoque al girar
  var ICO_OK='<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="16.5" fill="#fdfdfa"/><path d="M9.5 17.2l4.6 4.6 9.4-10" fill="none" stroke="#1d8a2d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_NO='<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="16.5" fill="#fdfdfa"/><path d="M11 11l11 11M22 11L11 22" fill="none" stroke="#6b7686" stroke-width="4.2" stroke-linecap="round"/></svg>';

  // Sonido de la tómbola 2025: música de fondo en bucle (con botón) y efecto de ganador.
  var SFX=(function(){
    var bg=new Audio('ui/audio/background.mp3'), win=new Audio('ui/audio/winner.mp3'), on=true, btn=$('music');
    bg.loop=true; bg.preload='auto'; bg.volume=.55; win.preload='auto';
    function paint(){ btn.classList.toggle('off', !on||bg.paused); btn.setAttribute('aria-pressed', String(on&&!bg.paused)); }
    function start(){ if(!on) return; bg.play().then(paint, function(){ paint(); }); }
    // Los navegadores bloquean el audio hasta la primera interacción: se intenta al cargar y, si no, al primer clic o tecla.
    function first(){ removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); if(bg.paused) start(); }
    addEventListener('pointerdown', first, true); addEventListener('keydown', first, true);
    btn.onclick=function(ev){ ev.stopPropagation(); if(bg.paused){ on=true; start(); } else { on=false; bg.pause(); paint(); } };
    start(); paint();
    return { win:function(){ win.currentTime=0; win.play().catch(function(){}); } };
  })();

  function rnd(n){ return Math.floor(Math.random()*n); }
  function num(n){ return n.toLocaleString('es-MX'); }
  function cur(){ return cats[ci].prizes[pi]; }
  function qty(){ return Math.min(QTYS[qi], cur().q, pool.length); }
  function take(k){ var out=[]; for(var i=0;i<k;i++){ out.push(pool.splice(rnd(pool.length),1)[0]); } return out; }
  function short(n){ var p=n.split(' '); return p[0]+' '+p[1][0]+'.'; }
  // Reduce la letra solo si el texto no cabe en el ancho disponible.
  function fit(el, max, base){ el.style.fontSize=base+'px'; var w=el.offsetWidth; if(w>max){ el.style.fontSize=Math.floor(base*max/w)+'px'; } }
  function setVal(id, txt){ var el=$(id); if(el.textContent!==txt){ el.textContent=txt; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); } fit(el, 318, 42); }

  function setN(n){ N=n; var st=360/N, g=[];
    for(var i=0;i<N;i++){ g.push((i%2?'#ffffffb8':'#bcd6f38c')+' '+(i*st)+'deg '+((i+1)*st)+'deg'); }
    tint.style.background='conic-gradient(from '+(-st/2)+'deg, '+g.join(', ')+')';
    tint.style.webkitMaskImage=tint.style.maskImage='radial-gradient(circle, transparent 0 46px, #000 47px)';
    wheel.style.transitionDuration='0ms'; clearWheel(true);
  }
  // La ruleta está vacía antes de cada sorteo; los nombres entran al girar.
  function clearWheel(now){
    var old=wheel.querySelectorAll('.seg'); if(now){ old.forEach(function(s){ s.remove(); }); return; }
    old.forEach(function(s){ s.classList.remove('win'); s.classList.add('out'); }); setTimeout(function(){ old.forEach(function(s){ s.remove(); }); }, 420);
  }
  function drawWheel(people, paso){
    wheel.querySelectorAll('.seg').forEach(function(s){ s.remove(); });
    people.forEach(function(p,i){ var s=document.createElement('div'); s.className='seg'+(paso?' in':''); if(paso){ s.style.animationDelay=(i*paso)+'ms'; } s.innerHTML='<span></span>'; s.firstChild.textContent=short(p.n); s.style.transform='rotate('+(i*(360/N)-90)+'deg)'; names.appendChild(s); });
  }
  function filler(k){ var out=[], used={}; while(out.length<k){ var p=pool[rnd(pool.length)]; if(!used[p.e]){ used[p.e]=1; out.push(p);} } return out; }
  function card(w,i){ return '<div class="gift'+(i<12?'':' lite')+'" style="--i:'+Math.min(i,17)+'"><div class="name">'+w.n+'</div><div class="emp">#'+w.e+'</div></div>'; }

  function render(bump){
    var p=cur();
    setVal('cVal', cats[ci].name); setVal('pVal', p.n);
    while(qi>0 && QTYS[qi]>p.q) qi--;
    setVal('qVal', 'x'+QTYS[qi]+(QTYS[qi]===1?' Ganador':' Ganadores'));
    $('spin').disabled=p.q<=0||!!pending;
    $('spin').textContent=p.q<=0?'AGOTADO':'¡GIRAR!';
    $('sNum').innerHTML=num(p.q)+'<small>/'+num(p.t)+'</small>';
    $('stock').classList.toggle('zero', !p.q);
    $('inGame').textContent=num(pool.length);
    if(bump){ ['sNum','inGame'].forEach(function(id){ $(id).classList.remove('bump'); void $(id).offsetWidth; $(id).classList.add('bump'); }); }
    var list=winners.filter(function(w){ return w.c===ci&&w.p===pi; });
    $('chest').hidden=list.length===0; $('chestN').textContent=list.length;
    $('hallS').textContent=p.n+' · '+cats[ci].name+' · '+list.length+(list.length===1?' ganador':' ganadores');
    $('hallG').innerHTML=list.map(card).join('');
  }
  function modal(on){ document.body.classList.toggle('modal', on); }
  // El salón de ganadores se abre entre bruma y ventisca: la niebla cruza desde el botón, y el título y las
  // tarjetas salen de ella desenfocados; al cerrar se disuelve rápido (abrir lento, cerrar corto).
  var calma=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bruma(){
    var m=$('mist'); if(calma) return;
    m.querySelectorAll('b').forEach(function(b){ b.remove(); });
    for(var i=0;i<46;i++){ var b=document.createElement('b'), t=4+Math.random()*9;
      b.style.cssText='left:'+(18+Math.random()*90)+'%;top:'+(Math.random()*96)+'%;width:'+t+'px;height:'+t+'px;--dx:'+(-(260+Math.random()*520))+'px;--dy:'+(40+Math.random()*190)+'px;animation-delay:'+Math.round(Math.random()*380)+'ms;animation-duration:'+Math.round(900+Math.random()*500)+'ms';
      m.appendChild(b); }
    m.classList.remove('go'); void m.offsetWidth; m.classList.add('go');
  }
  $('mist').addEventListener('animationend', function(ev){ if(ev.target===this){ this.classList.remove('go'); } });
  $('chest').onclick=function(){ var h=$('hall'); h.classList.remove('bye'); h.hidden=false; $('hallG').scrollTop=0; modal(true); bruma(); };
  function closeHall(){ var h=$('hall'); if(h.hidden||h.classList.contains('bye')) return;
    modal(false); if(calma){ h.hidden=true; return; }
    h.classList.add('bye'); setTimeout(function(){ h.hidden=true; h.classList.remove('bye'); }, 230); }
  $('hallX').onclick=closeHall;
  document.addEventListener('keydown', function(ev){ if(ev.key==='Escape'){ closeHall(); } });

  function step(what, d){ if(pending) return;
    if(what==='c'){ ci=(ci+d+cats.length)%cats.length; pi=0; }
    else if(what==='p'){ var n=cats[ci].prizes.length; pi=(pi+d+n)%n; }
    else { var opts=QTYS.filter(function(q){ return q<=Math.max(1,cur().q); }).length; qi=(qi+d+opts)%opts; }
    render(); }
  [['cPrev','c',-1],['cNext','c',1],['pPrev','p',-1],['pNext','p',1],['qPrev','q',-1],['qNext','q',1]].forEach(function(a){ $(a[0]).onclick=function(){ step(a[1],a[2]); }; });

  var preSpin=null;
  // Gira la ruleta hasta dejar a `person` bajo la flecha; el nombre revelado es el que quedó ahí.
  function spinOnce(person, dur, cb){
    var slot=rnd(N), people=filler(N-1); people.splice(slot,0,person);
    var vacia=!wheel.querySelector('.seg');
    function go(){
      drawWheel(people, vacia ? (dur>3000?26:10) : 0);
      wheel.classList.add('fast');
      setTimeout(function(){ wheel.classList.remove('fast'); }, dur*0.5);
      turns+=dur>3000?14:dur<1200?4:6;
      wheel.style.transitionDuration=dur+'ms';
      wheel.style.transform='rotate('+(turns*360-slot*(360/N))+'deg)';
      setTimeout(function(){
        wheel.querySelectorAll('.seg')[slot].classList.add('win'); SFX.win();
        pointer.classList.remove('tick'); void pointer.offsetWidth; pointer.classList.add('tick');
        setTimeout(cb, dur>3000?750:dur<1200?190:330);
      }, dur+60);
    }
    if(preSpin){ preSpin(people, dur, go); } else { go(); }
  }
  $('spin').onclick=function(){
    var k=qty(); if(!k||pending) return;
    var picked=take(k); pending=picked.map(function(p){ return {p:p, out:false}; });
    render();
    if(k===1){ spinOnce(picked[0], 4500, showReveal); return; }
    // Ráfaga: un giro corto por cada ganador; cada nombre cae de verdad bajo la flecha.
    var rapido=k>5, giro=rapido?900:1500;      // con más de 5 ganadores, cada giro de la ráfaga es más corto
    var i=0; document.body.classList.add('rafaga'); $('streak').hidden=false; $('streakL').innerHTML=''; $('streakT').textContent='Ráfaga 0/'+k;
    (function next(){
      if(i===k){ setTimeout(showReveal, 700); return; }
      spinOnce(picked[i], giro, function(){
        i++; $('streakT').textContent='Ráfaga '+i+'/'+k;
        $('streakL').insertAdjacentHTML('afterbegin','<div class="si"><i>'+(i<10?'0':'')+i+'</i>'+picked[i-1].n+'<small>#'+picked[i-1].e+'</small></div>');
        setTimeout(next, rapido?50:120);
      });
    })();
  };
  function showReveal(){
    var p=cur(), h, box=$('rbox');
    if(pending.length===1){
      var w=pending[0].p;
      box.className='rbox';
      h='<div class="rtit">GANADOR</div><div class="who"><span id="who">'+w.n+'</span></div>'+
        '<div class="sub"><span>#'+w.e+'</span><i>●</i><b>'+p.n+'</b></div>'+
        '<button class="rb ok" id="ok">'+ICO_OK+'CONFIRMAR</button><button class="rb no" id="no">'+ICO_NO+'NO RECLAMÓ</button>';
    } else {
      var vivos=pending.filter(function(x){ return !x.out; }).length, k=pending.length;
      box.className='rbox lote';
      h='<div class="rtit"><span>'+k+' GANADORES · <em>'+p.n+'</em></span></div>'+
        '<div class="batch'+(k<=5?' cards':'')+'" style="--cols:'+(k===2?2:k<=5?3:k<=10?2:4)+'; --fs:'+(k===2?58:k===3?44:36)+'px">'+
        pending.map(function(x,i){ return '<div class="bi'+(x.out?' off':'')+'"><div class="n">'+x.p.n+'</div><div class="r"><span>#'+x.p.e+'</span><button data-i="'+i+'">'+(x.out?'↩ Deshacer':'✕ No reclamó')+'</button></div></div>'; }).join('')+
        '</div><button class="rb ok" id="ok">'+ICO_OK+'CONFIRMAR '+vivos+(vivos===1?' GANADOR':' GANADORES')+'</button>';
    }
    var open=!$('reveal').hidden;
    box.innerHTML=h; $('reveal').hidden=false; modal(true);
    if(open){ box.style.animation='none'; box.classList.add('quieto'); } else { box.style.animation=''; }
    var who=$('who'); if(who){ fit(who, 900, 108); }
    // Tarjetas (2 a 5 ganadores): el nombre va grande y solo se reduce si no cabe en su tarjeta.
    box.querySelectorAll('.cards .n').forEach(function(n){ if(n.scrollWidth>n.clientWidth){ n.style.fontSize=Math.floor(parseFloat(getComputedStyle(n).fontSize)*n.clientWidth/n.scrollWidth)+'px'; } });
    $('ok').onclick=function(){ finish(); };
    var no=$('no'); if(no){ no.onclick=function(){
      if(no.classList.contains('arm')){ pending[0].out=true; finish(); }
      else { no.classList.add('arm'); no.innerHTML='¿SEGURO?<small>clic otra vez</small>'; } }; }
    box.querySelectorAll('.bi button').forEach(function(b){ b.onclick=function(){ var x=pending[+b.dataset.i]; x.out=!x.out; showReveal(); }; });
  }
  function finish(){
    pending.forEach(function(x){ if(!x.out){ winners.unshift({n:x.p.n,e:x.p.e,c:ci,p:pi}); cur().q--; } });
    pending=null; $('reveal').hidden=true; $('streak').hidden=true; document.body.classList.remove('rafaga'); modal(false);
    clearWheel();
    render(true);
  }

  // ── Modo A · Nieve: los nombres caen como copos y entran en espiral a la ruleta ──
  if(MODO==='nieve'){
    var snow=$('snow');
    var name=function(){ return pool[rnd(pool.length)].n; };
    // Columnas a los lados de la ruleta para no tapar el centro.
    var colX=function(){ var m=EX*.55; return Math.random()<.5 ? 12+Math.random()*(m+440) : W-490-m+Math.random()*(m+290); };
    var CRISTAL='<svg viewBox="0 0 20 20"><path d="M10 1.5v17M2.6 5.75l14.8 8.5M17.4 5.75L2.6 14.25M10 5L7.6 2.9M10 5l2.4-2.1M10 15l-2.4 2.1M10 15l2.4 2.1M5.7 7.5L2.7 8.4M5.7 7.5L5 4.4M14.3 12.5l3 .9M14.3 12.5l.7 3.1M14.3 7.5l3-.9M14.3 7.5l.7-3.1M5.7 12.5l-3 .9M5.7 12.5L5 15.6"/></svg>';
    for(var i=0;i<52;i++){
      var d=Math.random();                                     // profundidad: 0 lejos, 1 cerca
      var f=document.createElement('div'); f.className='flake'; f.innerHTML='<span><i>'+CRISTAL+'</i><b></b></span>';
      f.querySelector('b').textContent=name(); f.querySelector('b').style.fontWeight='inherit';
      f.style.left=colX()+'px'; f.style.fontSize=(14+d*8)+'px'; f.style.opacity=.5+d*.5; f.style.zIndex=Math.round(d*10);
      f.style.animationDuration=(30-d*13+Math.random()*4)+'s'; f.style.animationDelay=(-Math.random()*34)+'s';
      f.firstChild.style.setProperty('--sw', (8+Math.random()*16)+'px'); f.firstChild.style.animationDuration=(2.6+Math.random()*2.6)+'s';
      f.addEventListener('animationiteration', function(ev){ if(ev.target!==ev.currentTarget) return; ev.target.querySelector('b').textContent=name(); ev.target.style.left=colX()+'px'; });
      snow.appendChild(f);
    }
    preSpin=function(people, dur, go){
      var big=dur>3000, D=big?750:420;
      people.slice(0, big?24:10).forEach(function(p,i){
        var s=document.createElement('div'); s.className='fly'; s.textContent=p.n;
        var sx=Math.random()<.5 ? Math.random()*(EX+480) : W-EX-480+Math.random()*(EX+400), sy=Math.random()*H*.9;
        var r0=Math.hypot(sx-CX, sy-CY), a0=Math.atan2(sy-CY, sx-CX), kf=[];
        // Espiral: el radio se cierra mientras el nombre gira en el mismo sentido que la ruleta.
        for(var k=0;k<=14;k++){ var t=k/14, rr=r0*Math.pow(1-t,1.3), a=a0+t*Math.PI*2.6;
          kf.push({ transform:'translate('+(CX+rr*Math.cos(a))+'px,'+(CY+rr*Math.sin(a))+'px) translate(-50%,-50%) scale('+(1-.7*t)+')', opacity:t<.85?1:(1-t)/.15 }); }
        stage.appendChild(s);
        s.animate(kf, { duration:D, delay:i*(big?14:8), easing:'cubic-bezier(.4,0,.9,.6)', fill:'both' }).onfinish=function(){ s.remove(); };
      });
      go();
    };
  }

  // ── Modo B · Dos etapas: muro con todos, una luz elige 24 finalistas y luego gira la ruleta ──
  if(MODO==='etapas'){
    var wall=$('wall'), tiles=$('tiles');
    // Nevada de ambiente (sin nombres) dibujada en un canvas detrás de la interfaz.
    (function(){
      var cv=document.createElement('canvas'), g=cv.getContext('2d'); cv.width=Math.round(W); cv.height=Math.round(H); $('snow').appendChild(cv);
      var dot=document.createElement('canvas'); dot.width=dot.height=64;
      var dg=dot.getContext('2d'), gr=dg.createRadialGradient(32,32,0,32,32,32);
      gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.35,'rgba(255,255,255,.95)'); gr.addColorStop(.6,'rgba(214,232,252,.55)'); gr.addColorStop(1,'rgba(150,190,240,0)');
      dg.fillStyle=gr; dg.fillRect(0,0,64,64);
      function nuevo(arriba){ var d=Math.random(), cristal=Math.random()<.16;
        return { x:Math.random()*W, y:arriba?-30:Math.random()*H, d:d, r:cristal?7+d*11:2.2+d*5.5, v:26+d*62+Math.random()*14, f:Math.random()*6.28, w:.5+Math.random()*1.1, a:10+d*26, rot:Math.random()*6.28, vr:(Math.random()-.5)*1.2, c:cristal, s:cristal?sello(7+d*11, d):null }; }
      var copos=[]; for(var i=0;i<170;i++) copos.push(nuevo(false));
      // La sombra difuminada es lo caro: cada cristal se dibuja una sola vez en su propio lienzo (x2 para que
      // no pierda nitidez) y en cada cuadro solo se estampa girado.
      function sello(r, d){ var m=Math.ceil(r+10), s=document.createElement('canvas'); s.width=s.height=m*4; s.m=m;
        var g=s.getContext('2d'); g.scale(2,2); g.translate(m,m); g.lineWidth=1.2+d*1.1; g.lineCap='round';
        g.strokeStyle='#fff'; g.shadowColor='rgba(70,125,205,.75)'; g.shadowBlur=10;
        g.beginPath(); for(var k=0;k<6;k++){ var an=k*Math.PI/3, cx=Math.cos(an), sy=Math.sin(an);
          g.moveTo(0,0); g.lineTo(cx*r, sy*r);
          var bx=cx*r*.58, by=sy*r*.58, l=r*.34;
          g.moveTo(bx,by); g.lineTo(bx+Math.cos(an+.9)*l, by+Math.sin(an+.9)*l); g.moveTo(bx,by); g.lineTo(bx+Math.cos(an-.9)*l, by+Math.sin(an-.9)*l); }
        g.stroke(); return s; }
      function cristal(c){ var m=c.s.m; g.save(); g.translate(c.px, c.y); g.rotate(c.rot); g.globalAlpha=.55+c.d*.45; g.drawImage(c.s, -m, -m, m*2, m*2); g.restore(); }
      function pinta(dt, t){
        if(cv.width!==Math.round(W)||cv.height!==Math.round(H)){ var fx=W/cv.width, fy=H/cv.height; copos.forEach(function(c){ c.x*=fx; c.y*=fy; }); cv.width=Math.round(W); cv.height=Math.round(H); }
        g.clearRect(0,0,W,H);
        for(var i=0;i<copos.length;i++){ var c=copos[i]; c.y+=c.v*dt; c.rot+=c.vr*dt; c.px=c.x+Math.sin(t*c.w+c.f)*c.a;
          if(c.y>H+30){ copos[i]=c=nuevo(true); c.px=c.x; }
          if(c.c){ cristal(c); } else { g.globalAlpha=.5+c.d*.5; g.drawImage(dot, c.px-c.r, c.y-c.r, c.r*2, c.r*2); } }
        g.globalAlpha=1; }
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){ pinta(0,0); return; }
      var prev=0; requestAnimationFrame(function loop(ms){ var dt=Math.min(.05, (ms-prev)/1000); prev=ms;
        if(!document.body.classList.contains('modal') && wall.hidden){ pinta(dt, ms/1000); }
        requestAnimationFrame(loop); });
    })();
    preSpin=function(people, dur, go){
      if(dur<3000 && $('streakT').textContent.indexOf('Ráfaga 0/')!==0){ go(); return; }   // en ráfaga el muro sale solo en el primer giro
      var list=pool.slice(), ids={}; people.forEach(function(p){ ids[p.e]=1; if(list.indexOf(p)<0) list.push(p); });
      list.sort(function(){ return Math.random()-.5; });
      tiles.className='tiles'; tiles.innerHTML=list.map(function(p){ return '<div data-e="'+p.e+'">'+short(p.n)+'</div>'; }).join('');
      $('wallT').textContent=num(list.length)+' participantes en juego';
      wall.style.opacity='1'; wall.hidden=false;
      var cells=tiles.children, sweep=setInterval(function(){
        tiles.querySelectorAll('.hot').forEach(function(c){ c.classList.remove('hot'); });
        for(var k=0;k<90;k++){ cells[rnd(cells.length)].classList.add('hot'); }
      }, 90);
      setTimeout(function(){
        clearInterval(sweep); tiles.querySelectorAll('.hot').forEach(function(c){ c.classList.remove('hot'); });
        tiles.classList.add('done');
        for(var i=0;i<cells.length;i++){ if(ids[cells[i].dataset.e]) cells[i].classList.add('fin'); }
        $('wallT').textContent='★ '+N+' finalistas ★';
      }, 1900);
      setTimeout(function(){ wall.style.opacity='0'; drawWheel(people, 14); }, 3500);
      setTimeout(function(){ wall.hidden=true; go(); }, 4000);
    };
  }

  setN(24); render();
  if(document.fonts&&document.fonts.ready){ document.fonts.ready.then(function(){ render(); }); }
  // Para pruebas desde la consola: TB.demo(n) deja n ganadores ya confirmados en el primer premio.
  window.TB={ pool:pool, setN:function(n){ if(!pending) setN(n); }, demo:function(n){ if(pending) return;
    winners.filter(function(w){ return w.c===0&&w.p===0; }).forEach(function(w){ pool.push({n:w.n,e:w.e}); });
    winners=winners.filter(function(w){ return !(w.c===0&&w.p===0); });
    ci=0; pi=0; var p=cur(); p.q=p.t-n;
    take(n).forEach(function(x){ winners.push({n:x.n,e:x.e,c:0,p:0}); });
    render(true); } };
})();
