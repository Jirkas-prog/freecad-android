// Exercise the real Android document picker on a named, disposable emulator.
// Requires the synthetic TabletSmoke.FCStd from tools/test_runtime.cjs and an
// English Android system UI. The CAD application can use either EN or CZ.
// Usage: node tools/test_android_files.cjs <adb> <emulator-serial> <avd-name>
const {chromium}=require('playwright'),{execFile}=require('node:child_process');
const {promisify}=require('node:util'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),crypto=require('node:crypto'),exec=promisify(execFile);
const [adb,serial,avd]=process.argv.slice(2);
assert(adb&&/^emulator-\d+$/.test(serial)&&avd,'Specify a dedicated emulator and its exact AVD name');
const cmd=async(...args)=>(await exec(adb,['-s',serial,...args],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024})).stdout.trim();
const out=path.resolve(__dirname,'../build/qa');fs.mkdirSync(out,{recursive:true});
async function nodes(){
  let dumped=false;
  for(let attempt=0;attempt<5;attempt++){
    const result=await cmd('shell','uiautomator','dump','/sdcard/fusionflow-files-test.xml');
    if(result.includes('dumped to:')){dumped=true;break;}
  }
  assert(dumped,'Android did not provide a settled UI hierarchy');
  const xml=await cmd('shell','cat','/sdcard/fusionflow-files-test.xml');
  return [...xml.matchAll(/<node\b([^>]+)>/g)].map(m=>Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]])));
}
async function tap(text){
  let item;
  for(let i=0;i<8;i++){
    item=(await nodes()).find(n=>n.text.toLowerCase()===text.toLowerCase());
    if(item)break;
  }
  assert(item,'Missing native document-picker control: '+text);
  const b=item.bounds.match(/\d+/g).map(Number);
  await cmd('shell','input','tap',String(Math.floor((b[0]+b[2])/2)),String(Math.floor((b[1]+b[3])/2)));
  await nodes();
}
(async()=>{
  assert.equal(await cmd('shell','getprop','ro.boot.qemu.avd_name'),avd,'Wrong emulator: no UI actions performed');
  const pid=await cmd('shell','pidof','org.freecad.fusionflow');assert(/^\d+$/.test(pid));
  await cmd('forward','tcp:9224','localabstract:webview_devtools_remote_'+pid);
  const browser=await chromium.connectOverCDP('http://127.0.0.1:9224',{timeout:15000});
  const page=browser.contexts()[0].pages().find(p=>p.url().includes('appassets.androidplatform.net'));
  assert(page);await page.waitForFunction(()=>window.__fcWorkReady&&!window.__fcPyBusy);
  const original=Buffer.from(await page.evaluate(()=>Array.from(fcInstance.FS.readFile('/home/web_user/TabletSmoke.FCStd'))));
  const filename='Cancel-'+Date.now()+'.FCStd'; // A unique test file; never overwrites a document.
  await page.evaluate(filename=>{
    const bytes=fcInstance.FS.readFile('/home/web_user/TabletSmoke.FCStd');
    const anchor=document.createElement('a');anchor.download=filename;
    anchor.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
    window.nativeExportTestUrl=anchor.href;anchor.click();
  },filename);
  await tap('Save');
  let exported;
  for(let i=0;i<20;i++){
    try{exported=(await exec(adb,['-s',serial,'exec-out','cat','/sdcard/Download/'+filename],{encoding:'buffer',timeout:10000,maxBuffer:8*1024*1024})).stdout;if(exported.length===original.length)break;}catch{}
    await new Promise(r=>setTimeout(r,250));
  }
  assert.deepEqual(exported,original,'Native export changed the file bytes');
  await page.evaluate(()=>URL.revokeObjectURL(window.nativeExportTestUrl));
  // Exercise MainActivity.onShowFileChooser and its native callback using the
  // same HTML input API used by the upstream loader. Inspect the selected bytes.
  await page.evaluate(()=>{
    const input=document.createElement('input');input.type='file';input.accept='.FCStd';
    input.onchange=async()=>{const file=input.files[0];window.nativeImportTest={name:file.name,bytes:Array.from(new Uint8Array(await file.arrayBuffer()))};};
    document.body.append(input);input.click();
  });
  await tap(filename);
  await page.waitForFunction(()=>window.nativeImportTest,{},{timeout:30000});
  const imported=await page.evaluate(()=>nativeImportTest);
  assert.equal(imported.name,filename);assert.deepEqual(Buffer.from(imported.bytes),original);
  const result={passed:true,language:await page.evaluate(()=>FusionFlowAndroid.interfaceLanguage()),bytes:original.length,sha256:crypto.createHash('sha256').update(original).digest('hex'),checks:['native ACTION_CREATE_DOCUMENT export','literal filename preserved','native ACTION_OPEN_DOCUMENT import','all file bytes unchanged']};
  fs.writeFileSync(path.join(out,'native-files.json'),JSON.stringify(result,null,2));
  const screenshot=await exec(adb,['-s',serial,'exec-out','screencap','-p'],{encoding:'buffer',maxBuffer:16*1024*1024});
  fs.writeFileSync(path.join(out,'native-cad.png'),screenshot.stdout);
  console.log(JSON.stringify(result,null,2));process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
