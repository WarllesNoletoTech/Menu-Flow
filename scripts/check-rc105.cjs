/* RC10.5 release gate. Never point the integration suite at production MongoDB. */
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const backend=path.join(root,'Menu-Flow-backend');
const args=process.argv.slice(2);
if(args.some(a=>a!=='--offline')||args.length>1){console.error('Usage: node scripts/check-rc105.cjs [--offline]');process.exit(2);}
const offline=args.includes('--offline');
if(Number(process.versions.node.split('.')[0])!==22){console.error('Node 22 required.');process.exit(2);}
const env={...process.env};
const run=(label,cmd,argv,cwd=root)=>{
 console.log('\n=== '+label+' ===');
 const result=spawnSync(cmd,argv,{cwd,env,stdio:'inherit',shell:process.platform==='win32'&&cmd==='npm.cmd'});
 if(result.error){console.error('Execution failed:',result.error.code||result.error.name);process.exit(1);}
 if(result.status!==0){console.error('FAILED: '+label);process.exit(result.status||1);}
};
run('Offline WhatsApp/AI regression',process.execPath,['docs/ia360/validar-offline.cjs']);
run('Offline Printer/Rappidex regression',process.execPath,['--test','test/printer-v2.offline.cjs','test/rappidex-status-sync.offline.cjs','test/rappidex-arrival-notice.offline.cjs'],backend);
run('Isolated strict budget regression',process.execPath,['scripts/check-whatsapp-budget-types.cjs']);
if(offline){console.log('\nOFFLINE CHECKS PASSED. NOT A PRODUCTION APPROVAL.');process.exit(0);}
const uri=env.MENUFLOW_HOMOLOGATION_MONGODB_URI;
if(!uri||!/^mongodb(?:\+srv)?:\/\//.test(uri)||env.MENUFLOW_CONFIRM_DISPOSABLE_DB!=='true'){
 console.error('\nBLOCKED: set MENUFLOW_HOMOLOGATION_MONGODB_URI to a dedicated disposable MongoDB instance, and MENUFLOW_CONFIRM_DISPOSABLE_DB=true. Never use production.');process.exit(2);
}
for(const name of ['DEVELOPMENT_FEE','CRM','MERCHANT_OPERATIONS','MERCHANT_TOOLS','SUPPORT','WHATSAPP'])env[`${name}_TEST_MONGODB_URI`]=uri;
// Full checks use actual installed dependencies, without the offline stubs.
run('Full typecheck, tests and builds',process.execPath,['scripts/check-release.js']);
console.log('\nAUTOMATED GATE PASSED. Manual WhatsApp/OpenAI staging, two-worker concurrency and real integration approval remain mandatory.');
