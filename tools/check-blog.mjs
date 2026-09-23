// Run against the local preview and an isolated Chrome with --remote-debugging-port=9241.
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const targets = await (await fetch('http://127.0.0.1:9241/json')).json();
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = event => {
  const m = JSON.parse(event.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params);
  if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(m.error) : p.resolve(m.result); }
};
const call = (method, params = {}) => new Promise((resolve,reject) => { const n = ++id; pending.set(n,{resolve,reject}); ws.send(JSON.stringify({id:n,method,params})); });
const evaluate = async expression => { const r = await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const pause = () => new Promise(resolve => setTimeout(resolve,180));
await call('Runtime.enable'); await call('Page.enable');
await call('Network.enable'); await call('Network.setCacheDisabled',{cacheDisabled:true});
await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
const url = 'http://127.0.0.1:8091/blog/sudoers-least-privilege-find-root/';
await call('Page.navigate',{url});
for (let i=0;i<50;i++) { if(await evaluate('Boolean(document.querySelector(".mobile-scene"))')) break; await pause(); }
await evaluate('document.fonts.ready');
const layouts = [];
for (const [width,height] of [[1440,1000],[1024,768],[768,1024],[390,844],[320,740]]) {
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false}); await pause();
  const overflow = await evaluate('document.documentElement.scrollWidth > innerWidth');
  assert.equal(overflow,false,`overflow at ${width}`);
  layouts.push({width,height,overflow});
}
await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
await evaluate('scrollTo(0,0)'); await pause();
writeFileSync('/tmp/pedro-blog-hero.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
for (const [section,title] of [['cenario','Parece uma permissão pequena.'],['resultado','Você procurava um arquivo.'],['acl','A tarefa é ler o log.'],['reteste','Ler o arquivo. Só isso.']]) {
  await evaluate(`document.getElementById(${JSON.stringify(section)}).scrollIntoView()`); await pause();
  assert.equal(await evaluate('document.getElementById("scene-title").textContent'),title);
}
await evaluate('document.getElementById("resultado").scrollIntoView()'); await pause();
writeFileSync('/tmp/pedro-blog-lab.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
await evaluate('document.getElementById("interactive-toggle").click()');
const command = async text => { await evaluate(`document.getElementById('terminal-input').value=${JSON.stringify(text)};document.getElementById('terminal-form').requestSubmit()`); return evaluate('document.getElementById("command-status").textContent'); };
assert.equal(await command('whoami'),'usuario');
const exploit = 'sudo find . -exec /bin/sh ' + String.fromCharCode(92) + '; -quit';
await command(exploit); assert.match(await command('id'),/uid=0\(root\)/);
await command('corrigir'); assert.match(await command(exploit),/not allowed/);
assert.match(await command('cat /var/log/minha-app.log'),/conteúdo permitido/);
await command('reset'); assert.equal(await command('whoami'),'usuario');
assert.match(await command('<img src=x onerror=alert(1)>'),/fora deste laboratório/);
assert.equal(await evaluate('document.querySelectorAll("#terminal-history img").length'),0);
await evaluate('document.getElementById("lab-toggle").click()');
assert.equal(await evaluate('document.querySelector(".lab-rail").hidden'),true);
await evaluate('document.getElementById("lab-toggle").click()');
await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
await evaluate('document.getElementById("cenario").scrollIntoView()'); await pause();
writeFileSync('/tmp/pedro-blog-mobile.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
await call('Emulation.setScriptExecutionDisabled',{value:true}); await call('Page.navigate',{url}); await pause();
assert.ok(await evaluate('document.querySelector(".article-copy").innerText.length') > 11000);
assert.equal(await evaluate('getComputedStyle(document.querySelector(".article-copy")).display'),'block');
assert.equal(await evaluate('document.querySelector(".lab-rail").hidden'),true);
await call('Emulation.setScriptExecutionDisabled',{value:false});
await call('Page.navigate',{url:'http://127.0.0.1:8091/blog/'}); await pause();
assert.equal(await evaluate('document.querySelectorAll("h1").length'),1);
assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false);
await call('Page.navigate',{url:'http://127.0.0.1:8091/'}); await pause();
for (const width of [390,1440]) {
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
  await evaluate('document.getElementById("blog").scrollIntoView()'); await pause();
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false);
  assert.equal(await evaluate('document.querySelector(".home-blog-copy h3 a").getAttribute("href")'),'/blog/sudoers-least-privilege-find-root/');
  assert.ok(await evaluate('document.querySelector(".home-blog-cover img").naturalWidth') > 0);
  writeFileSync(`/tmp/pedro-home-blog-${width}.png`,Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
}
assert.deepEqual(errors,[]);
console.log(JSON.stringify({layouts,scrollScenes:'passed',simulation:'passed',noJavaScript:'passed',errors},null,2));
ws.close();
