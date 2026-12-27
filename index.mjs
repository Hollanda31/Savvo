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
export default{async fetch(r){
const o=r.headers.get("origin"),ok=(process.env.ORIGENS||"http://localhost:8000").split(",");
const H={Vary:"Origin","Cache-Control":"no-store"};
if(ok.includes(o))Object.assign(H,{"Access-Control-Allow-Origin":o,"Access-Control-Allow-Methods":"GET,PUT","Access-Control-Allow-Headers":"Authorization,Content-Type"});
const j=(d,status=200)=>Response.json(d,{status,headers:H});
if(r.method==="OPTIONS")return new Response(null,{status:204,headers:H});
if(new URL(r.url).pathname!=="/dados")return j({ok:true});
const id=await quem(r);if(!id)return j({erro:"nao autorizado"},401);
try{
if(r.method==="GET"){const[l]=await sql("select dados,versao from savvo_dados where user_id=$1",[id]);return j(l||{dados:null,versao:0})}
if(r.method!=="PUT")return j({erro:"metodo"},405);
const t=await r.text();if(t.length>1e6)return j({erro:"grande demais"},413);
let d;try{d=JSON.parse(t)}catch{}
if(!d?.dados||typeof d.dados!=="object"||!Number.isInteger(d.versao))return j({erro:"invalido"},400);
const[l]=await sql("insert into savvo_dados(user_id,dados)values($1,$2)on conflict(user_id)do update set dados=$2,versao=savvo_dados.versao+1,atualizado_em=now() where savvo_dados.versao=$3 returning versao",[id,JSON.stringify(d.dados),d.versao]);
return l?j(l):j({erro:"conflito"},409)
}catch(e){console.error(e.message);return j({erro:"servidor"},500)}
}};
