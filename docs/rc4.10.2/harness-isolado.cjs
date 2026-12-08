// Test-only stand-ins for absent external dependencies. Real Nest and MongoDB are not tested here.
const Module=require('node:module');const old=Module._load;
const deco=()=>()=>{};
class HttpException extends Error{constructor(message='',status=500){super(typeof message==='string'?message:JSON.stringify(message));this.status=status;this.response=message;}getStatus(){return this.status}getResponse(){return this.response}}
const exception=status=>class extends HttpException{constructor(message){super(message,status)}};
const common={HttpException,BadRequestException:exception(400),UnauthorizedException:exception(401),ForbiddenException:exception(403),NotFoundException:exception(404),ConflictException:exception(409),InternalServerErrorException:exception(500),BadGatewayException:exception(502),ServiceUnavailableException:exception(503),Injectable:deco,Logger:class{log(){}warn(){}error(){}debug(){}}};
let seq=0;
class ObjectId{constructor(id){this.id=id??(++seq).toString(16).padStart(24,'0');}toString(){return String(this.id)}toHexString(){return this.toString()}equals(v){return String(v)===this.toString()}static isValid(id){return /^[a-f\d]{24}$/i.test(String(id))}}
const metadata=names=>Object.fromEntries(names.map(name=>[name,{[name]:class{}}[name]]));
const restaurantSchemas={...metadata(['AuditLog','BusinessDay','DeliveryZone','EstablishmentTypeDefinition','Payment','Restaurant','RestaurantSettings','User','Category','Order','Product']),EstablishmentType:{RESTAURANT:'RESTAURANT',PHARMACY:'PHARMACY',CLOTHING:'CLOTHING',OTHER:'OTHER'},DeliveryCoverageType:{ALL:'ALL',SPECIFIC:'SPECIFIC'}};
Module._load=function(request,parent,isMain){
 if(request==='@nestjs/common')return common;
 if(request==='@nestjs/mongoose')return {InjectModel:deco};
 if(request==='mongoose')return {Types:{ObjectId}};
 const filename=parent?.filename||'';
 if(filename.endsWith('/dist/whatsapp/whatsapp-ai.service.js')||filename.endsWith('/dist/whatsapp/whatsapp.service.js')){
  if(request==='../common/schemas')return restaurantSchemas;
  if(request==='../restaurants/restaurant-development-settings.schema')return metadata(['RestaurantDevelopmentSettings']);
  if(request==='../orders/orders.service')return metadata(['OrdersService']);
  if(request==='./whatsapp.schemas')return metadata(['WhatsappConnection','WhatsappConversation','WhatsappMessage']);
  if(request==='./whatsapp-ai.schema')return metadata(['WhatsappAiUsage']);
 }
 if(filename.endsWith('/dist/restaurants/restaurants.service.js')){
  if(request==='../common/schemas')return restaurantSchemas;
  if(request==='../auth/auth.service')return metadata(['AuthService']);
  if(request==='../development-fee/development-fee.service')return metadata(['DevelopmentFeeService']);
  if(request==='./restaurant-development-settings.schema')return {...metadata(['RestaurantDevelopmentSettings']),DevelopmentFeeMode:{ALL_DIGITAL:'ALL_DIGITAL',AI_ONLY:'AI_ONLY'}};
  if(request==='bcrypt')return {hash:async()=>{throw Error('Password hashing not exercised')}};
 }
 return old.apply(this,arguments);
};
