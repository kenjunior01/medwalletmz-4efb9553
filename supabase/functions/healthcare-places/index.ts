import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { currentUser } from '../_shared/requestAuth.ts';
import { signDetailToken, verifyDetailToken } from '../_shared/placeToken.ts';
const point=z.object({lat:z.number().min(-90).max(90),lng:z.number().min(-180).max(180)}).strict();
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('address-autocomplete'),input:z.string().trim().min(3).max(150),sessionToken:z.string().uuid(),countryCode:z.string().regex(/^[A-Z]{2}$/)}).strict(),
 z.object({action:z.literal('address-details'),placeId:z.string().regex(/^[A-Za-z0-9_-]{1,256}$/),sessionToken:z.string().uuid(),token:z.string().max(100)}).strict(),
 z.object({action:z.literal('reverse-address'),location:point}).strict(),
 z.object({action:z.literal('search'),query:z.string().trim().min(2).max(150),location:point.optional()}).strict(),
 z.object({action:z.literal('nearby'),location:point,radius:z.number().min(100).max(30000).default(5000),types:z.array(z.enum(['hospital','pharmacy','doctor','dentist','physiotherapist','veterinary_care'])).min(1).max(6)}).strict(),
 z.object({action:z.literal('details'),placeId:z.string().regex(/^[A-Za-z0-9_-]{1,256}$/),token:z.string().max(100).optional()}).strict(),
 z.object({action:z.literal('photo'),name:z.string().regex(/^places\/[A-Za-z0-9_-]{1,256}\/photos\/[A-Za-z0-9_-]{1,512}$/),token:z.string().max(100)}).strict(),
 z.object({action:z.literal('route'),origin:point,destination:point,mode:z.enum(['driving','walking','bicycling']).default('driving')}).strict(),
]);
const gateway='https://connector-gateway.lovable.dev/google_maps';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
const searchMask='places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri,places.attributions,places.primaryType,places.businessStatus';
const detailMask='id,displayName,formattedAddress,location,internationalPhoneNumber,nationalPhoneNumber,websiteUri,googleMapsUri,rating,userRatingCount,regularOpeningHours,currentOpeningHours,utcOffsetMinutes,photos,reviews,attributions,accessibilityOptions';
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST')return json({error:'Método inválido'},405);
 try{
  const identity=await currentUser(req);
  if(!identity)return json({error:'Entre na sua conta para consultar informação Google.'},401);
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return json({error:'Verifique os dados da pesquisa.',fields:parsed.error.flatten().fieldErrors},400);
  const key=Deno.env.get('LOVABLE_API_KEY'),mapsKey=Deno.env.get('GOOGLE_MAPS_API_KEY'),signing=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!key||!mapsKey||!signing)return json({error:'A ligação Google precisa de configuração.'},503);
  const input=parsed.data;let path='',body:unknown,mask='',method='POST';
  if(input.action==='address-autocomplete'){
   path='/places/v1/places:autocomplete';mask='suggestions.placePrediction.placeId,suggestions.placePrediction.text.text';
   body={input:input.input,sessionToken:input.sessionToken,includedRegionCodes:[input.countryCode.toLowerCase()],languageCode:'pt'};
  }else if(input.action==='address-details'){
   if(!await verifyDetailToken(signing,identity.user.id,`address:${input.sessionToken}:${input.placeId}`,input.token))return json({error:'Pesquise novamente a morada antes de a selecionar.'},403);
   path=`/places/v1/places/${input.placeId}?sessionToken=${encodeURIComponent(input.sessionToken)}`;method='GET';mask='id,formattedAddress,location,addressComponents';
  }else if(input.action==='reverse-address'){
   path=`/maps/api/geocode/json?latlng=${input.location.lat},${input.location.lng}&language=pt`;method='GET';
  }else if(input.action==='details'){
   let permitted=!!input.token&&await verifyDetailToken(signing,identity.user.id,input.placeId,input.token);
   if(!permitted){const {data}=await identity.client.from('clinics').select('id').eq('google_place_id',input.placeId).eq('is_active',true).limit(1);permitted=!!data?.length;}
   if(!permitted)return json({error:'Pesquise a instituição antes de abrir os detalhes.'},403);
   path=`/places/v1/places/${input.placeId}`;method='GET';mask=detailMask;
  }else if(input.action==='photo'){
   if(!await verifyDetailToken(signing,identity.user.id,input.name,input.token))return json({error:'Abra novamente os detalhes para ver a fotografia.'},403);
   path=`/places/v1/${input.name}/media?maxWidthPx=800&skipHttpRedirect=true`;method='GET';
  }else if(input.action==='search'){
   path='/places/v1/places:searchText';mask=searchMask;
   body={textQuery:input.query,languageCode:'pt',pageSize:20,...(input.location?{locationBias:{circle:{center:{latitude:input.location.lat,longitude:input.location.lng},radius:20000}}}:{})};
  }else if(input.action==='nearby'){
   path='/places/v1/places:searchNearby';mask=searchMask;
   body={languageCode:'pt',includedTypes:input.types,maxResultCount:20,rankPreference:'DISTANCE',locationRestriction:{circle:{center:{latitude:input.location.lat,longitude:input.location.lng},radius:input.radius}}};
  }else{
   path='/routes/directions/v2:computeRoutes';mask='routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline';
   const waypoint=(p:{lat:number;lng:number})=>({location:{latLng:{latitude:p.lat,longitude:p.lng}}});
   body={origin:waypoint(input.origin),destination:waypoint(input.destination),travelMode:({driving:'DRIVE',walking:'WALK',bicycling:'BICYCLE'} as const)[input.mode],languageCode:'pt-PT',units:'METRIC',...(input.mode==='driving'?{routingPreference:'TRAFFIC_AWARE'}:{})};
  }
  const response=await fetch(gateway+path,{method,headers:{Authorization:`Bearer ${key}`,'X-Connection-Api-Key':mapsKey,'Content-Type':'application/json',...(mask?{'X-Goog-FieldMask':mask}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});
  if(!response.ok){
   const details=await response.text();console.error('Google healthcare failed',response.status,details);
   let reason='';try{reason=JSON.parse(details)?.error?.details?.find((v:{reason?:string})=>v.reason)?.reason||'';}catch{}
   const error=reason==='API_KEY_HTTP_REFERRER_BLOCKED'?'A chave Google do servidor está limitada a websites; o proprietário deve usar restrições de servidor na Google Cloud.':reason==='API_KEY_SERVICE_BLOCKED'?'A chave Google não permite este serviço; o proprietário deve ativá-lo na Google Cloud.':response.status===403?'A Google recusou o acesso. Verifique as permissões da ligação.':response.status===429?'O limite de consultas Google foi atingido. Tente mais tarde.':'A Google não conseguiu concluir o pedido.';
   return json({error,status:response.status},response.status);
  }
  const data=await response.json();
  if(input.action==='address-autocomplete'){
   const suggestions=await Promise.all((data.suggestions??[]).filter((s:any)=>s.placePrediction?.placeId&&s.placePrediction?.text?.text).slice(0,5).map(async(s:any)=>({placeId:s.placePrediction.placeId,text:s.placePrediction.text.text,token:await signDetailToken(signing,identity.user.id,`address:${input.sessionToken}:${s.placePrediction.placeId}`)})));
   return json({suggestions,source:'Google Maps'});
  }
  if(input.action==='address-details'){
   const component=(data.addressComponents??[]).find((c:any)=>c.types?.some((t:string)=>['neighborhood','sublocality_level_1','sublocality'].includes(t)));
   if(!data.formattedAddress||!data.location)return json({error:'Não foi encontrada uma morada completa. Escreva-a manualmente.'},404);
   return json({address:data.formattedAddress,lat:data.location.latitude,lng:data.location.longitude,neighborhood:component?.longText});
  }
  if(input.action==='reverse-address'){
   if(data.status!=='OK')return json({error:data.status==='ZERO_RESULTS'?'Não foi encontrada uma morada nesta localização. Escreva-a manualmente.':'A Google não conseguiu converter a localização numa morada.',status:data.status},data.status==='ZERO_RESULTS'?404:502);
   const result=data.results?.[0];
   const component=(result?.address_components??[]).find((c:any)=>c.types?.some((t:string)=>['neighborhood','sublocality_level_1','sublocality'].includes(t)));
   if(!result?.formatted_address)return json({error:'Morada indisponível. Escreva-a manualmente.'},404);
   return json({address:result.formatted_address,lat:input.location.lat,lng:input.location.lng,neighborhood:component?.long_name});
  }
  if(input.action==='search'||input.action==='nearby'){
   const places=await Promise.all((data.places??[]).slice(0,20).map(async(p:{id:string})=>({...p,detailToken:await signDetailToken(signing,identity.user.id,p.id)})));
   return json({places,source:'Google Maps',fetchedAt:new Date().toISOString()});
  }
  if(input.action==='details'){
   const photos=await Promise.all((data.photos??[]).slice(0,5).map(async(p:{name:string})=>({...p,photoToken:await signDetailToken(signing,identity.user.id,p.name)})));
   return json({place:{...data,photos,reviews:(data.reviews??[]).slice(0,5)},source:'Google Maps',fetchedAt:new Date().toISOString()});
  }
  if(input.action==='route'){
   const route=data.routes?.[0];const duration=typeof route?.duration==='string'&&/^\d+(\.\d+)?s$/.test(route.duration)?Number(route.duration.slice(0,-1)):NaN;
   if(!route||!Number.isFinite(duration)||!Number.isFinite(route.distanceMeters??0))return json({error:'Não foi encontrado um percurso disponível.'},404);
   return json({distanceMeters:route.distanceMeters??0,durationSeconds:duration,polyline:route.polyline?.encodedPolyline,via:'google_routes'});
  }
  let image:URL;try{image=new URL(data.photoUri);}catch{return json({error:'Fotografia indisponível'},404);}
  if(image.protocol!=='https:'||!['.googleusercontent.com','.googleapis.com'].some(h=>image.hostname.endsWith(h)))return json({error:'Fotografia indisponível'},404);
  return json({photoUri:image.href});
 }catch(error){console.error('healthcare-places',error instanceof Error?error.name:'Unknown');return json({error:'Serviço Google temporariamente indisponível.'},503);}
});
