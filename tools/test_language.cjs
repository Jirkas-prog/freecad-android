// npm install --no-save playwright acorn; prepare the pinned runtime first.
// Local fixtures only: no device, real document or external endpoint is used.
const {chromium}=require('playwright');
const acorn=require('acorn');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app/src/main/assets/engine/freecad-gui.html'),'utf8');
const dialogs=[];let scripts=0;
for(const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(!match[2].trim()||/application\/ld\+json/.test(match[1]))continue;
  const ast=acorn.parse(match[2],{ecmaVersion:'latest',sourceType:'module'});scripts++;
  function walk(node){
    if(node.type==='AssignmentExpression'&&node.left.type==='MemberExpression'&&node.left.object.name==='window'
      &&['fcwebColor','fcwebPrompt'].includes(node.left.property.name))dialogs.push(match[2].slice(node.start,node.end)+';');
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(x=>x?.type&&walk(x));else if(value?.type)walk(value);
  }walk(ast);
}
assert.equal(dialogs.length,2,'Pinned color/text dialog entry points changed');
for(const gate of ["if (!ok) return wall('jspi');","if (typeof SharedArrayBuffer === 'undefined' || !self.crossOriginIsolated) return wall('sab');","if (!webgl2()) return wall('webgl2');"])
  assert(source.includes(gate),'Capability gate changed: '+gate);
const fixture=`<!doctype html><html><head><script src="/android-i18n.js"></script><script src="/android-bootstrap.js"></script></head><body>
<div id="load"><div id="ld-status">Preparing the workbench…</div><p class="ld-lede">FreeCAD 1.1.3 with FusionFlow. The CAD engine runs locally on this device. First startup can take over a minute.</p>
<input id="name" value="Ready" placeholder="Guest"><div id="ld-addons">Ready</div></div>
<div id="qtcontainer"><span>Ready</span><textarea>Cancel</textarea></div>
<div id="wall"><h1 id="w-title"></h1><p id="w-why"></p><p id="w-seen"></p><div class="w-btns">links</div></div></body></html>`;
const server=http.createServer((req,res)=>{
  res.setHeader('Cross-Origin-Opener-Policy','same-origin');res.setHeader('Cross-Origin-Embedder-Policy','require-corp');
  if(['/android-i18n.js','/android-bootstrap.js'].includes(req.url)){
    res.setHeader('Content-Type','text/javascript; charset=utf-8');return res.end(fs.readFileSync(path.join(root,'runtime',req.url.slice(1))));
  }
  if(req.url==='/fusionflow-files.json'){
    res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({'/fusionflow/Fixture.bin':Buffer.from([0,1,128,255]).toString('base64')}));
  }
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture);
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true});const checks=[];
  try{
    for(const [native,locale,expected]of [['en','cs-CZ','en'],['cs','en-US','cs'],[null,'cs-CZ','cs'],[null,'de-DE','en']]){
      const context=await browser.newContext({locale});
      await context.addInitScript(code=>{
        window.transfer={chunks:[],finished:false};
        window.FusionFlowAndroid={interfaceLanguage:()=>code,begin:name=>{transfer.name=name;return !transfer.busy;},
          chunk:data=>{transfer.chunks.push(data);return true;},finish:()=>{transfer.finished=true;},cancel:()=>{transfer.cancelled=true;}};
        window.fcwebNotify=(text,type)=>{window.notice={text,type};};
      },native);
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      assert.equal(await page.evaluate(()=>fusionFlowLanguage),expected);
      assert.equal(await page.locator('#ld-status').textContent(),expected==='cs'?'Připravuji pracovní prostředí…':'Preparing the workbench…');
      assert.equal(await page.locator('#name').inputValue(),'Ready');
      assert.equal(await page.locator('#qtcontainer span').textContent(),'Ready');
      assert.equal(await page.locator('#qtcontainer textarea').inputValue(),'Cancel');
      assert.equal(await page.locator('#ld-addons').textContent(),'Ready');
      const writes=await page.evaluate(async()=>{
        const writes={};const cfg={FS:{mkdirTree:()=>{},writeFile:(name,data)=>{writes[name]=typeof data==='string'?data:[...data];}},preRun:[]};
        await fusionFlowPrepare(cfg);cfg.preRun.forEach(run=>run());return writes;
      });
      assert.equal(writes['/fusionflow/language.txt'],expected);
      assert.deepEqual(writes['/fusionflow/Fixture.bin'],[0,1,128,255]);
      await page.evaluate(code=>(0,eval)(code),dialogs.join('\n'));
      await page.evaluate(()=>{window.dialogResult=undefined;fcwebPrompt('Ready','Cancel','Ready').then(v=>{window.dialogResult=v;});});
      assert.equal(await page.locator('[data-a=cancel]').textContent(),expected==='cs'?'Zrušit':'Cancel');
      const input=page.locator('input[type=text]');assert.equal(await input.inputValue(),'Ready');
      await input.fill('Cancel');await page.locator('[data-a=ok]').click();
      await page.waitForFunction(()=>window.dialogResult!==undefined);assert.equal(await page.evaluate(()=>dialogResult),'Cancel');
      await page.evaluate(()=>{window.colorResult=undefined;fcwebColor('',0x0080ff).then(v=>{window.colorResult=v;});});
      await page.locator('input[type=color]').fill('#0078ff');await page.locator('[data-a=ok]').click();
      await page.waitForFunction(()=>window.colorResult!==undefined);
      assert.equal(await page.evaluate(()=>colorResult),0x0078ff);
      await page.evaluate(()=>{
        const data=Uint8Array.from({length:150000},(_,i)=>i%256);const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([data]));link.download='Cancel.FCStd';link.click();
      });
      await page.waitForFunction(()=>transfer.finished);
      const transfer=await page.evaluate(()=>window.transfer);
      assert.equal(transfer.name,'Cancel.FCStd');assert.equal(transfer.chunks.length,3);
      assert(Buffer.concat(transfer.chunks.map(s=>Buffer.from(s,'base64'))).equals(Buffer.from(Array.from({length:150000},(_,i)=>i%256))));
      await page.evaluate(()=>{transfer.busy=true;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['literal']));a.click();});
      await page.waitForFunction(()=>!!window.notice);
      assert.equal(await page.evaluate(()=>notice.text),expected==='cs'?'Export se nezdařil: Předchozí export ještě není dokončen':'Export failed: Another export is still pending');
      await page.evaluate(()=>ffCompatibility('sab'));
      assert.equal(await page.locator('#w-title').textContent(),expected==='cs'?'CAD nelze spustit':'Unable to start the CAD engine');
      assert.equal(await page.locator('#wall .w-btns').evaluate(n=>n.hidden),true);
      assert.deepEqual(errors,[]);checks.push({native,locale,expected,passed:true});await context.close();
    }
    console.log(JSON.stringify({passed:true,inline_scripts: scripts,playwright:require('playwright/package.json').version,checks},null,2));
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
