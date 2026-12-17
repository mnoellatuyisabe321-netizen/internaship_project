import { apiUrl } from '../../lib/api';

export async function adminRequest<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const response=await fetch(apiUrl('/api/admin'+path),{method,credentials:'include',headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 if(response.status===204)return undefined as T;
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'The server could not complete that action.');
 return data as T;
}
export async function applicationRequest<T>(path:string,method='GET',body?:BodyInit,contentType=true):Promise<T>{
 const response=await fetch(apiUrl(path),{method,credentials:'include',headers:contentType&&body?{'Content-Type':'application/json'}:undefined,body});
 if(response.status===204)return undefined as T;
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'The server could not complete that action.');
 return data as T;
}
