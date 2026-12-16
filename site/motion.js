(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Set();
  const animated = (element, frames, params) => {
    if (reduced.matches || !element.animate) return;
    const instance = element.animate(frames, params);
    running.add(instance);
    const cleanup = () => running.delete(instance);
    instance.onfinish = instance.oncancel = cleanup;
  };
  const ease = 'cubic-bezier(.21,.7,.18,1)';
  function enter(element, delay = 0, delta = 16) {
    animated(element, [
      {opacity:0, transform:'translateY('+delta+'px)'},
      {opacity:1, transform:'translateY(0)'}
    ], {duration:365, delay, easing:ease, fill:'backwards'});
  }

  // A signal connects the AI core to the corresponding project example.
  const satellites=all('.satellite');
  const packets=all('.packet');
  function signal(index,delay=0){
    animated(packets[index],[
      {opacity:0,strokeDashoffset:'14'},
      {opacity:1,offset:.24},
      {opacity:1,offset:.82},
      {opacity:0,strokeDashoffset:'-100'}
    ],{duration:890,easing:'linear',delay});
    animated(satellites[index].querySelector('svg'),[
      {filter:'brightness(1)'},{filter:'brightness(1.6)',offset:.55},{filter:'brightness(1)'}
    ],{duration:540,delay:delay+530});
  }
  all('.intro > *').forEach((element,i)=>enter(element,i*48));
  const visual = one('.aura') || one('.core');
  if(visual) enter(visual,0,8);
  satellites.forEach((link,i)=>{
    enter(link.querySelector('svg'),50*i,10);
    signal(i,220+i*355);
    link.addEventListener('pointerenter',()=>signal(i));
    link.addEventListener('focus',()=>signal(i));
  });
  if ('IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        const el=entry.target;
        reveals.unobserve(el);
        if(el.id==='work') all('.project').forEach((card,i)=>enter(card,48*i,20));
        else enter(el);
      }
    },{threshold:.05});
    all('#work, .explain, .chatbox, .studio-deck, #sobre, #experiencia, .foot-top').forEach(el=>reveals.observe(el));
  }
  all('[data-mode]').forEach(b=>b.addEventListener('click',()=>{
    all('.project').forEach((card,i)=>enter(card,45*i,8));
  }));
  all('.project').forEach(b=>b.addEventListener('click',()=>enter(one('dialog .modal'),0,10)));
  all('.jobs details').forEach(el=>el.addEventListener('toggle',()=>{
    if (el.open) enter(el.querySelector('p'),0,6);
  }));

  // The decorative light only moves when a walkthrough is on screen.
  const zone=one('.demo-zone');
  if ('IntersectionObserver' in window) {
    const light=new IntersectionObserver(([entry])=>zone.classList.toggle('in-view',entry.isIntersecting));
    light.observe(zone);
  } else zone.classList.add('in-view');

  // One clock per demo. Manual pause and temporary loss of visibility are separate.
  function player({panel,toggle,steps,bars,waits,phase,select,paint,still}) {
    const end=waits.length;
    let frame=-1, timer, startedAt=0, remaining=0;
    let playing=false, auto=true, inView=false;

    function updateControl(){
      const ended=frame===end;
      const label=ended?'Rever':playing?'Pausar':frame===0&&remaining===waits[0]?'Reproduzir':'Continuar';
      toggle.querySelector('span').textContent=label;
      toggle.querySelector('use').setAttribute('href',ended?'#replay':playing?'#pause':'#play');
      panel.dataset.running=String(playing);
    }
    function show(next,motion=true,focus=null){
      const previous=frame;
      frame=next;
      remaining=waits[frame]||0;
      panel.style.setProperty('--beat',remaining+'ms');
      bars.forEach((item,i)=>{
        item.classList.toggle('lit',i<=frame);
        item.classList.toggle('current-segment',i===frame && frame<end && !reduced.matches);
      });
      steps.forEach((button,i)=>{
        const active=phase(frame)===i;
        button.setAttribute('aria-pressed',String(active));
        if(motion && active && phase(previous)!==i){
          animated(button.querySelector('svg'),[
            {transform:'scale(.75)'},{transform:'scale(1.22)',offset:.52},{transform:'scale(1)'}
          ],{duration:300,easing:ease});
        }
      });
      paint(frame,previous,motion,focus);
      updateControl();
    }
    function schedule(){
      clearTimeout(timer);
      playing=frame<end;
      updateControl();
      if(!playing)return;
      startedAt=performance.now();
      timer=setTimeout(()=>{
        playing=false;
        show(frame+1);
        schedule();
      },remaining);
    }
    function pause(){
      if(!playing)return;
      clearTimeout(timer);
      remaining=Math.max(0,remaining-(performance.now()-startedAt));
      playing=false;
      updateControl();
    }
    function visibility(){
      if(document.hidden || !inView){pause();return;}
      if(auto && !playing && frame<end && !reduced.matches)schedule();
    }
    steps.forEach((button,i)=>button.addEventListener('click',()=>{
      auto=false;
      pause();
      show(select(i));
    }));
    toggle.addEventListener('click',()=>{
      if(playing){auto=false;pause();return;}
      auto=true;
      if(frame===end)show(0);
      schedule();
    });
    show(reduced.matches?still:0,false);
    if ('IntersectionObserver' in window) {
      const observer=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting)inView=false;
        else if(entry.intersectionRatio>=.45)inView=true;
        visibility();
      },{threshold:[0,.45]});
      observer.observe(panel);
    }
    document.addEventListener('visibilitychange',visibility);
    reduced.addEventListener('change',()=>{
      if(reduced.matches){pause();show(still,false);}
      else visibility();
    });
    return (frame,node)=>{
      auto=false;
      pause();
      show(frame,true,node);
    };
  }

  const messages=all('#conversa p');
  const phaseOf=n=>Number(messages[n]?.dataset.phase);
  player({
    panel:one('.chatbox'),toggle:one('#playback'),steps:all('#agentes .stages button'),
    bars:all('.chat-progress i'),waits:[1620,1260,1200,1860,1020],still:5,
    phase:phaseOf,select:index=>messages.filter(m=>Number(m.dataset.phase)<=index).length-1,
    paint(n,previous,motion){
      messages.forEach((bubble,i)=>{
        bubble.setAttribute('aria-hidden',String(i>n));
        bubble.classList.toggle('pending',i===n+1);
        if(!motion || i>n || (i<=previous && n!==0))return;
        const x=bubble.classList.contains('outbound')?14:-14;
        animated(bubble,[
          {opacity:0,transform:'translate('+x+'px,6px) scale(.94)'},
          {opacity:1,transform:'translate(0,0) scale(1.02)',offset:.72},
          {opacity:1,transform:'none'}
        ],{duration:265,delay:Math.max(0,i-previous-1)*58,easing:ease,fill:'backwards'});
      });
    }
  });

  const deck=one('.studio-deck');
  const agents=all('.specialist');
  const branches=all('.branches g');
  const actions=[
    [0,['analista'],'Analista','Localiza as falas, as pausas e o rosto da professora.'],
    [1,['roteiro'],'Roteirista','Abre a aula com “Como pedir um café em inglês?”'],
    [2,['imagem','designer','arte'],'Três agentes em paralelo','O diretor de imagem enquadra a professora, o designer destaca “coffee” e o diretor de arte cria a cena da xícara.'],
    [3,['editor'],'Editor','Sincroniza o corte, a legenda e o som da xícara no pires.'],
    [3,['revisor'],'Revisor de corte','Confere o inglês, a imagem e o ritmo da edição.'],
    [4,['trilha'],'Compositor','Cria a trilha no ritmo dos cortes.'],
    [4,['mix'],'Mixador','Equilibra voz e efeitos. A música baixa durante a fala.'],
    [5,['revisor'],'Revisor final','Confere o áudio e o arquivo vertical em MP4.'],
    [5,[],'Produtor · Reel pronto','Entrega o vídeo e a copy do post. “Could I get a coffee, please?” Que bebida você pediria em inglês?']
  ];
  const visuals={
    imagem:'Enquadra a professora em 9:16 e ajusta o zoom a cada fala.',
    designer:'Sincroniza a legenda e destaca a palavra “coffee”.',
    arte:'Cria uma cena de apoio com a xícara de café.'
  };
  const output=one('#studio-output');
  const inspect=player({
    panel:deck,toggle:one('#studio-play'),steps:all('.studio-steps button'),
    bars:all('.studio-progress i'),waits:[1740,1860,2820,1740,1440,1320,1620,1500],still:8,
    phase:n=>actions[n]?.[0],select:i=>[0,1,2,3,5,8][i],
    paint(n,previous,motion,focus){
      const [,group,title,copy]=actions[n];
      const active=focus?[focus.dataset.agent]:group;
      deck.dataset.view=String(n);
      agents.forEach((node,i)=>{
        const on=active.includes(node.dataset.agent);
        node.setAttribute('aria-pressed',String(on));
        branches[i].classList.toggle('live',on);
        if(on)branches[i].parentNode.append(branches[i]);
        if(on && motion) animated(node,[
          {scale:'.97'},{scale:'1.035',offset:.55},{scale:'1'}
        ],{duration:360,easing:ease});
      });
      const visual=focus && visuals[focus.dataset.agent];
      output.querySelector('h3').textContent=visual?focus.textContent:title;
      output.querySelector('p').textContent=visual||copy;
      if(motion){
        enter(output,0,5);
        animated(one('.producer'),[
          {filter:'brightness(1.45)'},{filter:'brightness(1)'}
        ],{duration:450});
      }
    }
  });
  agents.forEach(node=>node.addEventListener('click',()=>{
    const frame=actions.findIndex(([,roles])=>roles.includes(node.dataset.agent));
    inspect(frame,node);
  }));
  reduced.addEventListener('change',()=>{
    if(reduced.matches)running.forEach(a=>a.cancel());
  });
})();
