const A="https://ep-sparkling-glitter-blagrj27.neonauth.c-17.us-east-1.aws.neon.tech/neondb/auth";
const b=s=>Buffer.from(s,"base64url");
const F="savvo-financas";
async function doFirebase(h,p,s){
const{kid,alg}=JSON.parse(b(h));if(alg!=="RS256")return;
const{keys}=await(await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")).json();
const k=await crypto.subtle.importKey("jwk",keys.find(k=>k.kid===kid),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",k,b(s),Buffer.from(h+"."+p)))return;
const c=JSON.parse(b(p)),agora=Date.now()/1000;
if(c.exp>agora&&c.iat<=agora+60&&c.aud===F&&c.iss==="https://securetoken.google.com/"+F&&c.sub&&c.firebase?.sign_in_provider==="phone")return"fb:"+c.sub}
async function quem(r){try{
const[h,p,s]=(r.headers.get("authorization")||"").slice(7).split(".");
if(JSON.parse(b(h)).alg==="RS256")return await doFirebase(h,p,s);
const{kid}=JSON.parse(b(h));
const{keys}=await(await fetch(A+"/.well-known/jwks.json")).json();
const k=await crypto.subtle.importKey("jwk",keys.find(k=>k.kid===kid),{name:"Ed25519"},false,["verify"]);
if(!await crypto.subtle.verify("Ed25519",k,b(s),Buffer.from(h+"."+p)))return;
const c=JSON.parse(b(p));
if(c.exp>Date.now()/1000&&c.iss===new URL(A).origin)return c.sub}catch{}}
async function sql(query,params){
const u=process.env.DATABASE_URL;
const r=await fetch("https://"+new URL(u).hostname.replace(/^[^.]+\./,"api.")+"/sql",{method:"POST",headers:{"Neon-Connection-String":u,"Content-Type":"application/json"},body:JSON.stringify({query,params})});
if(!r.ok)throw new Error("sql "+r.status);
return(await r.json()).rows}
// autenticador (TOTP, RFC 6238)
const B32="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const aleatorio=n=>crypto.getRandomValues(new Uint8Array(n));
const emB32=u=>{let bits="";for(const x of u)bits+=x.toString(2).padStart(8,"0");return bits.match(/.{5}/g).map(q=>B32[parseInt(q,2)]).join("")};
const deB32=s=>{let bits="";for(const ch of s)bits+=B32.indexOf(ch).toString(2).padStart(5,"0");return Uint8Array.from(bits.match(/.{8}/g),q=>parseInt(q,2))};
async function hmac(chave,dados,hash){const k=await crypto.subtle.importKey("raw",chave,{name:"HMAC",hash},false,["sign"]);return Buffer.from(await crypto.subtle.sign("HMAC",k,dados))}
export async function totp(segredo,passo){
const m=Buffer.alloc(8);m.writeBigUInt64BE(BigInt(passo));
const h=await hmac(deB32(segredo),m,"SHA-1"),i=h[19]&15;
return String((h.readUInt32BE(i)&0x7fffffff)%1e6).padStart(6,"0")}
const resumo=async s=>Buffer.from(await crypto.subtle.digest("SHA-256",Buffer.from(s))).toString("base64url");
const assina=async(chave,id,exp)=>exp+"."+(await hmac(Buffer.from(chave),Buffer.from(id+"|"+exp),"SHA-256")).toString("base64url");
export async function liberado(sql,id,passe){
const[l]=await sql("select ativo,chave from savvo_totp where user_id=$1",[id]);
if(!l||!Number(l.ativo))return true;
const exp=Number(String(passe||"").split(".")[0]);
return exp>Date.now()&&passe===await assina(l.chave,id,exp)}
export async function dois(sql,id,d){
await sql("create table if not exists savvo_totp(user_id text primary key,segredo text not null,chave text not null,ativo int not null default 0,passo bigint not null default 0,falhas int not null default 0,bloqueio bigint not null default 0,recuperacao text not null default '[]')",[]);
let[l]=await sql("select * from savvo_totp where user_id=$1",[id]);
const ativo=!!l&&!!Number(l.ativo);
if(d.acao==="estado")return[{ativo}];
if(d.acao==="criar"){
if(ativo)return[{erro:"ja ativo"},409];
const segredo=emB32(aleatorio(20)),chave=emB32(aleatorio(20));
await sql("insert into savvo_totp(user_id,segredo,chave)values($1,$2,$3)on conflict(user_id)do update set segredo=$2,chave=$3",[id,segredo,chave]);
return[{segredo}]}
if(!l||!["ativar","entrar","desativar"].includes(d.acao))return[{erro:"invalido"},400];
// conta a tentativa antes de conferir: 5 erros bloqueiam por 5 minutos
const agora=Date.now();
if(Number(l.bloqueio)>agora)return[{erro:"Muitas tentativas. Espere 5 minutos."},429];
const[t]=await sql("update savvo_totp set falhas=falhas+1,bloqueio=case when falhas>=4 then $2::bigint else 0 end where user_id=$1 and bloqueio<=$3 returning falhas",[id,agora+3e5,agora]);
if(!t)return[{erro:"Muitas tentativas. Espere 5 minutos."},429];
const codigo=String(d.codigo||"").replace(/\s|-/g,""),passo=Math.floor(agora/3e4);
let certo=false;
if(/^\d{6}$/.test(codigo))for(const p of[passo,passo-1,passo+1]){
if(p>Number(l.passo)&&await totp(l.segredo,p)===codigo){
certo=(await sql("update savvo_totp set passo=$2 where user_id=$1 and passo<$2 returning passo",[id,p])).length>0;break}}
else if(ativo&&codigo.length===16){
const h=await resumo(codigo.toUpperCase()),lista=JSON.parse(l.recuperacao);
if(lista.includes(h))certo=(await sql("update savvo_totp set recuperacao=$2 where user_id=$1 and recuperacao=$3 returning user_id",[id,JSON.stringify(lista.filter(x=>x!==h)),l.recuperacao])).length>0}
if(!certo)return[{erro:"Código incorreto."},401];
await sql("update savvo_totp set falhas=0,bloqueio=0 where user_id=$1",[id]);
if(d.acao==="desativar"){await sql("delete from savvo_totp where user_id=$1",[id]);return[{ativo:false}]}
const passe=await assina(l.chave,id,agora+30*864e5);
if(d.acao==="entrar")return ativo?[{passe}]:[{erro:"invalido"},400];
const codigos=Array.from({length:6},()=>emB32(aleatorio(10)));
await sql("update savvo_totp set ativo=1,recuperacao=$2 where user_id=$1",[id,JSON.stringify(await Promise.all(codigos.map(resumo)))]);
return[{passe,codigos}]}
// exclusão da própria conta, com código enviado ao e-mail dela
export async function excluirConta(sql,id,codigo,origem){
const[u]=await sql('select email from neon_auth."user" where id::text=$1',[id]);
if(!u)return[{erro:"Esta conta não pode ser excluída por aqui."},400];
const v=await fetch(A+"/email-otp/check-verification-otp",{method:"POST",headers:{"Content-Type":"application/json",Origin:origem},body:JSON.stringify({email:u.email,type:"email-verification",otp:String(codigo||"").trim()})});
if(!v.ok)return[{erro:"Código inválido ou vencido. Nada foi apagado."},401];
await dois(sql,id,{acao:"estado"});
const l=await sql('with a as(delete from savvo_dados where user_id=$1),b as(delete from savvo_totp where user_id=$1)delete from neon_auth."user" where id::text=$1 returning id',[id]);
return l.length?[{ok:true}]:[{erro:"Não consegui excluir a conta."},500]}
export default{async fetch(r){
const o=r.headers.get("origin"),ok=(process.env.ORIGENS||"http://localhost:8000").split(",");
const H={Vary:"Origin","Cache-Control":"no-store"};
if(ok.includes(o))Object.assign(H,{"Access-Control-Allow-Origin":o,"Access-Control-Allow-Methods":"GET,PUT,POST","Access-Control-Allow-Headers":"Authorization,Content-Type,X-Savvo-2F"});
const j=(d,status=200)=>Response.json(d,{status,headers:H});
if(r.method==="OPTIONS")return new Response(null,{status:204,headers:H});
const rota=new URL(r.url).pathname;
if(rota!=="/dados"&&rota!=="/2fa"&&rota!=="/conta")return j({ok:true});
const id=await quem(r);if(!id)return j({erro:"nao autorizado"},401);
try{
if(rota==="/2fa"){
if(r.method!=="POST")return j({erro:"metodo"},405);
const d=await r.json().catch(()=>null);if(!d)return j({erro:"invalido"},400);
return j(...await dois(sql,id,d))}
if(!await liberado(sql,id,r.headers.get("x-savvo-2f")))return j({erro:"2fa"},403);
if(rota==="/conta"){
if(r.method!=="POST"||!ok.includes(o))return j({erro:"metodo"},405);
const d=await r.json().catch(()=>null);
return j(...await excluirConta(sql,id,d?.codigo,o))}
if(r.method==="GET"){const[l]=await sql("select dados,versao from savvo_dados where user_id=$1",[id]);return j(l||{dados:null,versao:0})}
if(r.method!=="PUT")return j({erro:"metodo"},405);
const t=await r.text();if(t.length>1e6)return j({erro:"grande demais"},413);
let d;try{d=JSON.parse(t)}catch{}
if(!d?.dados||typeof d.dados!=="object"||!Number.isInteger(d.versao))return j({erro:"invalido"},400);
const[l]=await sql("insert into savvo_dados(user_id,dados)values($1,$2)on conflict(user_id)do update set dados=$2,versao=savvo_dados.versao+1,atualizado_em=now() where savvo_dados.versao=$3 returning versao",[id,JSON.stringify(d.dados),d.versao]);
return l?j(l):j({erro:"conflito"},409)
}catch(e){console.error(e.message);return j({erro:"Algo deu errado no servidor. Tente de novo."},500)}
}};
