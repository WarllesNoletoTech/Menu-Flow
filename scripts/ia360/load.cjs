#!/usr/bin/env node
'use strict';
/** Offline application benchmark. Real WhatsApp orchestration, simulated DB, AI and Meta.
 * Never imports credentials or calls a network. Does not measure deployed capacity.
 * Usage: node scripts/ia360/load.cjs --dist Menu-Flow-backend/dist --out result.json --suite full
 */
const fs=require('node:fs');const path=require('node:path');const os=require('node:os');const crypto=require('node:crypto');
const {performance,monitorEventLoopDelay}=require('node:perf_hooks');
const {MemoryModel}=require('./memory-model.cjs');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const percentile=(xs,p)=>{if(!xs.length)return null;const sorted=[...xs].sort((a,b)=>a-b);return sorted[Math.max(0,Math.ceil(sorted.length*p)-1)];};
const round=x=>x==null?null:Math.round(x*1000)/1000;
const distribution=xs=>({count:xs.length,mean:round(xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null),median:round(percentile(xs,.5)),p95:round(percentile(xs,.95)),p99:round(percentile(xs,.99)),max:round(xs.length?Math.max(...xs):null)});
const oid=n=>n.toString(16).padStart(24,'0');
function loadApplication(dist){return{WhatsappService:require(path.join(dist,'whatsapp/whatsapp.service.js')).WhatsappService,encryptToken:require(path.join(dist,'whatsapp/whatsapp.logic.js')).encryptToken};}
function fixture(app,options={}){
 const ridBase=100000,cidBase=200000,phoneBase=5500000000000;
 const count=options.tenants||1,counts=options.clientCounts||Array(count).fill(options.clientsPerTenant||1);
 const now=new Date();const encryptionKey='01'.repeat(32);
 const stores=counts.map((_,i)=>({_id:oid(ridBase+i),name:`Synthetic shop ${i}`,slug:`synthetic-${i}`,blocked:false,open:true}));
 const connectionRows=stores.map((store,i)=>({_id:oid(300000+i),restaurantId:store._id,phoneNumberId:String(100000000+i),enabled:true,verifiedAt:now,encryptedToken:app.encryptToken('offline-token',encryptionKey)}));
 const db={connections:new MemoryModel('connections',connectionRows,{unique:[['restaurantId'],['phoneNumberId']]}),conversations:new MemoryModel('conversations',[],{start:cidBase,unique:[['restaurantId','phoneNumberId','customerPhone']],defaults:{human:false,optedOut:false,sessionCheckedAt:now,sessionStartedAt:now}}),messages:new MemoryModel('messages',[],{start:400000,unique:[['key']]}),restaurants:new MemoryModel('restaurants',stores),settings:new MemoryModel('settings',stores.map(store=>({restaurantId:store._id,openingHours:[],deliveryEnabled:true,pickupEnabled:true}))),orders:new MemoryModel('orders',[])};
 const state={webhookMs:[],aiMs:[],sendMs:[],queueMs:[],latencyMs:[],healthyLatencyMs:[],operationMs:[],burstMs:[],processingByKey:new Map(),receiptByKey:new Map(),replyByKey:new Map(),activeByConversation:new Map(),activeAi:0,peakAi:0,peakTenantAi:new Map(),activeTenantAi:new Map(),aiCalls:0,sendCalls:0,duplicateExecution:0,tenantLeak:0,failedOperations:0,warnings:[],logs:[],receiveAttempts:0,uniqueIncoming:0,receivedAt:performance.now(),firstHealthyReply:null,lastHeavyReply:null};
 const ai={enabled:async()=>true,linkedOrders:async()=>[],expectsNumber:async()=>false,expectsConfirmation:async()=>false,confirmationPromptKey:async()=>undefined,recoverInterruptedOrder:async()=>null,track:async()=> 'Status simulado: pedido em preparo.',respond:async(c,message)=>{
   const at=performance.now(),cid=String(c._id),rid=String(c.restaurantId);
   state.aiCalls++;state.activeAi++;state.peakAi=Math.max(state.peakAi,state.activeAi);
   const local=(state.activeByConversation.get(cid)||0)+1;state.activeByConversation.set(cid,local);if(local>1)state.duplicateExecution++;
   const active=(state.activeTenantAi.get(rid)||0)+1;state.activeTenantAi.set(rid,active);state.peakTenantAi.set(rid,Math.max(active,state.peakTenantAi.get(rid)||0));
   try {
    if(options.failAiOnce&&!state.failedOnce){state.failedOnce=true;throw Error('offline AI failure');}
    const multiplier=message.text.includes('meia')||message.text.includes('troca')?3:1;
    const delay=options.slowFirst&&c.customerPhone===String(phoneBase)?options.slowFirst:(options.providerDelayMs??3)*multiplier;
    if(delay)await sleep(delay);
    if(String(message.restaurantId)!==rid||String(message.conversationId)!==cid)state.tenantLeak++;
    return{text:`Resposta sintética ${rid}/${cid}: itens consultados no catálogo de teste.`,source:'AI'};
   } finally {state.aiMs.push(performance.now()-at);state.activeAi--;state.activeByConversation.set(cid,(state.activeByConversation.get(cid)||1)-1);state.activeTenantAi.set(rid,(state.activeTenantAi.get(rid)||1)-1);}
 }};
 const services=Array.from({length:options.workers||1},()=>{
   const svc=new app.WhatsappService(db.connections,db.conversations,db.messages,db.restaurants,db.settings,ai,db.orders);
   svc.logger={warn:s=>state.warnings.push(String(s)),error:s=>state.warnings.push(String(s)),log:s=>state.logs.push(String(s)),debug:()=>{}};
   svc.nextSessionSweep=Date.now()+3600000;
   const processOriginal=svc.process.bind(svc);
   svc.process=async(connection,message,...rest)=>{
    const at=performance.now();
    if(message.direction==='IN'&&!state.processingByKey.has(message.key)){state.processingByKey.set(message.key,at);const receipt=state.receiptByKey.get(message.key);if(receipt!=null)state.queueMs.push(at-receipt);}
    try{return await processOriginal(connection,message,...rest);}finally{state.lastActivityAt=performance.now();if(message.direction==='IN')state.operationMs.push(performance.now()-at);}
   };
   svc.graph=async(graphPath,token,body)=>{
     const at=performance.now();if(token!=='offline-token')throw Error('unexpected fixture credential');
     if(!graphPath.endsWith('/messages')||body?.type!=='text')throw Error('unexpected offline transport request');
     if(options.transportDelayMs??1)await sleep(options.transportDelayMs??1);
     state.sendCalls++;state.sendMs.push(performance.now()-at);
     const phoneNumberId=graphPath.split('/')[0];const c=db.conversations.rows.find(c=>c.phoneNumberId===phoneNumberId&&c.customerPhone===body.to);
     if(!c)throw Error('outbound recipient missing from fixture');
     const row=db.messages.rows.find(r=>r.direction==='OUT'&&r.status==='sending'&&String(r.conversationId)===String(c._id)&&r.text===body.text.body);
     if(!row)throw Error('outbound message missing from fixture');
     if(row.source==='AI'&&!body.text.body.includes(`${c.restaurantId}/${c._id}`))state.tenantLeak++;
     if(state.replyByKey.has(row.key))state.duplicateExecution++;
     const done=performance.now();state.replyByKey.set(row.key,done);
     const originalKey=row.key.replace(/^bot:/,'');const original=db.messages.rows.find(r=>r.key===originalKey);
     const members=[originalKey,...(original?.batchMemberKeys||[])];
     for(const key of members){const received=state.receiptByKey.get(key);if(received!=null){state.latencyMs.push(done-received);if(options.noisy&&String(c.restaurantId)!==stores[0]._id)state.healthyLatencyMs.push(done-received);}}
     if(options.noisy){if(String(c.restaurantId)===stores[0]._id)state.lastHeavyReply=done;else state.firstHealthyReply??=done;}
     return {messages:[{id:`offline-meta-${state.sendCalls}`}]};
   };
   return svc;
 });
 const requests=[];let seq=0;
 for(let tenant=0;tenant<count;tenant++)for(let client=0;client<counts[tenant];client++){
   const phone=String(phoneBase+(options.reuseCustomerPhones?client:seq));const profile=options.mixed?seq%10:0;
   const kind=profile===9?'audio':profile===8?'complex':profile===7?'contextual':'simple';
   const texts=options.fragments?['Quero uma pizza','Portuguesa','Grande','Sem cebola']:kind==='complex'?['Quero meia calabresa e meia frango e troca a coca por fanta']:kind==='contextual'?['Bota mais uma daquela aí']:['Qnt tá a portuguesa?'];
   const messages=texts.map((text,fragment)=>({id:`msg-${tenant}-${client}-${fragment}`,from:phone,timestamp:String(Math.floor(Date.now()/1000)),type:kind==='audio'?'audio':'text',...(kind==='audio'?{audio:{id:`audio-${seq}`}}:{text:{body:text}})}));
   const payload={object:'whatsapp_business_account',entry:[{id:'offline-waba',changes:[{field:'messages',value:{metadata:{phone_number_id:connectionRows[tenant].phoneNumberId},contacts:[{wa_id:phone,profile:{name:'Cliente sintético'}}],messages}}]}]};
   requests.push({tenant,client,phone,payload,keys:messages.map(m=>`in:${connectionRows[tenant].phoneNumberId}:${m.id}`)});seq++;
 }
 return{ai,db,state,services,requests,async admit(request){const at=performance.now();state.receiveAttempts++;for(const key of request.keys)if(!state.receiptByKey.has(key)){state.receiptByKey.set(key,at);state.uniqueIncoming++;}await services[0].receive(request.payload);state.webhookMs.push(performance.now()-at);}};
}
async function runScenario(app,config){
 const oldBurst=process.env.WHATSAPP_AI_BURST_MS;process.env.WHATSAPP_AI_BURST_MS=String(config.burstMs??0);
 const f=fixture(app,config);const start=performance.now(),cpuStart=process.cpuUsage(),memoryStart=process.memoryUsage();let peakRss=memoryStart.rss,peakHeap=memoryStart.heapUsed,peakActiveTenants=0,peakPending=0;const histogram=monitorEventLoopDelay({resolution:10});histogram.enable();
 let timedOut=false;try{
   if(config.useNativeScheduler)await Promise.all(f.services.map(service=>service.onModuleInit()));
   // Admission concurrency is itself bounded; no external web server/socket is involved.
   for(let index=0;index<f.requests.length;index+=32)await Promise.all(f.requests.slice(index,index+32).map(r=>f.admit(r)));
   if(config.duplicates)for(const request of f.requests.slice(0,Math.min(f.requests.length,50)))await f.admit(request);
   if(config.outOfOrder){for(const row of f.db.messages.rows.filter(r=>r.direction==='IN'))if(row.key.endsWith('-0'))row.sentAt=new Date(+row.sentAt-1000);}
   const deadline=performance.now()+(config.timeoutMs||90000);
   do{
     if(!config.useNativeScheduler)await Promise.all(f.services.map(service=>service.tick(false)));
     const usage=process.memoryUsage();peakRss=Math.max(peakRss,usage.rss);peakHeap=Math.max(peakHeap,usage.heapUsed);
     peakActiveTenants=Math.max(peakActiveTenants,f.services.reduce((n,s)=>n+s.activeTenants.size,0));
     const pending=f.db.messages.rows.filter(r=>r.status==='pending'||r.status==='sending').length;peakPending=Math.max(peakPending,pending);
     const active=f.services.some(s=>s.activeTenants.size);
     if(!pending&&!active)break;
     if(performance.now()>deadline){timedOut=true;break;}
     await sleep(config.pollMs??10);
   }while(true);
   await Promise.all(f.services.flatMap(s=>[...s.activeTenants.values()]));
 } finally {await Promise.all(f.services.map(service=>service.onModuleDestroy()));histogram.disable();if(oldBurst===undefined)delete process.env.WHATSAPP_AI_BURST_MS;else process.env.WHATSAPP_AI_BURST_MS=oldBurst;}
 const wallDuration=performance.now()-start,state=f.state,duration=(state.lastActivityAt||performance.now())-start,cpu=process.cpuUsage(cpuStart);
 const incoming=f.db.messages.rows.filter(r=>r.direction==='IN'),outgoing=f.db.messages.rows.filter(r=>r.direction==='OUT');
 const failures=f.db.messages.rows.filter(r=>['failed','unknown'].includes(r.status));const pending=f.db.messages.rows.filter(r=>['pending','sending'].includes(r.status));
 const missingInputs=state.uniqueIncoming-incoming.length,unprocessed=incoming.filter(r=>r.status!=='received').length;
 const statuses=rows=>rows.reduce((out,row)=>(out[row.status]=(out[row.status]||0)+1,out),{});
 return{name:config.name,config,dimensions:{registeredTenants:config.tenants,activeTenants:config.tenants,activeCustomers:f.requests.length,distinctConversations:f.db.conversations.rows.length,uniqueIncoming:state.uniqueIncoming,webhookAttempts:state.receiveAttempts,peakAiConversations:state.peakAi,peakScheduledTenants:peakActiveTenants,peakAiPerTenant:Math.max(0,...state.peakTenantAi.values()),workers:f.services.length},durationMs:round(duration),harnessWallDurationMs:round(wallDuration),metricsMs:{webhookHandler:distribution(state.webhookMs),queueUntilOperation:distribution(state.queueMs),simulatedAi:distribution(state.aiMs),simulatedTransport:distribution(state.sendMs),operation:distribution(state.operationMs),receiveUntilUsefulReply:distribution(state.latencyMs),healthyTenantUsefulReply:distribution(state.healthyLatencyMs)},throughput:{incomingProcessedPerSecond:round((incoming.length-unprocessed)/(duration/1000)),repliesAcceptedPerSecond:round(state.sendCalls/(duration/1000))},integrity:{missingPersistedInputs:missingInputs,unprocessedInputs:unprocessed,pendingMessages:pending.length,duplicateExecution:state.duplicateExecution,crossTenantMismatch:state.tenantLeak,failedOrUnknownMessages:failures.length,errorRate:round(failures.length/Math.max(1,state.uniqueIncoming)),timeoutRate:timedOut?1:0,timedOut,incomingStatuses:statuses(incoming),outgoingStatuses:statuses(outgoing),failureReasons:[...new Set(failures.map(r=>r.error))]},slowHead:config.slowFirst?{simulatedSlowDelayMs:config.slowFirst,firstClientReplyMs:round((state.replyByKey.get('bot:'+f.requests[0].keys[0])||0)-(state.receiptByKey.get(f.requests[0].keys[0])||0)),lastClientReplyMs:round((state.replyByKey.get('bot:'+f.requests.at(-1).keys[0])||0)-(state.receiptByKey.get(f.requests.at(-1).keys[0])||0)),repliesAcceptedBeforeSlowHead:[...state.replyByKey.values()].filter(t=>t<(state.replyByKey.get('bot:'+f.requests[0].keys[0])||0)).length}:undefined,fairness:config.noisy?{healthyTenantServedBeforeNoisyTenantFinished:state.firstHealthyReply!=null&&state.lastHeavyReply!=null&&state.firstHealthyReply<state.lastHeavyReply}:undefined,resource:{peakPendingMessages:peakPending,peakRssMiB:round(peakRss/2**20),peakHeapMiB:round(peakHeap/2**20),heapDeltaMiB:round((process.memoryUsage().heapUsed-memoryStart.heapUsed)/2**20),cpuUserMs:round(cpu.user/1000),cpuSystemMs:round(cpu.system/1000),eventLoopDelayP95Ms:round(histogram.percentile(95)/1e6),eventLoopDelayMaxMs:round(histogram.max/1e6)},testDouble:{databaseCalls:Object.fromEntries(Object.entries(f.db).map(([k,model])=>[k,model.calls])),databaseSynchronousWorkMs:round(Object.values(f.db).reduce((n,model)=>n+model.workMs,0)),simulatedAiCalls:state.aiCalls,simulatedSends:state.sendCalls,warnings:[...new Set(state.warnings)].slice(0,10)}};
}
function scenarios(suite){
 const common={providerDelayMs:3,transportDelayMs:1,pollMs:10,mixed:true};
 if(suite==='residual')return [{...common,name:'slow-17-bounded-snapshot',tenants:1,clientsPerTenant:17,mixed:false,slowFirst:300}];
 const matrix=[... [5,10,25,50,100,200].map(clients=>({...common,name:`one-tenant-${clients}-clients`,tenants:1,clientsPerTenant:clients})),...[10,25,50,100,250,500,1000].map(tenants=>({...common,name:`multi-${tenants}-tenants-2-clients`,tenants,clientsPerTenant:2})),{...common,name:'noisy-neighbor',tenants:21,clientCounts:[200,...Array(20).fill(2)],noisy:true},{...common,name:'slow-conversation',tenants:1,clientsPerTenant:25,slowFirst:300},{...common,name:'two-workers-duplicates',tenants:25,clientsPerTenant:4,workers:2,duplicates:true},{...common,name:'fragment-bursts',tenants:5,clientsPerTenant:5,fragments:true,mixed:false,burstMs:50,outOfOrder:true},{...common,name:'production-poll-cadence',tenants:1,clientsPerTenant:10,mixed:false,pollMs:2000,providerDelayMs:30,transportDelayMs:5},{...common,name:'native-scheduler',tenants:1,clientsPerTenant:10,mixed:false,useNativeScheduler:true,providerDelayMs:30,transportDelayMs:5}];
 if(suite==='smoke')return matrix.filter(x=>['one-tenant-5-clients','two-workers-duplicates','fragment-bursts'].includes(x.name));
 if(suite==='native')return matrix.filter(x=>x.name==='native-scheduler');
 if(suite==='fairness')return matrix.filter(x=>['noisy-neighbor','slow-conversation'].includes(x.name));
 return matrix;
}
async function main(){
 const args=Object.fromEntries(process.argv.slice(2).reduce((all,v,i,list)=>v.startsWith('--')?[...all,[v.slice(2),list[i+1]]]:all,[]));
 const dist=path.resolve(args.dist||'Menu-Flow-backend/dist'),suite=args.suite||'full';
 process.env.WHATSAPP_APP_SECRET='offline';process.env.WHATSAPP_VERIFY_TOKEN='offline';process.env.WHATSAPP_ENCRYPTION_KEY='01'.repeat(32);process.env.WHATSAPP_GRAPH_VERSION='v25.0';process.env.WHATSAPP_PUBLIC_MENU_URL='https://menu.example.invalid';process.env.WHATSAPP_AI_QUEUE_V2='true';process.env.WHATSAPP_AI_FIRST='true';process.env.WHATSAPP_QUEUE_TENANTS='3';process.env.WHATSAPP_QUEUE_CONVERSATIONS='4';
 global.fetch=async()=>{throw Error('NETWORK DISABLED: this benchmark never calls a real provider');};
 const app=loadApplication(dist);
 const result={kind:'offline-application-orchestration-benchmark',generatedAt:new Date().toISOString(),node:process.version,platform:`${os.platform()} ${os.arch()}`,cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,hostname:'omitted',distLabel:args.label||path.basename(dist),dependencyLockSha256:fs.existsSync('package-lock.json')?crypto.createHash('sha256').update(fs.readFileSync('package-lock.json')).digest('hex'):null,serviceBuildSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(dist,'whatsapp/whatsapp.service.js'))).digest('hex'),limitations:['Database is an in-memory test double, without MongoDB networking, journaling, replicas or query planning.','AI respond and Meta transport are deterministic simulated providers, not language-model quality or paid API latency.','Except production-poll-cadence and native-scheduler, scheduler is invoked every 10 ms for feasible large-scale local testing; shipped default timer may differ.','Request admission invokes the application handler directly, not HTTP parsing/signature verification.','Mock replies contain no real cart/order mutations; duplicate checks refer to input/turn/reply orchestration, not a full payment integration.','Heap deltas from short runs include garbage-collector scheduling and are not proof of leaks.','Session-cleanup sweeps are deferred to isolate message scheduling in this fixture.','AI admission control is not benchmarked here because ai.respond is replaced; it has separate regression tests.','These results cannot establish how many tenants the production infrastructure supports.'],results:[]};
 for(const config of scenarios(suite)){const measured=await runScenario(app,config);result.results.push(measured);console.log(JSON.stringify({name:measured.name,durationMs:measured.durationMs,conversations:measured.dimensions.distinctConversations,p95:measured.metricsMs.receiveUntilUsefulReply.p95,incomingPerSecond:measured.throughput.incomingProcessedPerSecond,integrity:measured.integrity}));if(args.out){fs.mkdirSync(path.dirname(path.resolve(args.out)),{recursive:true});fs.writeFileSync(args.out,JSON.stringify(result,null,2)+'\n');}}
 if(result.results.some(r=>r.integrity.missingPersistedInputs||r.integrity.unprocessedInputs||r.integrity.duplicateExecution||r.integrity.crossTenantMismatch||r.integrity.failedOrUnknownMessages))process.exitCode=1;
}
if(require.main===module)main().catch(error=>{console.error(error.stack);process.exitCode=1;});
module.exports={fixture,runScenario,loadApplication,distribution,scenarios};
