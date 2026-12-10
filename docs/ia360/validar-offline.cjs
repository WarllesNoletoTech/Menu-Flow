// Validation-only harness; never use these dependency stubs in production.
// Requires Node 22 and TypeScript installed locally or globally via NODE_PATH.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),{spawnSync}=require('node:child_process');
const backend=path.resolve(__dirname,'../../Menu-Flow-backend');
let n=0;
// Use a temporary sibling directory so we don't overwrite the build directory of a real installation.
const os=require('node:os');const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'menuflow-ia360-'));
try{
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith('.ts')){const r=ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true,emitDecoratorMetadata:true},reportDiagnostics:true,fileName:p});const errors=r.diagnostics.filter(x=>x.category===ts.DiagnosticCategory.Error);if(errors.length)throw Error(ts.flattenDiagnosticMessageText(errors[0].messageText,'\n'));const dest=path.join(tmp,'dist',path.relative(path.join(backend,'src'),p).replace(/\.ts$/,'.js'));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,r.outputText);n++;}}}
 walk(path.join(backend,'src'));console.log(`${n} fontes TS transpiladas (verificação sintática, não typecheck)`);
 fs.cpSync(path.join(backend,'test'),path.join(tmp,'test'),{recursive:true});
 const tests=['intelligence','rc49-agent','catalog-grounding','language','address','ai-logic','ai-provider','personalization','ai-routing','ai-service','rc47-conversation','rc411-quality','ai-checkout','phase8','phase9-budget','phase9-service','ai-first-worker','greeting-menu','location-recovery','rc410-context','audio-session','greeting-upload','resilience','rc101-queue','human','rc4-hotfix','rc46-greeting'].map(n=>`test/whatsapp-${n}.test.js`).concat(['test/whatsapp.recipient.test.js','test/whatsapp.signup.test.js']);
 const r=spawnSync(process.execPath,['--require',path.join(__dirname,'test-stubs.cjs'),'--test',...tests],{cwd:tmp,stdio:'inherit'});process.exitCode=r.status??1;
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
