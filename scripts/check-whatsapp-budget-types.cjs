/* Isolated strict regression test of the actual setBudget method, without Nest/Mongo.
   A full application typecheck/build is still mandatory before release. */
const ts=require('typescript');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const source=path.join(__dirname,'../Menu-Flow-backend/src/whatsapp/whatsapp-ai.service.ts');
const tree=ts.createSourceFile(source,fs.readFileSync(source,'utf8'),ts.ScriptTarget.ES2022,true);
const cls=tree.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='WhatsappAiService');
const method=cls?.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(tree)==='setBudget');
assert.ok(method,'setBudget not found');
const body=method.getText(tree);
const pre=`type AiBudget={daily:number|null;monthly:number|null;conversation:number|null};
type AiMode='CONFIGURED'|'HYBRID'|'ECONOMY'|'ADVANCED'|'PREMIUM';
declare namespace Types{type ObjectId=object;}
declare function parseBudget(input:unknown):AiBudget;
declare function parseAiMode(input:unknown):AiMode;
declare class BadRequestException extends Error{}
class Fixture{
 declare admission:{run<T>(key:string,fn:()=>Promise<T>):Promise<T>};
 declare settings:{updateOne(filter:unknown,update:{$set:{aiBudget:AiBudget;aiModelMode?:AiMode}},options:unknown):Promise<unknown>};
 declare budget:(rid:Types.ObjectId)=>Promise<unknown>;
`;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mf-budget-strict-'));
try{
 const check=(name,code)=>{const f=path.join(tmp,name+'.ts');fs.writeFileSync(f,pre+code+'\n}\n');const prog=ts.createProgram([f],{strict:true,noEmit:true,target:ts.ScriptTarget.ES2022,types:[],skipLibCheck:true});return ts.getPreEmitDiagnostics(prog);};
 const broken=body.replace('let budget:AiBudget;let mode:AiMode|undefined;','let budget;let mode;');assert.notEqual(broken,body,'explicit types must be present');
 const before=check('regression',broken);console.log('Original untyped variant:',before.map(d=>`TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText,' ')}`).join('\n'));
 assert.ok(before.some(d=>d.code===7005));assert.ok(before.some(d=>d.code===7034));
 const after=check('fixed',body);console.log('Fixed method:',after.length,'diagnostics');for(const d of after)console.log(ts.flattenDiagnosticMessageText(d.messageText,' '));assert.equal(after.length,0);
 console.log('PASS: strict isolated regression; not the application build.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
