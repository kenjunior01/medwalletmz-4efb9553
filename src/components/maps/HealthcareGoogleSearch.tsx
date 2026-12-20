import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from '@/contexts/LocationContext';
import { healthcareGoogle } from '@/lib/healthcareGoogle';
import { fmtDuration } from '@/lib/googleRoutes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlaceReviewsList } from './PlaceDetailsWidgets';

function external(value?:string) {try{const url=new URL(value||'');return url.protocol==='https:'||url.protocol==='http:'?url.href:undefined;}catch{return undefined;}}
export function HealthcareGoogleSearch({initialQuery='',category='hospital'}:{initialQuery?:string;category?:string}){
 const {user}=useAuth();const nav=useNavigate();const {coordinates,requestLocation}=useLocation();
 const [query,setQuery]=useState(initialQuery);const [request,setRequest]=useState<object|null>(null);const [selected,setSelected]=useState<any>(null);const [routeRequested,setRouteRequested]=useState(false);const [photoRequested,setPhotoRequested]=useState(false);
 const location=coordinates?{lat:coordinates.latitude,lng:coordinates.longitude}:undefined;
 const search=useQuery({queryKey:['healthcare-google-search',user?.id,request],queryFn:()=>healthcareGoogle(request!),enabled:!!user&&!!request,retry:false,gcTime:0,staleTime:Infinity});
 const detail=useQuery({queryKey:['healthcare-google-detail',user?.id,selected?.id,selected?.detailToken],queryFn:()=>healthcareGoogle({action:'details',placeId:selected.id,token:selected.detailToken}),enabled:!!user&&!!selected,retry:false,gcTime:0,staleTime:Infinity});
 const p=detail.data?.place;
 const route=useQuery({queryKey:['healthcare-google-route',user?.id,p?.id,location],queryFn:()=>healthcareGoogle({action:'route',origin:location,destination:{lat:p.location.latitude,lng:p.location.longitude},mode:'driving'}),enabled:!!user&&routeRequested&&!!location&&!!p?.location,retry:false,gcTime:0,staleTime:Infinity});
 const photo=p?.photos?.[0];
 const image=useQuery({queryKey:['healthcare-google-photo',user?.id,photo?.name],queryFn:()=>healthcareGoogle({action:'photo',name:photo.name,token:photo.photoToken}),enabled:!!user&&photoRequested&&!!photo,retry:false,gcTime:0,staleTime:Infinity});
 const run=(body:object)=>{setSelected(null);setRouteRequested(false);setPhotoRequested(false);setRequest(body);};
 return <section className="rounded-2xl border bg-card p-4 space-y-3" aria-label="Pesquisa Google de instituições">
  <h2 className="font-bold">Instituições no Google Maps</h2>
  <p className="text-sm text-muted-foreground">Consulte contactos, horários, fotos e avaliações atuais. A pesquisa pode gerar custos e não representa todas as instituições.</p>
  {!user?<Button onClick={()=>nav('/auth?next='+encodeURIComponent(window.location.pathname+window.location.search))}>Entrar para pesquisar na Google</Button>:<>
   <form onSubmit={e=>{e.preventDefault();if(query.trim().length>=2)run({action:'search',query:query.trim(),...(location?{location}:{})});}} className="flex gap-2 flex-wrap">
    <Input className="flex-1 min-w-0" aria-label="Pesquisar instituições na Google" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Hospitais em Londres, farmácias em Maputo..."/>
    <Button type="submit" disabled={query.trim().length<2||search.isFetching}>Pesquisar na Google</Button>
   </form>
   <Button variant="outline" disabled={search.isFetching} onClick={()=>location?run({action:'nearby',location,radius:5000,types:category==='hospital'?['hospital']:category==='pharmacy'?['pharmacy']:['doctor','hospital']}):requestLocation()}>Pesquisar perto de mim</Button>
   {!location&&<p className="text-xs text-muted-foreground">Ative a localização para pesquisar perto de si e calcular percursos.</p>}
  </>}
  {search.isFetching&&<p role="status">A consultar Google...</p>}
  {search.error&&<p role="alert">{search.error.message}</p>}
  {search.data&&search.data.places.length===0&&<p>Nenhuma instituição encontrada nesta pesquisa.</p>}
  <div className="grid gap-2 sm:grid-cols-2">{search.data?.places.map((place:any)=><button key={place.id} className="text-left border rounded-xl p-3" onClick={()=>{setSelected(place);setRouteRequested(false);setPhotoRequested(false);}}><strong>{place.displayName?.text}</strong><p className="text-xs">{place.formattedAddress}</p>{typeof place.rating==='number'&&<p className="text-xs">{place.rating} / 5 · {place.userRatingCount??0} avaliações</p>}<span className="text-xs underline">Ver contactos e horários</span></button>)}</div>
  {detail.isFetching&&<p role="status">A consultar detalhes...</p>}{detail.error&&<p role="alert">{detail.error.message}</p>}
  {p&&<div className="border rounded-xl p-3 space-y-3">
   <h3 className="font-bold">{p.displayName?.text}</h3><p>{p.formattedAddress}</p>
   {(p.internationalPhoneNumber||p.nationalPhoneNumber)&&<p>Telefone: {p.internationalPhoneNumber||p.nationalPhoneNumber}</p>}
   {external(p.websiteUri)&&<a className="underline text-sm" href={external(p.websiteUri)} target="_blank" rel="noopener noreferrer">Website da instituição</a>}
   <div className="text-sm">{p.regularOpeningHours?.weekdayDescriptions?.length?p.regularOpeningHours.weekdayDescriptions.map((line:string)=><p key={line}>{line}</p>):<p>Horários não disponibilizados pela Google.</p>}</div>
   {photo&&<Button variant="outline" onClick={()=>setPhotoRequested(true)}>Ver fotografia Google</Button>}
   {image.data&&<figure><img className="max-h-64 w-full object-contain rounded-lg" src={image.data.photoUri} alt={p.displayName?.text}/><figcaption className="text-xs">{photo.authorAttributions?.map((a:any)=><span key={a.displayName}>{external(a.uri)?<a href={external(a.uri)} target="_blank" rel="noopener noreferrer">{a.displayName}</a>:a.displayName} </span>)} · Google Maps</figcaption></figure>}
   {image.error&&<p role="alert">{image.error.message}</p>}
   <PlaceReviewsList reviews={p.reviews} max={5}/>
   {p.location&&<Button variant="outline" onClick={()=>location?setRouteRequested(true):requestLocation()}>Calcular percurso de carro</Button>}
   {route.isFetching&&<p role="status">A calcular percurso...</p>}{route.error&&<p role="alert">{route.error.message}</p>}
   {route.data&&<p>{(route.data.distanceMeters/1000).toFixed(1)} km · {fmtDuration(route.data.durationSeconds)} (estimativa Google)</p>}
   {external(p.googleMapsUri)&&<a className="block underline text-sm" href={external(p.googleMapsUri)} target="_blank" rel="noopener noreferrer">Abrir no Google Maps</a>}
   {p.attributions?.map((a:any)=><p className="text-xs" key={a.provider}>{a.provider}</p>)}
  </div>}
  <p className="text-xs text-muted-foreground" translate="no">Google Maps</p>
 </section>;
}
