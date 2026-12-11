// Node 22, backend compilado e Mongo local. Dados sinteticos em banco exclusivo por rodada.
const { randomUUID } = require('node:crypto');
const { performance, monitorEventLoopDelay } = require('node:perf_hooks');
const { setTimeout: delay } = require('node:timers/promises');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { WhatsappService } = require('../Menu-Flow-backend/dist/whatsapp/whatsapp.service');
const schemas = require('../Menu-Flow-backend/dist/whatsapp/whatsapp.schemas');
const common = require('../Menu-Flow-backend/dist/common/schemas');
const { encryptToken } = require('../Menu-Flow-backend/dist/whatsapp/whatsapp.logic');
const { Logger } = require('@nestjs/common');
Logger.overrideLogger(false);
const uri = process.env.WHATSAPP_TEST_MONGODB_URI;
if (!/^mongodb:\/\/127\.0\.0\.1:\d+\/(?:\?[^/]*)?$/.test(uri || '')) throw Error('Use Mongo descartável em 127.0.0.1, sem nome de banco.');
Object.assign(process.env, { WHATSAPP_APP_SECRET:'local', WHATSAPP_VERIFY_TOKEN:'local', WHATSAPP_GRAPH_VERSION:'v25.0',
  WHATSAPP_ENCRYPTION_KEY:'ab'.repeat(32), WHATSAPP_PUBLIC_MENU_URL:'https://example.test', WHATSAPP_AI_QUEUE_V2:'true' });
