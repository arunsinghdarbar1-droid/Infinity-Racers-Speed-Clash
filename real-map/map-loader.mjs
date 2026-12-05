export const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
export async function requestMap(query,{fetcher=fetch,notify=()=>{},timeout=40000,validate=data=>Array.isArray(data?.elements)}={}){
 const errors=[];
 for(let i=0;i<endpoints.length;i++){
  notify('Loading map from server '+(i+1)+' of '+endpoints.length+'…');
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),timeout);
  try{
   const r=await fetcher(endpoints[i]+'?data='+encodeURIComponent(query),{signal:c.signal});
   if(!r.ok)throw Error('HTTP '+r.status);
   const data=await r.json();
   if(data?.remark||!validate(data))throw Error('Incomplete or unusable map response');
   return data;
  }catch(e){errors.push('Server '+(i+1)+': '+(e.name==='AbortError'?'timeout':e.message))}
  finally{clearTimeout(timer)}
 }
 throw Error(errors.join('; ')+'. Both map servers failed.');
}
