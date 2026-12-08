// External dependency stand-ins for running the actual service against JS test fixtures.
// No application modules with behavior are replaced except Nest/Mongoose metadata and unused OrdersService constructor.
const Module=require('node:module');const old=Module._load;
const deco=()=>()=>{};const exception=class extends Error{};
const common={BadRequestException:exception,ConflictException:exception,NotFoundException:exception,ServiceUnavailableException:exception,Injectable:deco,Logger:class{log(){}warn(){}error(){}debug(){}}};
class ObjectId{constructor(id){this.id=id||'0'.repeat(24);}toString(){return String(this.id)}static isValid(id){return /^[a-f\d]{24}$/i.test(String(id))}}
const metadata=names=>Object.fromEntries(names.map(name=>[name,{[name]:class{}}[name]]));
Module._load=function(request,parent,isMain){
 if(request==='@nestjs/common')return common;
 if(request==='@nestjs/mongoose')return {InjectModel:deco};
 if(request==='mongoose')return {Types:{ObjectId}};
 if(parent?.filename?.endsWith('/dist/whatsapp/whatsapp-ai.service.js')||parent?.filename?.endsWith('/dist/whatsapp/whatsapp.service.js')){
  if(request==='../common/schemas')return metadata(['Restaurant','RestaurantSettings','Category','DeliveryZone','Order','Payment','Product']);
  if(request==='../restaurants/restaurant-development-settings.schema')return metadata(['RestaurantDevelopmentSettings']);
  if(request==='../orders/orders.service')return metadata(['OrdersService']);
  if(request==='./whatsapp.schemas')return metadata(['WhatsappConnection','WhatsappConversation','WhatsappMessage']);
  if(request==='./whatsapp-ai.schema')return metadata(['WhatsappAiUsage']);
 }
 return old.apply(this,arguments);
};
