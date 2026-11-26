(() => {
  const $ = (s) => document.querySelector(s);
  const progressBar = $('#progressBar');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;
  if (window.Lenis && !reducedMotion) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, smoothTouch: false, wheelMultiplier: 0.9 });
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    if (window.gsap && window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
  }
  const scrollTo = (target) => {
    const node = document.querySelector(target);
    if (!node) return;
    if (lenis) lenis.scrollTo(node, { offset: 0, duration: 1.2 });
    else node.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  window.addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progressBar.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
  }, { passive: true });
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href'); if (href && href.length > 1) { e.preventDefault(); scrollTo(href); }
  }));

  // Reveal choreography: GSAP when available, IntersectionObserver fallback otherwise.
  if (window.gsap && window.ScrollTrigger && !reducedMotion) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('.reveal').forEach((el, i) => gsap.fromTo(el, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', delay: (i % 3) * .06, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
    gsap.fromTo('.invitation-card', { y: 65, rotate: 5, opacity: 0 }, { y: 0, rotate: 1.5, opacity: 1, duration: 1.25, ease: 'power3.out', scrollTrigger: { trigger: '.invitation-card', start: 'top 82%', once: true } });
  } else {
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.style.opacity = 1; e.target.style.transform = 'none'; io.unobserve(e.target); } }), { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(el => { el.style.opacity = 0; el.style.transform = 'translateY(22px)'; el.style.transition = 'opacity .7s ease, transform .7s ease'; io.observe(el); });
  }

  // Procedural 3D coffee stage. The scroll position controls the cup, the pour and the split.
  const canvas = $('#coffeeCanvas');
  const fallback = $('#canvasFallback');
  let renderer, scene, camera, cupA, cupB, pourA, pourB, beanGroup, steamGroup, dust;
  let sceneProgress = 0, pointerX = 0, pointerY = 0, frameId;
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
  const smooth = (a,b,v) => { const x=clamp((v-a)/(b-a)); return x*x*(3-2*x); };
  const makeCup = (THREE) => {
    const group = new THREE.Group();
    const ceramic = new THREE.MeshStandardMaterial({ color: 0xe9dfd0, roughness: .22, metalness: .08 });
    const points = [new THREE.Vector2(0,.03),new THREE.Vector2(.29,.03),new THREE.Vector2(.34,.08),new THREE.Vector2(.40,.24),new THREE.Vector2(.48,.64),new THREE.Vector2(.49,.78),new THREE.Vector2(.46,.82),new THREE.Vector2(.43,.77),new THREE.Vector2(.38,.28),new THREE.Vector2(.31,.12),new THREE.Vector2(0,.12)];
    const body = new THREE.Mesh(new THREE.LatheGeometry(points, 64), ceramic); body.castShadow = true; body.receiveShadow = true; group.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.475,.025,12,64), new THREE.MeshStandardMaterial({color:0xf3e9d9,roughness:.2})); rim.rotation.x=Math.PI/2; rim.position.y=.79; group.add(rim);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(.425,64), new THREE.MeshStandardMaterial({color:0x28140d,roughness:.16,metalness:.05})); coffee.rotation.x=-Math.PI/2; coffee.position.y=.755; group.add(coffee);
    const crema = new THREE.Mesh(new THREE.TorusGeometry(.35,.018,10,64), new THREE.MeshStandardMaterial({color:0x9a6036,roughness:.25})); crema.rotation.x=Math.PI/2; crema.position.y=.76; group.add(crema);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.23,.065,16,48), ceramic); handle.rotation.y=Math.PI/2; handle.position.set(.48,.46,0); group.add(handle);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(.64,.67,.075,64), new THREE.MeshStandardMaterial({color:0xd9cbb8,roughness:.25})); saucer.position.y=-.025; group.add(saucer);
    const saucerLine = new THREE.Mesh(new THREE.TorusGeometry(.57,.012,8,64), new THREE.MeshStandardMaterial({color:0xb18b64,metalness:.55,roughness:.25})); saucerLine.rotation.x=Math.PI/2; saucerLine.position.y=.016; group.add(saucerLine);
    group.userData.coffee = coffee; group.userData.crema = crema; return group;
  };
  const createPour = (THREE, color=0xb87842) => {
    const material = new THREE.MeshBasicMaterial({color, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false});
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.035,.018,1,12,1,true), material); mesh.visible=false; scene.add(mesh); return mesh;
  };
  const positionStream = (THREE, mesh, from, to, progress, width=1) => {
    const p = clamp(progress); mesh.visible = p > .02;
    if (!mesh.visible) return;
    const length = Math.max(.05, from.distanceTo(to)*p);
    mesh.position.copy(from).lerp(to,p/2);
    mesh.scale.set(width,length,width);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), to.clone().sub(from).normalize());
    mesh.material.opacity = .86 * smooth(0,.12,p) * (1-smooth(.88,1,p)*.12);
  };
  function init3D() {
    if (!window.THREE || !canvas) { if(fallback) fallback.style.display='block'; return; }
    const THREE = window.THREE;
    try {
      renderer = new THREE.WebGLRenderer({canvas, antialias: innerWidth > 700, alpha:true, powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.7));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.useLegacyLights = false; // the light intensities below are written for physically based lighting
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
      scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x1a100b,.045);
      camera = new THREE.PerspectiveCamera(34, canvas.clientWidth/canvas.clientHeight,.1,100); camera.position.set(0,2.4,8.6); camera.lookAt(0,.45,0);
      scene.add(new THREE.HemisphereLight(0xeed9bd,0x26130b,2.0));
      const key = new THREE.PointLight(0xffc58a,90,18); key.position.set(-3,5,4); scene.add(key);
      const rim = new THREE.PointLight(0xb86a38,70,14); rim.position.set(3,2,-3); scene.add(rim);
      const front = new THREE.DirectionalLight(0xffead5,1.2); front.position.set(1,3,6); scene.add(front);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(8,64),new THREE.MeshBasicMaterial({color:0x1c100a,transparent:true,opacity:.5})); floor.rotation.x=-Math.PI/2; floor.position.y=-.18; scene.add(floor);
      cupA=makeCup(THREE); cupA.position.set(0,-.05,0); cupA.scale.setScalar(1.12); scene.add(cupA);
      cupB=makeCup(THREE); cupB.position.set(0,-.05,0); cupB.scale.setScalar(1.12); cupB.visible=false; scene.add(cupB);
      pourA=createPour(THREE,0xc98b55); pourB=createPour(THREE,0xe1ad73);
      beanGroup=new THREE.Group(); scene.add(beanGroup);
      const beanGeo=new THREE.SphereGeometry(.09,12,9); beanGeo.scale(1.5,.7,1);
      const beanMat=new THREE.MeshStandardMaterial({color:0x5a2e18,roughness:.48});
      for(let i=0;i<24;i++){const b=new THREE.Mesh(beanGeo,beanMat);const a=i/24*Math.PI*2;b.position.set(Math.cos(a)* (1.6+Math.random()*.5),Math.sin(a*2)*.55+.6,Math.sin(a)*(1.1+Math.random()*.5));b.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);b.userData={a,r:b.position.length(),speed:.25+Math.random()*.5};beanGroup.add(b);}
      steamGroup=new THREE.Group(); scene.add(steamGroup);
      for(let j=0;j<3;j++){const pts=[];for(let k=0;k<18;k++){const t=k/17;pts.push(new THREE.Vector3(Math.sin(t*5+j*1.8)*(.08+t*.12),t*1.15+.75,Math.cos(t*4+j)*.08));}const curve=new THREE.CatmullRomCurve3(pts);const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.012,5,false),new THREE.MeshBasicMaterial({color:0xe8c7a3,transparent:true,opacity:.23,depthWrite:false}));tube.position.x=(j-1)*.18;steamGroup.add(tube);}
      const dustGeo=new THREE.BufferGeometry();const dustPos=new Float32Array(420*3);for(let i=0;i<420;i++){dustPos[i*3]=(Math.random()-.5)*8;dustPos[i*3+1]=Math.random()*5-1;dustPos[i*3+2]=(Math.random()-.5)*5;}dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xd7a979,size:.018,transparent:true,opacity:.55}));scene.add(dust);
      if(fallback) fallback.style.display='none';
      if(window.gsap&&window.ScrollTrigger&&!reducedMotion){
        const proxy={p:0};
        gsap.to(proxy,{p:1,ease:'none',scrollTrigger:{trigger:'.pour-story',start:'top top',end:'bottom bottom',scrub:1.15,onUpdate:()=>{sceneProgress=proxy.p;}}});
        gsap.to('.scene-copy-one',{opacity:0,y:-25,scrollTrigger:{trigger:'.pour-story',start:'8% top',end:'24% top',scrub:true}});
        gsap.fromTo('.scene-copy-two',{opacity:0,y:25},{opacity:1,y:0,scrollTrigger:{trigger:'.pour-story',start:'25% top',end:'38% top',scrub:true}});
        gsap.to('.scene-copy-two',{opacity:0,y:-25,scrollTrigger:{trigger:'.pour-story',start:'43% top',end:'57% top',scrub:true}});
        gsap.fromTo('.scene-copy-three',{opacity:0,y:25},{opacity:1,y:0,scrollTrigger:{trigger:'.pour-story',start:'58% top',end:'72% top',scrub:true}});
      } else {
        window.addEventListener('scroll',()=>{const r=document.querySelector('.pour-story').getBoundingClientRect();sceneProgress=clamp(-r.top/(r.height-innerHeight));},{passive:true});
      }
      const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.15:1.6));renderer.setSize(w,h,false);};
      new ResizeObserver(resize).observe(canvas);
      canvas.addEventListener('pointermove',e=>{pointerX=(e.clientX/innerWidth-.5)*.5;pointerY=(e.clientY/innerHeight-.5)*.3;},{passive:true});
      const clock=new THREE.Clock();
      const render=()=>{frameId=requestAnimationFrame(render);const t=clock.getElapsedTime(),p=sceneProgress;
        const split=smooth(.46,.72,p),pour=smooth(.2,.43,p),finish=smooth(.72,.94,p);
        const separation=1.23*split;
        cupA.position.x=-separation;cupB.position.x=separation;cupB.visible=split>.06;
        cupA.position.y=-.05+Math.sin(t*1.2)*.025;cupB.position.y=-.05+Math.sin(t*1.2+1)*.025;
        cupA.rotation.y=Math.sin(t*.45)*.09 - split*.12;cupB.rotation.y=-Math.sin(t*.45)*.09+split*.12;
        const scale=1.12-(finish*.07);cupA.scale.setScalar(scale);cupB.scale.setScalar(scale);
        const centerX=(1-split)*0;
        const top=new THREE.Vector3(centerX,3.45,.05);
        const targetA=new THREE.Vector3(-separation,.77,.02),targetB=new THREE.Vector3(separation,.77,.02);
        const singleTarget=new THREE.Vector3(0,.77,.02);
        const streamTopA = new THREE.Vector3(-separation*.42,3.45,.05);
        const streamTopB = new THREE.Vector3(separation*.42,3.45,.05);
        positionStream(THREE,pourA,split>.04?streamTopA:top,split>.04?targetA:singleTarget,pour,split>.04?.78:1);
        if(split>.18){positionStream(THREE,pourB,streamTopB,targetB,smooth(.48,.82,p),.78);}
        else {pourB.visible=false;}
        beanGroup.rotation.y=t*.13*(1-p*.5);beanGroup.rotation.x=Math.sin(t*.2)*.12;beanGroup.children.forEach((b,i)=>{b.position.y+=Math.sin(t*.9+i)*.0009;b.rotation.x+=.002;b.rotation.z+=.001;});beanGroup.scale.setScalar(1-smooth(.18,.45,p)*.72);
        steamGroup.position.x=0;steamGroup.children.forEach((s,i)=>{s.material.opacity=(.2+Math.sin(t*1.3+i)*.06)*(1-smooth(.15,.38,p));s.position.y=Math.sin(t*.7+i)*.08;});
        dust.rotation.y=t*.018;dust.rotation.x=Math.sin(t*.1)*.06;
        camera.position.x+=(pointerX*.7-camera.position.x*.0)*.025;camera.position.y+=(2.4-pointerY*.5-camera.position.y)*.025;camera.lookAt(0,.5,0);
        renderer.render(scene,camera);
      };render();
    } catch(err){console.warn('3D scene could not start:',err);if(fallback)fallback.style.display='block';}
  }
  let threeTries=0;const waitForThree=()=>{if(window.THREE)init3D();else if(++threeTries>75){console.warn('Three.js did not load; showing the fallback cup.');if(fallback)fallback.style.display='block';}else setTimeout(waitForThree,80);};waitForThree();

  // A tiny, synthesized ambient tone; audio begins only after an explicit tap.
  let audioCtx=null,oscillators=[],soundOn=false;
  const soundToggle=$('#soundToggle'),soundLabel=$('#soundLabel');
  soundToggle?.addEventListener('click',e=>{e.preventDefault();
    if(!soundOn){try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();const master=audioCtx.createGain();master.gain.value=.018;master.connect(audioCtx.destination);[130.81,164.81,196].forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=f;g.gain.value=.22/(i+1);o.connect(g);g.connect(master);o.start();oscillators.push(o);});soundOn=true;soundLabel.textContent='SOUND ON';}catch(_){soundLabel.textContent='UNAVAILABLE';}}
    else{oscillators.forEach(o=>{try{o.stop()}catch(_){}});oscillators=[];audioCtx?.close();audioCtx=null;soundOn=false;soundLabel.textContent='SOUND OFF';}
  });

  const toast=$('#toast'),note=$('#responseNote');let toastTimer;
  const showToast=(msg)=>{toast.textContent=msg;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),3200);};
  $('#yesButton')?.addEventListener('click',()=>{note.textContent='That would make me really happy. You choose a day and a cozy place, and I’ll be there. ♡';showToast('Coffee together sounds lovely. ☕');launchConfetti();});
  $('#maybeButton')?.addEventListener('click',()=>{note.textContent='Of course. No rush at all — the invitation stays open whenever you feel like it. ♡';showToast('No pressure. The invitation stays open.');});
  function launchConfetti(){if(reducedMotion)return;const colors=['#c49363','#eee5d7','#8a5739','#d7a979'];for(let i=0;i<42;i++){const el=document.createElement('i');el.textContent=i%4===0?'✳':'·';el.style.cssText=`position:fixed;z-index:60;left:${Math.random()*100}vw;top:-20px;color:${colors[i%colors.length]};font-size:${10+Math.random()*18}px;pointer-events:none;transition:transform ${2+Math.random()*2}s cubic-bezier(.1,.7,.2,1),opacity 2.8s linear`;document.body.appendChild(el);requestAnimationFrame(()=>{el.style.transform=`translate(${(Math.random()-.5)*160}px,${innerHeight+80}px) rotate(${Math.random()*500}deg)`;el.style.opacity='0';});setTimeout(()=>el.remove(),4300);}}
})();
