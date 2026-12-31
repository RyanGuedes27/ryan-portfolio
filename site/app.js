const $=selector=>document.querySelector(selector);
const menu=$('.menu'), nav=$('nav');
function showMenu(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  menu.querySelector('use').setAttribute('href',open?'#close':'#list');
}
menu.onclick=()=>showMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))showMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){showMenu(false);menu.focus()}});
const modes=document.querySelectorAll('[data-mode]');
modes.forEach(b=>b.addEventListener('click',()=>{
  $('#work').classList.toggle('list',b.dataset.mode==='list');
  modes.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
}));
const data={
 noctor:{
  paragraphs:['Estou desenvolvendo a Noctor para que uma conversa no WhatsApp possa terminar com um horário marcado. O agente de IA identifica o que a pessoa precisa e consulta a agenda antes de sugerir uma vaga.',
  'Em um estúdio de Pilates, por exemplo, o agente pergunta se a pessoa já fez aulas. Para quem está começando, oferece uma turma iniciante e registra o horário escolhido pelo aluno.',
  'Para negócios que ainda não usam um sistema, o projeto inclui um painel de horários e clientes e dois aplicativos, um para alunos e outro para professores.']
 },
 tennis:{
  paragraphs:['Reconstruí em React Native e Expo o aplicativo da rede Fast Tennis, originalmente feito em FlutterFlow. Fui o único desenvolvedor do app, da definição da arquitetura à publicação na App Store e no Google Play.',
  'Os alunos podem agendar aulas, consultar créditos e gerenciar assinaturas e pagamentos. O aplicativo alcançou 1.700 usuários ativos por dia e cerca de 48 mil acessos mensais.'],
  href:'https://apps.apple.com/br/app/fast-tennis/id6446857218',link:'Ver na App Store'
 },
 oasis:{
  paragraphs:['No Estúdio Oasis, um agente produtor coordena nove especialistas. A partir da gravação de uma aula, eles preparam o roteiro, a edição vertical, as legendas, os efeitos sonoros e a trilha.',
  'Com o roteiro definido, imagem, design e arte avançam em paralelo. A composição começa após a revisão do corte. O produtor reúne o vídeo e a copy para publicação.'],
  href:'https://oasistudio.com.br/',link:'Visitar o site'
 }
};
const modal=$('dialog');
document.querySelectorAll('button.project').forEach(b=>b.addEventListener('click',()=>{
 const item=data[b.dataset.project];
 $('.art').replaceChildren(b.querySelector('.cover').cloneNode(true));
 const title=document.createElement('h2');title.id='project-name';title.textContent=b.querySelector('strong').textContent;
 const article=$('article');article.replaceChildren(title);
 for(const copy of item.paragraphs){const p=document.createElement('p');p.textContent=copy;article.append(p)}
 if(item.href){const a=document.createElement('a');Object.assign(a,{className:'pill solid',href:item.href,target:'_blank',rel:'noopener noreferrer',textContent:item.link});article.append(a)}
 const target={noctor:'#agentes',oasis:'#oasis'}[b.dataset.project];
 if (target && $(target)) {
   const demoLink=document.createElement('a');
   demoLink.href=target;
   demoLink.className='pill solid';
   demoLink.textContent='Ver simulação dos agentes';
   demoLink.addEventListener('click',()=>modal.close());
   if (item.href) {
     const site=article.querySelector('a');
     site.classList.remove('solid');
     site.before(demoLink);
   } else article.append(demoLink);
 }
 modal.showModal();modal.scrollTop=0;
}));
if(modal){
 $('.close').onclick=()=>modal.close();
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
}
const jobs=[
 ['Fast Tennis','Engenheiro de software pleno','Fev 2025 – Atual','Cuido do front-end web em Next.js e do aplicativo em React Native. Também participo da definição das APIs, das regras de negócio e das prioridades de cada versão.'],
 ['Fast Tennis','Desenvolvedor front-end júnior','Out 2023 – Fev 2025','Reconstruí o site B2B em Next.js, refatorei o painel administrativo e participei do desenvolvimento do aplicativo em FlutterFlow.'],
 ['Tecnologika Soluções','Estagiário de JavaScript e desenvolvedor júnior','Set 2022 – Out 2023','Comecei a trabalhar com React e TypeScript em projetos web. No fim do estágio, fui efetivado como desenvolvedor júnior.'],
 ['Empresta Bem Melhor','Técnico de infraestrutura de TI','Set 2021 – Set 2022','Antes de migrar para o desenvolvimento de software, trabalhei com infraestrutura de TI na Empresta Bem Melhor.']
];
$('.jobs').innerHTML=jobs.map(([org,role,period,description])=>'<details><summary><span><strong>'+org+'</strong>'+role+'</span><time>'+period+'</time></summary><p>'+description+'</p></details>').join('');
let timer;
$('.copy').onclick=async()=>{
 const a=$('.address a'),msg=$('.address small');
 try{await navigator.clipboard.writeText(a.textContent);msg.textContent='E-mail copiado.'}
 catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(a);selection.removeAllRanges();selection.addRange(range);msg.textContent='E-mail selecionado para copiar.'}
 clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',3200);
};
