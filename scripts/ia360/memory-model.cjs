'use strict';
// Test double only. This is not MongoDB: no network, disk, replica set or index planner.
// Execute the application unchanged while keeping provider/load tests offline.
const { performance } = require('node:perf_hooks');
const copy = value => value === undefined ? undefined : structuredClone(value);
const pathValue = (row, path) => String(path).split('.').reduce((value, key) => value == null ? undefined : value[key], row);
const scalar = value => value instanceof Date ? +value : value && typeof value === 'object' && value.toHexString ? value.toHexString() : value;
const eq = (a,b) => Array.isArray(a) && !Array.isArray(b) ? a.some(v=>eq(v,b)) : scalar(a) === scalar(b) || a == null && b == null;
function matchValue(actual, wanted) {
  if (wanted instanceof Date || wanted == null || typeof wanted !== 'object' || wanted.toHexString) return eq(actual, wanted);
  if (wanted instanceof RegExp) return wanted.test(String(actual ?? ''));
  if (!Object.keys(wanted).some(k=>k.startsWith('$'))) return JSON.stringify(actual) === JSON.stringify(wanted);
  return Object.entries(wanted).every(([op, value]) => {
    switch(op) {
      case '$exists': return (actual !== undefined) === value;
      case '$eq': return eq(actual,value);
      case '$ne': return !eq(actual,value);
      case '$in': return value.some(v=>matchValue(actual,v));
      case '$nin': return !value.some(v=>matchValue(actual,v));
      case '$lt': return actual != null && scalar(actual) < scalar(value);
      case '$lte': return actual != null && scalar(actual) <= scalar(value);
      case '$gt': return actual != null && scalar(actual) > scalar(value);
      case '$gte': return actual != null && scalar(actual) >= scalar(value);
      case '$regex': return new RegExp(value, wanted.$options || '').test(String(actual ?? ''));
      case '$options': return true;
      case '$not': return !matchValue(actual,value);
      case '$size': return Array.isArray(actual) && actual.length === value;
      default: throw new Error(`Unsupported test-double query operator: ${op}`);
    }
  });
}
function matches(row, filter = {}) {
  return Object.entries(filter).every(([key,value]) => {
    if(key === '$or') return value.some(v=>matches(row,v));
    if(key === '$and') return value.every(v=>matches(row,v));
    if(key === '$nor') return !value.some(v=>matches(row,v));
    if(key.startsWith('$')) throw new Error(`Unsupported test-double filter: ${key}`);
    return matchValue(pathValue(row,key),value);
  });
}
function setPath(row,path,value) { const keys=path.split('.');const last=keys.pop();let target=row;for(const key of keys)target=target[key]??=(/^\d+$/.test(keys[keys.indexOf(key)+1]??'')?[]:{});target[last]=copy(value); }
function unsetPath(row,path) { const keys=path.split('.');const last=keys.pop();let target=row;for(const key of keys){target=target?.[key];if(!target)return;}delete target[last]; }
function apply(row, update, inserted) {
  if(inserted)for(const [key,value]of Object.entries(update.$setOnInsert||{}))setPath(row,key,value);
  for(const [key,value]of Object.entries(update.$set||{}))setPath(row,key,value);
  for(const key of Object.keys(update.$unset||{}))unsetPath(row,key);
  for(const [key,value]of Object.entries(update.$inc||{}))setPath(row,key,(pathValue(row,key)||0)+value);
  for(const [key,value]of Object.entries(update.$max||{}))if(pathValue(row,key) == null || scalar(value)>scalar(pathValue(row,key)))setPath(row,key,value);
  for(const [key,value]of Object.entries(update.$min||{}))if(pathValue(row,key) == null || scalar(value)<scalar(pathValue(row,key)))setPath(row,key,value);
  for(const [key,value]of Object.entries(update.$push||{})){const arr=pathValue(row,key)||[];arr.push(...(value&&value.$each?copy(value.$each):[copy(value)]));if(value&&Number.isInteger(value.$slice))arr.splice(0,Math.max(0,arr.length+value.$slice));setPath(row,key,arr);}
  for(const [key,value]of Object.entries(update.$addToSet||{})){const arr=pathValue(row,key)||[];for(const item of value&&value.$each?value.$each:[value])if(!arr.some(v=>eq(v,item)))arr.push(copy(item));setPath(row,key,arr);}
  for(const [key,value]of Object.entries(update.$pull||{}))setPath(row,key,(pathValue(row,key)||[]).filter(v=>!matchValue(v,value)));
  for(const key of Object.keys(update))if(!['$setOnInsert','$set','$unset','$inc','$max','$min','$push','$addToSet','$pull'].includes(key))throw new Error(`Unsupported test-double update: ${key}`);
}
function sortRows(rows,sort) { return rows.sort((a,b)=>{for(const [key,direction]of Object.entries(sort||{})){const av=scalar(pathValue(a,key)),bv=scalar(pathValue(b,key));const c=av===bv?0:av==null?-1:bv==null?1:av<bv?-1:1;if(c)return c*direction;}return 0;}); }
// Only expression operators used by the application queue's eligibility aggregate.
function aggregateValue(row, expression) {
 if(typeof expression === 'string' && expression.startsWith('$'))return pathValue(row,expression.slice(1));
 if(expression && typeof expression === 'object' && !(expression instanceof Date)){
  if(expression.$cond){const [condition,yes,no]=expression.$cond;return aggregateValue(row,aggregateValue(row,condition)?yes:no);}
  if(expression.$and)return expression.$and.every(value=>aggregateValue(row,value));
  if(expression.$eq){const [left,right]=expression.$eq;return eq(aggregateValue(row,left),aggregateValue(row,right));}
  if(expression.$lte){const [left,right]=expression.$lte;return scalar(aggregateValue(row,left))<=scalar(aggregateValue(row,right));}
  if(expression.$ifNull){const [value,fallback]=expression.$ifNull;return aggregateValue(row,value)??aggregateValue(row,fallback);}
 }
 return expression;
}
class Query {
 constructor(run){this.run=run;this.order=null;this.cap=null;this.offset=0;}
 select(){return this;}
 session(){return this;}
 sort(order){this.order=order;return this;}
 limit(cap){this.cap=cap;return this;}
 skip(offset){this.offset=offset;return this;}
 lean(){return this.exec();}
 async exec(){let result=await this.run(this.order);if(Array.isArray(result)){if(this.order)sortRows(result,this.order);result=result.slice(this.offset,this.cap==null?undefined:this.offset+this.cap);}return copy(result);}
 then(yes,no){return this.exec().then(yes,no);}
}
class MemoryModel {
 constructor(name, rows=[], options={}){this.name=name;this.rows=rows.map(copy);this.options=options;this.next=options.start||1;this.calls={};this.workMs=0;this.rebuild();
  // Offline support for transaction callers. Real isolation/concurrency is verified with MongoDB.
  let tail=Promise.resolve();
  this.db={transaction:async work=>{
   const previous=tail;let release;tail=new Promise(resolve=>{release=resolve;});await previous;
   const snapshots=new Map();
   const session={remember:model=>{if(!snapshots.has(model))snapshots.set(model,{rows:copy(model.rows),next:model.next});}};
   try{return await work(session);}
   catch(error){for(const [model,snapshot]of snapshots){model.rows=snapshot.rows;model.next=snapshot.next;model.rebuild();}throw error;}
   finally{release();}
  }};
 }
 rebuild(){this.maps={};for(const key of ['_id','key','restaurantId','conversationId','phoneNumberId']){const index=new Map();for(const row of this.rows){const value=String(scalar(row[key]));if(!index.has(value))index.set(value,new Set());index.get(value).add(row);}this.maps[key]=index;}}
 record(operation,work){const start=performance.now();try{this.calls[operation]=(this.calls[operation]||0)+1;return work();}finally{this.workMs+=performance.now()-start;}}
 candidates(filter){let best=this.rows;for(const key of Object.keys(this.maps)){const value=filter?.[key];if(value==null||typeof value==='object'&&!value.toHexString)continue;const subset=this.maps[key].get(String(scalar(value)));if(!subset)return [];if(subset.size<best.length)best=[...subset];}return best;}
 find(filter={}){return new Query(()=>this.record('find',()=>this.candidates(filter).filter(r=>matches(r,filter))));}
 findOne(filter={}){return new Query(order=>this.record('findOne',()=>{const rows=this.candidates(filter).filter(r=>matches(r,filter));if(order)sortRows(rows,order);return rows[0]||null;}));}
 findById(id){return this.findOne({_id:id});}
 async exists(filter={}){return this.record('exists',()=>this.candidates(filter).some(r=>matches(r,filter)));}
 async countDocuments(filter={}){return this.record('countDocuments',()=>this.candidates(filter).filter(r=>matches(r,filter)).length);}
 async distinct(key,filter={}){return this.record('distinct',()=>[...new Set(this.candidates(filter).filter(r=>matches(r,filter)).map(r=>pathValue(r,key)))]);}
 create(value,options={}){options.session?.remember?.(this);return Promise.resolve(this.record('create',()=>Array.isArray(value)?value.map(row=>this.insert(row)):this.insert(value)));}
 insert(value){const row={...copy(this.options.defaults||{}),...copy(value)};if(!row._id)row._id=(this.next++).toString(16).padStart(24,'0');if(!row.createdAt)row.createdAt=new Date();if(!row.updatedAt)row.updatedAt=new Date();for(const keys of this.options.unique||[]){if(this.rows.some(r=>keys.every(k=>eq(r[k],row[k]))))throw Object.assign(new Error('duplicate fixture key'),{code:11000});}this.rows.push(row);this.indexInsert(row);return copy(row);}
 indexInsert(row){for(const [key,index]of Object.entries(this.maps)){const value=String(scalar(row[key]));if(!index.has(value))index.set(value,new Set());index.get(value).add(row);}}
 refreshIndex(row,before){for(const [key,index]of Object.entries(this.maps)){const value=String(scalar(row[key]));const prior=String(scalar(before[key]));if(value!==prior){index.get(prior)?.delete(row);if(!index.has(value))index.set(value,new Set());index.get(value).add(row);}}}
 updateOne(filter,update,options={}){options.session?.remember?.(this);return Promise.resolve(this.record('updateOne',()=>this.update(filter,update,options)));}
 update(filter,update,options={},returnRow=false){let row=this.candidates(filter).find(r=>matches(r,filter));let inserted=false;if(!row&&options.upsert){const seed=Object.fromEntries(Object.entries(filter).filter(([k,v])=>!k.startsWith('$')&&(v==null||typeof v!=='object'||v.toHexString)));apply(seed,update,true);const insertedRow=this.insert(seed);row=this.maps._id.get(String(insertedRow._id)).values().next().value;inserted=true;}
 if(!row)return returnRow?null:{matchedCount:0,modifiedCount:0,upsertedCount:0};const before={...row};if(!inserted)apply(row,update,false);if(options.timestamps!==false)row.updatedAt=new Date();this.refreshIndex(row,before);return returnRow?row:{matchedCount:inserted?0:1,modifiedCount:inserted?0:1,upsertedCount:inserted?1:0,upsertedId:inserted?row._id:undefined};}
 findOneAndUpdate(filter,update,options={}){return new Query(()=>this.record('findOneAndUpdate',()=>this.update(filter,update,options,true)));}
 async updateMany(filter,update,options={}){return this.record('updateMany',()=>{const rows=this.candidates(filter).filter(r=>matches(r,filter));for(const row of rows){const before={...row};apply(row,update,false);if(options.timestamps!==false)row.updatedAt=new Date();this.refreshIndex(row,before);}return{matchedCount:rows.length,modifiedCount:rows.length};});}
 async deleteMany(filter){return this.record('deleteMany',()=>{const before=this.rows.length;this.rows=this.rows.filter(r=>!matches(r,filter));this.rebuild();return{deletedCount:before-this.rows.length};});}
 aggregate(pipeline){return new Query(()=>this.record('aggregate',()=>this.aggregateRows(this.candidates(pipeline[0]?.$match),pipeline)));}
 aggregateRows(rows,pipeline){for(const stage of pipeline){if(stage.$match)rows=rows.filter(r=>matches(r,stage.$match));else if(stage.$sort)rows=sortRows([...rows],stage.$sort);else if(stage.$limit!=null)rows=rows.slice(0,stage.$limit);else if(stage.$facet){
   rows=[Object.fromEntries(Object.entries(stage.$facet).map(([name,stages])=>[name,this.aggregateRows(rows,stages)]))];
  }else if(stage.$group){const grouped=new Map();for(const row of rows){const id=pathValue(row,stage.$group._id.slice(1));let group=grouped.get(String(id));if(!group){group={_id:id};grouped.set(String(id),group);}for(const [key,spec]of Object.entries(stage.$group)){if(key==='_id')continue;if(spec.$first!==undefined&&!(key in group))group[key]=pathValue(row,spec.$first.slice(1))??null;else if(spec.$min!==undefined){const value=pathValue(row,spec.$min.slice(1));if(group[key]==null||value<group[key])group[key]=value;}else if(spec.$max!==undefined){const value=aggregateValue(row,spec.$max);if(group[key]==null||value>group[key])group[key]=value;}else if(spec.$sum!==undefined)group[key]=(group[key]||0)+(typeof spec.$sum==='number'?spec.$sum:pathValue(row,spec.$sum.slice(1))||0);else if(!('$first'in spec)&&!('$min'in spec)&&!('$sum'in spec)&&!('$max'in spec))throw Error('Unsupported aggregate accumulator');}}rows=[...grouped.values()];}else throw new Error(`Unsupported aggregation stage ${Object.keys(stage)[0]}`);}return rows;}
 async init(){return this;}
}
module.exports={MemoryModel,matches,matchValue,pathValue,copy};
