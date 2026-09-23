/* Educational simulation only. No eval, shell, network requests or command execution. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const scenes = {
    user: {step:'00 / PONTO DE PARTIDA', title:'Uma conta comum.', command:'whoami', output:'usuario', caption:'Nenhum acesso administrativo. A necessidade é encontrar arquivos.'},
    rule: {step:'01 / A REGRA', title:'Parece uma permissão pequena.', command:'sudo -l', output:'User usuario may run the following commands:\n    (root) NOPASSWD: /usr/bin/find', caption:'A regra restringe o executável, mas não os argumentos do find.'},
    exec: {step:'02 / A CAPACIDADE', title:'Procurar é só uma das funções.', command:'find --help', output:'Actions:\n  -print\n  -exec COMMAND ;\n  -quit', caption:'Trecho ilustrativo da ajuda. O -exec pode iniciar outro processo.'},
    root: {step:'03 / O RESULTADO', title:'Você procurava um arquivo.', command:'sudo find . -exec /bin/sh \\; -quit', output:'# id\nuid=0(root) gid=0(root) groups=0(root)', caption:'Agora tem um shell como root. O problema estava na autorização.'},
    capabilities: {step:'04 / ALÉM DO NOME', title:'A ferramenta leva as capacidades junto.', diagram:true, caption:'Não é apenas “permitir uma busca”. É permitir o que o binário consegue alcançar como root.'},
    password: {step:'05 / AUTENTICAÇÃO ≠ AUTORIZAÇÃO', title:'Pedir senha não remove o -exec.', command:'sudo -l', output:'(root) /usr/bin/find\n\nCom autenticação, a capacidade de executar\noutros comandos permanece.', caption:'Tirar NOPASSWD muda a autenticação. A autorização para o find continua ampla.'},
    acl: {step:'06 / REDUZIR O ACESSO', title:'A tarefa é ler o log.', command:'sudo setfacl -m u:usuario:r /var/log/minha-app.log', output:'[administrador] concede leitura ao arquivo\n[administrador] remove a regra do find com visudo', caption:'Duas mudanças: conceder leitura e retirar a autorização excessiva. Uma não substitui a outra.'},
    safe: {step:'07 / RETESTE', title:'Ler o arquivo. Só isso.', command:'cat /var/log/minha-app.log', output:'[conteúdo permitido]\n\nusuario@lab:~$ sudo find /\nSorry, user usuario is not allowed to execute find as root.', caption:'Saída ilustrativa após a correção. A tarefa funciona; o caminho para root não.'},
    lesson: {step:'08 / O QUE MUDOU', title:'Ferramenta ≠ capacidade.', command:'cat aprendizado.txt', output:'necessidade: ler um log\nacesso: leitura daquele arquivo\n\nNão uma ferramenta inteira.\nA capacidade necessária.', caption:'A intenção de quem escreveu a regra não é uma barreira de segurança.'}
  };
  // Keep the shell delimiter literal; it is displayed, never interpreted.
  scenes.root.command = 'sudo find . -exec /bin/sh ' + String.fromCharCode(92) + '; -quit';
  let currentStage = '', manualRoot = false, corrected = false;
  const rail = $('.lab-rail'), toggle = $('#lab-toggle');
  if (!rail) return;
  rail.hidden = false; toggle.hidden = false;
  function codeNode(scene, reveal = true) {
    const pre = document.createElement('pre'); pre.className = 'scene-code';
    const prompt = document.createElement('span'); prompt.className = 'prompt'; prompt.textContent = 'usuario@lab:~$ ';
    pre.append(prompt, document.createTextNode(scene.command + '\n'));
    if (reveal) { const result = document.createElement('span'); result.className = scene === scenes.root ? 'root-result' : 'result'; result.textContent = '\n' + scene.output; pre.append(result); }
    return pre;
  }
  function diagramNode() {
    const map = document.createElement('div'); map.className = 'capability-map';
    map.innerHTML = '<div class="map-node">sudo → /usr/bin/find</div><div class="map-arrow">↓</div><div class="map-branches"><span>buscar</span><span>ler / gravar</span><span>-exec</span></div><div class="map-arrow">↓</div><div class="map-node map-root">/bin/sh → uid=0(root)</div>';
    return map;
  }
  function setScene(stage) {
    if (stage === currentStage) return;
    currentStage = stage;
    const s = scenes[stage];
    $('#scene-step').textContent = s.step; $('#scene-title').textContent = s.title;
    $('#scene-caption').textContent = s.caption;
    $('#scene-output').replaceChildren(s.diagram ? diagramNode() : codeNode(s));
    $('#run-command').hidden = !!s.diagram;
    $('#run-command').textContent = 'Repetir exemplo ↵';
    const scene = $('.lab-scene'); scene.classList.remove('scene-enter');
    requestAnimationFrame(() => scene.classList.add('scene-enter'));
  }
  const sections = [...document.querySelectorAll('[data-stage]')];
  // Small screens receive in-flow snapshots, not a sticky panel covering the text.
  const mobileStages = new Set(['rule','exec','root','capabilities','acl','safe','lesson']);
  const inserted = new Set();
  sections.forEach(section => {
    const stage = section.dataset.stage;
    if (!mobileStages.has(stage) || inserted.has(stage)) return;
    inserted.add(stage); const s = scenes[stage];
    const card = document.createElement('aside'); card.className = 'mobile-scene'; card.setAttribute('aria-label','Etapa do laboratório simulado');
    const step = document.createElement('span'); step.className = 'scene-step'; step.textContent = s.step;
    const title = document.createElement('h3'); title.textContent = s.title;
    const caption = document.createElement('p'); caption.textContent = s.caption;
    card.append(step,title,s.diagram ? diagramNode() : codeNode(s),caption); section.append(card);
  });
  let queued = false;
  function updateScroll() {
    queued = false;
    const article = $('.article-copy').getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (160 - article.top) / Math.max(1, article.height - innerHeight + 160)));
    $('.reading-progress').style.transform = `scaleX(${fraction})`;
    let active = sections[0];
    for (const section of sections) { if (section.getBoundingClientRect().top <= innerHeight * .42) active = section; }
    setScene(active.dataset.stage);
    document.querySelectorAll('.toc a').forEach(link => {
      if (link.hash === '#' + active.id) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
    });
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(updateScroll); } };
  addEventListener('scroll',schedule,{passive:true}); addEventListener('resize',schedule); updateScroll();
  document.querySelectorAll('.toc a').forEach(a => a.addEventListener('click', () => { $('.toc').open = false; }));
  toggle.addEventListener('click', () => {
    const hidden = document.body.classList.toggle('reading-only'); rail.hidden = hidden;
    toggle.setAttribute('aria-pressed',String(!hidden)); toggle.textContent = hidden ? 'Mostrar laboratório' : 'Ocultar laboratório'; schedule();
  });
  let replayTimer;
  $('#run-command').addEventListener('click', () => {
    const stage = currentStage, scene = scenes[stage]; clearTimeout(replayTimer);
    $('#scene-output').replaceChildren(codeNode(scene,false));
    replayTimer = setTimeout(() => { if (currentStage === stage) $('#scene-output').replaceChildren(codeNode(scene)); },matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
  });
  $('#interactive-toggle').addEventListener('click', () => {
    const box = $('#interactive-lab'); box.hidden = !box.hidden;
    $('#interactive-toggle').setAttribute('aria-expanded',String(!box.hidden));
    if (!box.hidden) $('#terminal-input').focus();
  });
  const history = $('#terminal-history');
  function execute(command) {
    if (command === 'help') return 'whoami · id · sudo -l · find --help\n' + scenes.root.command + '\nexit · corrigir · reset · clear\ncat /var/log/minha-app.log\n\n“corrigir” simula o administrador removendo a regra\ne concedendo leitura por ACL. Não é um comando Linux.';
    if (command === 'reset') { manualRoot = false; corrected = false; return 'Laboratório reiniciado. A regra do find está liberada.'; }
    if (command === 'corrigir') { manualRoot = false; corrected = true; return 'Simulação: administrador removeu a regra do find\ne concedeu leitura do log. Teste cat e sudo -l.'; }
    if (command === 'whoami') return manualRoot ? 'root' : 'usuario';
    if (command === 'id') return manualRoot ? 'uid=0(root) gid=0(root) groups=0(root)' : 'uid=1000(usuario) gid=1000(usuario) groups=1000(usuario)';
    if (command === 'sudo -l') return manualRoot ? 'User root may run: (ALL : ALL) ALL' : corrected ? 'User usuario is not allowed to run sudo on lab.' : scenes.rule.output;
    if (command === 'find --help') return scenes.exec.output + '\n[trecho ilustrativo]';
    if (command === scenes.root.command) { if (corrected && !manualRoot) return 'Sorry, user usuario is not allowed to execute find as root.'; manualRoot = true; return 'Shell privilegiado aberto. Experimente id ou whoami.'; }
    if (command === 'sudo find /') return manualRoot || !corrected ? '/\n/var\n/var/log\n[saída abreviada da simulação]' : 'Sorry, user usuario is not allowed to execute find as root.';
    if (command === 'cat /var/log/minha-app.log') return manualRoot || corrected ? '[conteúdo permitido] aplicação iniciada' : 'cat: /var/log/minha-app.log: Permission denied';
    if (command === 'exit') { manualRoot = false; return 'De volta ao usuário comum.'; }
    if (command.startsWith('rm ')) return 'nice try. É só uma simulação :)';
    return 'Comando fora deste laboratório. Digite help para ver os disponíveis.';
  }
  $('#terminal-form').addEventListener('submit', event => {
    event.preventDefault(); const input = $('#terminal-input'); const command = input.value.trim().replace(/\s+/g,' '); if (!command) return;
    const prompt = manualRoot ? 'root@lab:~# ' : 'usuario@lab:~$ ';
    const result = command === 'clear' ? '' : execute(command);
    if (command === 'clear') history.textContent = ''; else history.textContent = (history.textContent + prompt + command + '\n' + result + '\n\n').slice(-18000);
    $('#terminal-prompt').textContent = manualRoot ? 'root@lab:~#' : 'usuario@lab:~$';
    $('#command-status').textContent = result || 'Histórico limpo.';
    input.value = ''; history.scrollTop = history.scrollHeight;
  });
  document.querySelectorAll('.article-copy pre').forEach(pre => {
    const button = document.createElement('button'); button.className = 'copy-code'; button.type = 'button'; button.textContent = 'Copiar'; button.setAttribute('aria-label','Copiar bloco de código');
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(pre.querySelector('code').textContent); button.textContent = 'Copiado ✓'; }
      catch { button.textContent = 'Selecione o código'; const selection = getSelection(), range = document.createRange(); range.selectNodeContents(pre.querySelector('code')); selection.removeAllRanges(); selection.addRange(range); }
      setTimeout(() => { button.textContent = 'Copiar'; },2000);
    }); pre.append(button);
  });
})();
