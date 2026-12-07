/* Run from the project root after npm ci; stops at the first failing gate. */
const {spawnSync}=require('node:child_process');
const npm=process.platform==='win32'?'npm.cmd':'npm';
for(const args of [['run','typecheck'],['run','test','--workspace','@menu-flow/frontend'],['run','test','--workspace','@menu-flow/backend'],['run','build']]){
 console.log(`\nRelease gate: npm ${args.join(' ')}`);
 const r=spawnSync(npm,args,{stdio:'inherit',shell:process.platform==='win32'});if(r.error)throw r.error;if(r.status!==0)process.exit(r.status||1);
}
console.log('Build and configured automated tests passed. External integrations and skipped tests still require homologation.');
