import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { crmSql } from "@/lib/crm-store";
import { menuKeys, parseMenus, type MenuKey } from "./crm-permissions";

export type CrmIdentity = { role: "admin" | "staff"; id: string | null; username: string; display_name: string; menu_permissions: MenuKey[]; finance_access:boolean; export_access:boolean; own_records_only:boolean };
const admin: CrmIdentity = {role:"admin",id:null,username:"admin",display_name:"管理员",menu_permissions:[...menuKeys],finance_access:true,export_access:true,own_records_only:false};
const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
const binding=(secret:string)=>createHmac("sha256",secret).update("hct-crm-admin-session-v2").digest("hex");
const equal=(a:string,b:string)=>timingSafeEqual(createHash("sha256").update(a).digest(),createHash("sha256").update(b).digest());
const validName=(v:unknown):v is string=>typeof v==="string"&&/^[a-z0-9][a-z0-9_.-]{2,39}$/.test(v)&&v!=="admin";
const isTrue=(v:unknown)=>v===true||v==="true"||v==="t";
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024},(err,key)=>err?reject(err):resolve(key)));
export async function passwordHash(password:string){
  const salt=randomBytes(16).toString("hex");
  return "scrypt-v1:"+salt+":"+(await derive(password,salt)).toString("hex");
}
export async function verifyStaffPassword(password:string,stored:unknown){
  const hash=typeof stored==="string"?stored:"";
  const m=/^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(hash);
  const actual=await derive(password,m?.[1]||"00000000000000000000000000000000");
  return !!m&&timingSafeEqual(actual,Buffer.from(m[2],"hex"));
}
export function readToken(request:Request,cookie:string){
  const token=request.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith(cookie+"="))?.slice(cookie.length+1)||"";
  return /^[A-Za-z0-9_-]{43}$/.test(token)?token:"";
}
function identity(row:Record<string,unknown>):CrmIdentity{
  return {role:"staff",id:String(row.id),username:String(row.username),display_name:String(row.display_name),menu_permissions:parseMenus(row.menu_permissions)||[],finance_access:isTrue(row.finance_access),export_access:isTrue(row.export_access),own_records_only:isTrue(row.own_records_only)};
}
export async function loginUser(username:unknown,password:unknown,secret:string){
  if(typeof username!=="string"||typeof password!=="string"||!password||password.length>512)return null;
  const name=username.trim().toLowerCase(), token=randomBytes(32).toString("base64url"), hash=digest(token);
  if(name==="admin"){
    if(secret.length<6||!equal(password,secret))return null;
    await crmSql("WITH expired AS (DELETE FROM crm_sessions WHERE expires_at<=now()) INSERT INTO crm_sessions(token_hash,admin_binding,expires_at) VALUES($1,$2,now()+interval '8 hours')",[hash,binding(secret)]);
    return {token,user:admin};
  }
  if(!validName(name)||password.length>128)return null;
  const rows=await crmSql("SELECT id,username,display_name,password_hash,is_active FROM crm_users WHERE username=$1",[name]);
  const row=rows[0];
  if(!(await verifyStaffPassword(password,row?.password_hash))||!row||!isTrue(row.is_active))return null;
  const saved=await crmSql("WITH expired AS (DELETE FROM crm_sessions WHERE expires_at<=now()), matched AS (UPDATE crm_users SET last_login_at=now() WHERE id=$1::uuid AND is_active AND password_hash=$2 AND username=$3 RETURNING id,username,display_name,auth_version,menu_permissions,finance_access,export_access,own_records_only), issued AS (INSERT INTO crm_sessions(token_hash,user_id,auth_version,expires_at) SELECT $4,id,auth_version,now()+interval '8 hours' FROM matched) SELECT id,username,display_name,menu_permissions,finance_access,export_access,own_records_only FROM matched",[String(row.id),String(row.password_hash),name,hash]);
  return saved[0]?{token,user:identity(saved[0])}:null;
}
export async function currentUser(token:string,secret:string):Promise<CrmIdentity|null>{
  if(!token)return null;
  const rows=await crmSql("SELECT u.id,u.username,u.display_name,u.menu_permissions,u.finance_access,u.export_access,u.own_records_only,s.admin_binding FROM crm_sessions s LEFT JOIN crm_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND ((s.user_id IS NULL AND s.admin_binding=$2) OR (s.user_id IS NOT NULL AND u.is_active AND s.auth_version=u.auth_version))",[digest(token),binding(secret)]);
  const r=rows[0];return !r?null:r.id?identity(r):admin;
}
export async function logoutUser(token:string){if(token)await crmSql("DELETE FROM crm_sessions WHERE token_hash=$1",[digest(token)]);}
export async function listUsers(){
  return await crmSql("SELECT id,username,display_name,is_active,last_login_at,created_at,menu_permissions,finance_access,export_access,own_records_only FROM crm_users ORDER BY username LIMIT 200");
}
export function userInput(data:Record<string,unknown>,creating:boolean){
  const username=typeof data.username==="string"?data.username.trim().toLowerCase():"";
  const displayName=typeof data.display_name==="string"?data.display_name.trim():"";
  const password=data.password===undefined?"":data.password;
  if(!validName(username)||!displayName||displayName.length>100||displayName.includes("\u0000")||typeof data.is_active!=="boolean"||typeof password!=="string"||((creating||password!=="")&&(password.length<6||password.length>128||password.includes("\u0000"))))return null;
  const menus=data.menu_permissions===undefined?[]:parseMenus(data.menu_permissions);
  if((data.own_records_only!==undefined&&typeof data.own_records_only!=="boolean")||!menus||(data.finance_access!==undefined&&typeof data.finance_access!=="boolean")||(data.export_access!==undefined&&typeof data.export_access!=="boolean"))return null;
  return {username,displayName,password,isActive:data.is_active,menus,finance:data.finance_access===true,exportAccess:data.export_access===true,ownOnly:typeof data.own_records_only==="boolean"?data.own_records_only:null};
}
type UserInput=NonNullable<ReturnType<typeof userInput>>;
export async function createUser(input:UserInput){
  const hash=await passwordHash(input.password);
  const rows=await crmSql("WITH added AS (INSERT INTO crm_users(username,display_name,password_hash,is_active,menu_permissions,finance_access,export_access,own_records_only) VALUES($1,$2,$3,$4::boolean,$5::jsonb,$6::boolean,$7::boolean,COALESCE($8::boolean,true)) ON CONFLICT(username) DO NOTHING RETURNING id), audit AS (INSERT INTO crm_audit_logs(actor,action,target_id) SELECT 'admin','user_create',id FROM added) SELECT id FROM added",[input.username,input.displayName,hash,String(input.isActive),JSON.stringify(input.menus),String(input.finance),String(input.exportAccess),input.ownOnly===null?null:String(input.ownOnly)]);
  return rows[0]?.id||null;
}
export async function updateUser(id:string,input:UserInput){
  const hash=input.password?await passwordHash(input.password):null;
  const rows=await crmSql("WITH changed AS (UPDATE crm_users SET username=$2,display_name=$3,password_hash=COALESCE($4,password_hash),is_active=$5::boolean,menu_permissions=$6::jsonb,finance_access=$7::boolean,export_access=$8::boolean,own_records_only=COALESCE($9::boolean,own_records_only),auth_version=auth_version+1,updated_at=now() WHERE id=$1::uuid AND NOT EXISTS (SELECT 1 FROM crm_users WHERE username=$2 AND id<>$1::uuid) RETURNING id), revoked AS (DELETE FROM crm_sessions WHERE user_id IN (SELECT id FROM changed)), audit AS (INSERT INTO crm_audit_logs(actor,action,target_id) SELECT 'admin','user_update',id FROM changed) SELECT id FROM changed",[id,input.username,input.displayName,hash,String(input.isActive),JSON.stringify(input.menus),String(input.finance),String(input.exportAccess),input.ownOnly===null?null:String(input.ownOnly)]);
  return !!rows[0];
}
export function actorKey(user:CrmIdentity){return user.role==="admin"?"admin":user.username+" ("+user.id+")";}
export async function auditAction(user:CrmIdentity,action:string,id:string){
  await crmSql("INSERT INTO crm_audit_logs(actor,action,target_id) VALUES($1,$2,$3::uuid)",[actorKey(user),action,id]);
}
