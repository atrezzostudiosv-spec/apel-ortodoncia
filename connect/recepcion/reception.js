const base='https://vqlasuymyhpnmruimyfm.supabase.co';
const key='sb_publishable_CT3Vt99--nCLhhs8GcqxyQ_X5gvfCds';
const $=id=>document.getElementById(id);
let token=null, generation=0;
async function api(path,options={}){
 const res=await fetch(base+path,{...options,cache:'no-store',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers}});
 if(!res.ok)throw Error('Solicitud rechazada');
 return res.status===204?null:res.json();
}
function clear(){generation++;token=null;$('rows').replaceChildren();$('agenda').hidden=true;$('login').hidden=false;}
async function load(){
 const g=generation;
 $('rows').replaceChildren();
 const staff=await api('/rest/v1/apel_staff_session?select=role');
 if(g!==generation)return;
 if(!staff.length)throw Error('Acceso no autorizado');
 const now=new Date(), end=new Date(now.getTime()+7*86400000);
 const rows=await api('/rest/v1/apel_staff_agenda?select=id,starts_at,ends_at,kind,status,patient_name,professional_id&starts_at=gte.'+encodeURIComponent(now.toISOString())+'&starts_at=lt.'+encodeURIComponent(end.toISOString())+'&active=eq.true&order=starts_at.asc&limit=500');
 if(g!==generation)return;
 const check=await api('/rest/v1/apel_staff_session?select=role');
 if(g!==generation)return;
 if(!check.length)throw Error('Acceso no autorizado');
 const fmt=new Intl.DateTimeFormat('es-SV',{dateStyle:'medium',timeStyle:'short',timeZone:'America/El_Salvador'});
 for(const row of rows){const p=document.createElement('p');p.textContent=fmt.format(new Date(row.starts_at))+' · '+(row.kind==='block'?'Bloqueo':row.patient_name||'Cita')+' · '+(row.status||'');$('rows').append(p);}
 $('login').hidden=true;$('agenda').hidden=false;$('status').textContent=rows.length?'Próximos siete días · hora de El Salvador':'No hay citas activas en los próximos siete días.';
}
$('login').addEventListener('submit',async e=>{e.preventDefault();clear();const g=generation;const password=$('password').value;$('password').value='';try{const data=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('email').value.trim(),password})});if(g!==generation)return;token=data.access_token;await load();}catch{if(g===generation){clear();$('status').textContent='No se pudo acceder. Comprueba tus credenciales y permisos.';}}});
$('refresh').onclick=async()=>{const g=generation;try{await load();}catch{if(g===generation){clear();$('status').textContent='Sesión no disponible. Accede de nuevo.';}}};
$('logout').onclick=async()=>{const old=token;clear();$('status').textContent='Sesión cerrada.';if(old)try{await api('/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+old}});}catch{}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&token){clear();$('status').textContent='Accede de nuevo para consultar la agenda.';}});