const now = () => performance.now();
const round = x => Number(x.toFixed(2));
function distribution(rows) {
  if (!rows.length) return null;
  const v = [...rows].sort((a,b)=>a-b), q = n => round(v[Math.ceil(n*v.length)-1]);
  return {n:v.length,mean:round(v.reduce((s,x)=>s+x,0)/v.length),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
}
async function scenario(tenants, clients, workers, waves) {
  const db = await mongoose.createConnection(uri,{dbName:'mf_bench_'+randomUUID().replaceAll('-',''),maxPoolSize:24,monitorCommands:true}).asPromise();
  const model = (type, ns) => db.model(type,ns[type+'Schema']);
  const conn=model('WhatsappConnection',schemas), conv=model('WhatsappConversation',schemas), msg=model('WhatsappMessage',schemas);
  const store=model('Restaurant',common), settings=model('RestaurantSettings',common), product=model('Product',common);
  const token=encryptToken('synthetic',process.env.WHATSAPP_ENCRYPTION_KEY);
  const shops=Array.from({length:tenants},(_,i)=>({_id:new mongoose.Types.ObjectId(),name:'Loja '+i,slug:'loja-'+i}));
  const ack=[],latencies=[],catalog=[],decision=[],send=[],queue=[],age=[],byKind={}, starts=new Map(), accepted=new Map();
  const interval=Number(process.env.MF_BENCH_INTERVAL_MS||0), hot=Number(process.env.MF_BENCH_HOT_CLIENTS||0);
  if(!Number.isSafeInteger(interval)||interval<0||interval>60000||!Number.isSafeInteger(hot)||hot<0||hot>200)throw Error('Perfil inválido');
  const offered=Number(process.env.MF_BENCH_OPEN_RPS||0);
  if(!Number.isSafeInteger(offered)||offered<0||offered>250||offered&&interval)throw Error('Taxa de entrada inválida');
  const coldWait=[], hotWait=[], probes=[], schedulerLag=[], pendingSamples=[];
  let pendingAtLastIngress=0;
  let active=0,peak=0,peakStores=0,unexpected=0,duplicates=0,errors=0,expired=0,inputs=0,peakRss=0,last=0;
  const activeStores=new Map(), services=[], loop=monitorEventLoopDelay({resolution:20});
  const activeConversations=new Set(), dbMs=[], contextMs=[], groupingMs=[], queueMs=[], processMs=[];
  let concurrentConflicts=0, postAckRaces=0;
  const nativeFetch=global.fetch;
  let cleanupTimeout;
  try {
    await Promise.all(Object.values(db.models).map(m=>m.init()));
    await store.insertMany(shops);
    await conn.insertMany(shops.map((s,i)=>({restaurantId:s._id,phoneNumberId:String(10000000+i),verifiedAt:new Date(),enabled:true,encryptedToken:token})));
    await product.insertMany(shops.map((s,i)=>({restaurantId:s._id,categoryId:new mongoose.Types.ObjectId(),name:'Produto '+i,price:12+i})));
    global.fetch=async(url,opts)=>{
      const u=new URL(url);assert.equal(u.hostname,'graph.facebook.com');
      const body=JSON.parse(opts.body), recipient=body.to, a=starts.get(recipient), start=now();
      if (!a || !u.pathname.endsWith('/'+a.phone+'/messages') || (a.kind!=='audio' && !body.text.body.includes(a.marker))) unexpected++;
      if (accepted.has(recipient)) duplicates++;
      await delay(4);
      const end=now();send.push(end-start);last=end;
      if (a){(byKind[a.kind]??=[]).push(end-a.start);latencies.push(end-a.start);}
      if(a)(a.phone==='10000000'?hotWait:coldWait).push(end-a.start);
      accepted.set(recipient,true);
      return Response.json({messages:[{id:randomUUID()}]});
    };
    const ai={enabled:async()=>true,linkedOrders:async()=>[],expectsConfirmation:async()=>false,
      respond:async(c,m)=>{
        const task=starts.get(c.customerPhone);queue.push(now()-task.start);if(task.enter)contextMs.push(now()-task.enter);
        const t=now(), entry=await product.findOne({restaurantId:c.restaurantId}).select('name price').lean();
        catalog.push(now()-t);
        const t2=now();await delay(task.kind==='complexa'?28:8);decision.push(now()-t2);
        return {text:entry.name+' | '+c.customerPhone+' | '+entry.price,source:'AI'};
      }};
    // Cada objeto possui agenda e leases independentes no mesmo processo/banco.
    for(let i=0;i<workers;i++){
      const svc=new WhatsappService(conn,conv,msg,store,settings,ai);
      const prepare=svc.prepareBurst.bind(svc);
      svc.prepareBurst=async(c,m)=>{
        const t=now();try{return await prepare(c,m);}finally{if(m.direction==='IN')groupingMs.push(now()-t);}
      };
      const processTurn=svc.process.bind(svc);
      svc.process=async(c,m)=>{
        const key=String(c.restaurantId), cid=String(m.conversationId), t=now();
        if(activeConversations.has(cid))concurrentConflicts++;activeConversations.add(cid);
        if(m.direction==='IN'){
          const id=Number(String(m.metaId).slice(1)), source=starts.get(String(5511000000000+id));
          if(source){source.enter=t;if(source.ack)queueMs.push(t-source.ack);else postAckRaces++;}
        }
        active++;peak=Math.max(peak,active);
        activeStores.set(key,(activeStores.get(key)||0)+1);peakStores=Math.max(peakStores,activeStores.size);
        try{return await processTurn(c,m);}finally{if(m.direction==='IN')processMs.push(now()-t);activeConversations.delete(cid);active--;const n=activeStores.get(key)-1;if(n)activeStores.set(key,n);else activeStores.delete(key);}
      };
      services.push(svc);await svc.onModuleInit();
    }
    db.getClient().on('commandSucceeded',e=>{dbMs.push(e.duration);});
    const cpu=process.cpuUsage(), begin=now();loop.enable();
    const sample=setInterval(()=>{peakRss=Math.max(peakRss,process.memoryUsage().rss);},50);
    cleanupTimeout=()=>clearInterval(sample);
    for(let w=0;w<waves;w++){
      if(w && interval)await delay(Math.max(0,begin+w*interval-now()));
      const jobs=[];for(let i=0;i<tenants;i++)for(let j=0;j<clients+(tenants>1&&i%10===0?1:0)+(i===0?hot:0);j++)jobs.push([i,j]);
      let cursor=0;
      await Promise.all(Array.from({length:Math.min(24,jobs.length)},async()=>{
        while(cursor<jobs.length){
          const k=cursor++,[i,j]=jobs[k], ordinal=w*jobs.length+k, phone=String(10000000+i);
          const recipient=String(5511000000000+ordinal), kind=ordinal%11===3?'audio':ordinal%5===2?'complexa':'consulta';
          const planned=begin+ordinal*1000/(offered||1);
          if(offered)await delay(Math.max(0,planned-now()));
          const start=now();if(offered)schedulerLag.push(start-planned);starts.set(recipient,{phone,start,kind,marker:'Produto '+i+' | '+recipient+' | '+(12+i)});
          const evt={type:kind==='audio'?'audio':'text',from:recipient,id:'m'+ordinal,timestamp:String(Math.floor(Date.now()/1000)),...(kind==='audio'?{audio:{id:'fake'}}:{text:{body:kind==='complexa'?'Quero saber mais sobre esse produto':'Qual o preço do produto?'}})};
          const payload={object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:phone},messages:[evt]}}]}]};
          try{await services[k%workers].receive(payload);starts.get(recipient).ack=now();ack.push(now()-start);inputs++;}
          catch{errors++;}
        }
      }));
      pendingAtLastIngress=starts.size-accepted.size;
      pendingSamples.push(pendingAtLastIngress);
      if(offered&&w+1<waves)continue;
      const deadline=now()+Math.max(90_000,tenants*1100);
      while(accepted.size<starts.size&&now()<deadline){
        await delay(100);
        const oldest=await msg.findOne({status:'pending'}).sort({createdAt:1}).select('createdAt').lean();
        if(oldest)age.push(Date.now()-oldest.createdAt.getTime());
        if(hot){const t=now();await store.findById(shops.at(-1)._id).select('slug').lean();probes.push(now()-t);}
      }
      if(accepted.size<starts.size){expired=starts.size-accepted.size;break;}
    }
    while(services.some(s=>s.activeTenants.size||s.busy))await delay(10);
    const duration=Math.max(1,last-begin), cpuTime=process.cpuUsage(cpu);
    const statuses=await msg.aggregate([{$group:{_id:{dir:'$direction',status:'$status'},n:{$sum:1}}}]);
    const result={tenants,baseClients:clients,workers,waves,waveIntervalMs:interval,offeredRps:offered,schedulerLagMs:distribution(schedulerLag),pendingAtLastIngress,pendingSamples,extraClientsFirstTenant:hot,inputs,responses:accepted.size,unexpected,duplicates,errors,expired,
      firstTenantMs:distribution(hotWait),otherTenantsMs:distribution(coldWait),storeProbeMs:distribution(probes),durationMs:round(duration),throughput:round(accepted.size*1000/duration),peakConversationsProcessing:peak,peakTenantsProcessing:peakStores,concurrentConflicts,postAckRaces,
      mongoCommandMs:distribution(dbMs),processInputMs:distribution(processMs),groupingDecisionMs:distribution(groupingMs),
      ackToProcessMs:distribution(queueMs),processToDecisionMs:distribution(contextMs),
      ackMs:distribution(ack),totalMs:distribution(latencies),byKindMs:Object.fromEntries(Object.entries(byKind).map(([k,v])=>[k,distribution(v)])),
      toDecisionMs:distribution(queue),catalogMs:distribution(catalog),simDecisionMs:distribution(decision),simSendMs:distribution(send),
      oldestPendingSampleMs:distribution(age),peakRssMiB:round(peakRss/1048576),cpuProcessMs:round((cpuTime.user+cpuTime.system)/1000),eventLoopP95Ms:round(loop.percentile(95)/1e6),statuses};
    console.log(JSON.stringify(result));
    if(unexpected||duplicates||concurrentConflicts||errors||expired||!statuses.some(s=>s._id.dir==='IN'&&s._id.status==='received'&&s.n===inputs)||!statuses.some(s=>s._id.dir==='OUT'&&s._id.status==='sent'&&s.n===inputs))process.exitCode=1;
  } finally {
    cleanupTimeout?.();loop.disable();services.forEach(s=>s.onModuleDestroy());
    global.fetch=nativeFetch;
    try{await db.dropDatabase();}finally{await db.close();}
  }
}
(async()=>{for(const spec of (process.argv[2]||'1x5,10x1').split(',')){
  if(!/^\d+x\d+(?:x\d+)?(?:x\d+)?$/.test(spec))throw Error('Use lojas x clientes [x workers x ondas].');
  const [t,c,w=1,n=1]=spec.split('x').map(Number);
  if(t<1||t>1000||c<1||c>200||t*c>2500||w<1||w>4||n<1||n>100)throw Error('Escala inválida');
  await scenario(t,c,w,n);
}})().catch(e=>{console.error(e);process.exitCode=1});
