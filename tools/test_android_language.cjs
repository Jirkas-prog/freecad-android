// Run only on a named, disposable emulator after tools/test_runtime.cjs.
// Usage: node tools/test_android_language.cjs <adb> <emulator-serial> <avd-name>
// Changes only this test app's language, then closes/reopens its synthetic session.
const {chromium}=require('playwright');
const {execFile}=require('node:child_process'),{promisify}=require('node:util');
const exec=promisify(execFile),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [adb,serial,avd]=process.argv.slice(2);assert(adb&&/^emulator-\d+$/.test(serial)&&avd,'A dedicated emulator and its exact AVD name are required');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/qa');fs.mkdirSync(out,{recursive:true});
const cmd=async(...args)=>(await exec(adb,['-s',serial,...args],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024})).stdout.trim();
const decode=s=>s.replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
async function nodes(){
  let dumped=false;
  for(let attempt=0;attempt<5;attempt++){
    const result=await cmd('shell','uiautomator','dump','/sdcard/fusionflow-language-test.xml');
    if(result.includes('dumped to:')){dumped=true;break;}
  }
  assert(dumped,'Android did not provide a settled UI hierarchy');
  const xml=await cmd('shell','cat','/sdcard/fusionflow-language-test.xml');
  return [...xml.matchAll(/<node\b([^>]+)>/g)].map(match=>Object.fromEntries([...match[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>[a[1],decode(a[2])])));
}
async function tap(text){
  const list=await nodes(),item=list.find(n=>n.text.toLocaleLowerCase()===text.toLocaleLowerCase());
  assert(item,'Missing native control '+text+'; present: '+list.map(n=>n.text).filter(Boolean).join(' | '));
  const bounds=item.bounds.match(/\d+/g).map(Number);
  await cmd('shell','input','tap',String(Math.floor((bounds[0]+bounds[2])/2)),String(Math.floor((bounds[1]+bounds[3])/2)));
  await nodes(); // Wait for the native UI to settle before dispatching the next key.
}
async function closeDialog(title){
  if(!(await nodes()).some(n=>n.text===title))await cmd('shell','input','keyevent','4');
}
async function connect(){
  const pid=await cmd('shell','pidof','org.freecad.fusionflow');assert(/^\d+$/.test(pid),pid);
  await cmd('forward','tcp:9224','localabstract:webview_devtools_remote_'+pid);
  let browser;
  for(let n=0;n<20;n++){
    try{browser=await chromium.connectOverCDP('http://127.0.0.1:9224',{timeout:15000});break;}catch(error){if(n===19)throw error;await new Promise(r=>setTimeout(r,500));}
  }
  let page;
  for(let n=0;n<20;n++){
    page=browser.contexts()[0].pages().find(p=>p.url().startsWith('https://appassets.androidplatform.net/'));
    if(page)break;await new Promise(r=>setTimeout(r,500));
  }
  assert(page,'Packaged page missing');
  await page.waitForFunction(()=>{try{return __fcWorkReady&&!__fcPyBusy&&!!fcInstance.FS.stat('/fusionflow-ready.json')}catch{return false}},{},{timeout:180000});
  assert((await page.evaluate(()=>JSON.parse(new TextDecoder().decode(fcInstance.FS.readFile('/fusionflow-ready.json'))))).ready);
  return {browser,page};
}
async function probe(page){
  const code=`import json, FreeCAD as A, FreeCADGui as G\nfrom pathlib import Path\nimport fusionflow_i18n as I, fusionflow_ribbon as R\nPath('/language-test.json').write_text(json.dumps({'language':I.language(),'native_locale':G.getLocale(),'menus':[a.text().replace('&','') for a in G.getMainWindow().menuBar().actions()],'sketch_tab':R._ribbon.tabs.tabText(7),'documents':[(d.Name,d.Label) for d in A.listDocuments().values()]}))`;
  // Test and enter the interpreter in one JS turn. Upstream startup timers can
  // acquire the gate between separate waitForFunction/evaluate calls.
  await page.waitForFunction(code=>{
    if(!window.__fcAppReady||window.__fcPyBusy)return false;
    try{fcInstance.FS.unlink('/language-test.json')}catch{}
    __fcRunPyGuarded(code);return true;
  },code,{timeout:30000});
  await page.waitForFunction(()=>{try{return !!fcInstance.FS.stat('/language-test.json')}catch{return false}},{},{timeout:30000});
  return page.evaluate(()=>JSON.parse(new TextDecoder().decode(fcInstance.FS.readFile('/language-test.json'))));
}
async function restart(browser,page,closeLabel){
  await closeDialog(closeLabel==='Close'?'Close FreeCAD?':'Zavřít FreeCAD?');await tap(closeLabel);
  // finish() is asynchronous: starting too soon can resume the closing activity.
  if(!page.isClosed())await page.waitForEvent('close',{timeout:15000});
  await cmd('shell','am','start','-W','-n','org.freecad.fusionflow/.MainActivity');
  // Reopen first: Android can freeze the background app and stall the old CDP
  // connection's closing handshake while it has no activity.
  await browser.close();
  return connect();
}
(async()=>{
  assert.equal(await cmd('shell','getprop','ro.boot.qemu.avd_name'),avd,'Wrong emulator: no UI actions were performed');
  let {browser,page}=await connect();
  console.log('Connected to the synthetic CAD session');
  // Make this synthetic-fixture test repeatable after a previous Czech run.
  if(await page.evaluate(()=>FusionFlowAndroid.interfaceLanguage())==='cs'){
    await closeDialog('Zavřít FreeCAD?');await tap('Jazyk / Language');
    await tap('English');await tap('OK');
    ({browser,page}=await restart(browser,page,'Zavřít'));
  }
  const before=await probe(page);assert.equal(before.language,'en');assert.equal(before.sketch_tab,'SKETCH');
  assert(before.menus.includes('File'),'Native FreeCAD English menu missing');
  console.log('English CAD session ready');
  assert.equal(await page.evaluate(()=>FusionFlowAndroid.interfaceLanguage()),'en');
  const model=await page.evaluate(()=>Array.from(fcInstance.FS.readFile('/home/web_user/TabletSmoke.FCStd')));
  await page.evaluate(()=>{window.languageSessionMarker='same-open-model';});
  await closeDialog('Close FreeCAD?');
  await tap('Language / Jazyk');await tap('Čeština');
  assert((await nodes()).some(n=>n.text==='Language saved'),'Current native session unexpectedly changed language');
  await tap('OK');
  assert.equal(await page.evaluate(()=>languageSessionMarker),'same-open-model');
  assert.equal(await page.evaluate(()=>FusionFlowAndroid.interfaceLanguage()),'en');
  assert.deepEqual(await probe(page),before);
  assert.deepEqual(await page.evaluate(()=>Array.from(fcInstance.FS.readFile('/home/web_user/TabletSmoke.FCStd'))),model);
  console.log('Language selection preserved the open model and its file bytes');
  ({browser,page}=await restart(browser,page,'Close'));
  console.log('Reopened the CAD session');
  const after=await probe(page);assert.equal(after.language,'cs');assert.equal(after.sketch_tab,'SKICA');
  assert(after.menus.includes('Soubor')&&after.menus.includes('Upravit'),'Native FreeCAD Czech catalogs not loaded');
  assert.equal(await page.evaluate(()=>FusionFlowAndroid.interfaceLanguage()),'cs');
  assert.equal(await page.evaluate(()=>fusionFlowLanguage),'cs');
  // The existing saved fixture must survive the normal host close/reopen.
  assert.deepEqual(await page.evaluate(()=>Array.from(fcInstance.FS.readFile('/home/web_user/TabletSmoke.FCStd'))),model);
  await cmd('shell','input','keyevent','4');
  assert((await nodes()).some(n=>n.text==='Zavřít FreeCAD?'));
  await tap('Jazyk / Language');
  assert((await nodes()).some(n=>n.text==='Čeština'&&n.checked==='true'),'Selected language did not persist');
  await tap('Zrušit');
  const result={passed:true,before,after,model_bytes:model.length,checks:['native language chooser','open CAD session and file bytes unchanged','normal restart persists Czech','native/loader/CAD languages agree','saved FCStd bytes survive restart']};
  fs.writeFileSync(path.join(out,'native-language.json'),JSON.stringify(result,null,2));
  await page.screenshot({path:path.join(out,'language-cs.png')});
  console.log(JSON.stringify(result,null,2));
  process.exit(0);
})().catch(error=>{console.error(error);process.exit(1)});
