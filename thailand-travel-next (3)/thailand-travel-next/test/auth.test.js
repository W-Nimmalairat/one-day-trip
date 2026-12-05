const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const users = [];
// In-memory Prisma substitute: proves API/session behavior, not SQL connectivity.
const prisma = { user: {
  async create({ data }) { if(users.some(u=>u.email===data.email)) throw Object.assign(new Error('duplicate'), {code:'P2002'}); const row={...data,id:BigInt(users.length+1)};users.push(row);return row; },
  async findFirst({where}) { return users.find(u=>Object.entries(where).every(([k,v])=>u[k]===v)); },
  async findUnique({where}) { return users.find(u=>u.id===where.id); }
}};
require.cache[require.resolve('../config/prisma')] = { exports: prisma };
process.env.APP_ORIGIN='http://localhost:3000';
process.env.ADMIN_ACCESS_CODE='private-test-code-only';
const { sameOrigin, refreshUser, pageGuard } = require('../middleware/security');
const { requireAdmin } = require('../middleware/auth');
let server, base, memberCookie, adminCookie;
async function call(path, {body, cookie, method=body?'POST':'GET', origin=process.env.APP_ORIGIN, headers={}}={}) {
  return fetch(base+path, {method,redirect:'manual',headers:{...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(cookie?{Cookie:cookie}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
}
const cookieOf = response => response.headers.get('set-cookie').split(';')[0];
before(async()=>{
  users.push({id:1n,name:'Test Admin',email:'admin@example.test',role:'admin',status:'active',passwordHash:await bcrypt.hash('AdminPass123!',4)});
  const app=express();app.use(express.json(),session({name:'thailand.travel.sid',secret:'test-secret-not-for-production-123456789',resave:false,saveUninitialized:false}));
  app.use('/api',sameOrigin,refreshUser);app.use('/api/auth',require('../routes/auth'));app.get('/api/admin/summary',requireAdmin,(_req,res)=>res.json({ok:true}));
  app.use(refreshUser,pageGuard);app.get(['/member','/admin','/public'],(req,res)=>res.json({header:req.headers['x-internal-user']||null}));
  app.use((e,_req,res,_next)=>res.status(500).json({message:e.message}));
  server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));base=`http://127.0.0.1:${server.address().port}`;
});
after(()=>new Promise(resolve=>server.close(resolve)));

test('register forces member role, hashes password and establishes a session',async()=>{
  const response=await call('/api/auth/member/register',{body:{name:'Member',email:'MEMBER@example.test',password:'MemberPass123!',role:'admin'}});
  assert.equal(response.status,201);memberCookie=cookieOf(response);const {user}=await response.json();assert.equal(user.role,'member');assert.equal(user.email,'member@example.test');
  const stored=users.find(u=>u.email===user.email);assert.notEqual(stored.passwordHash,'MemberPass123!');assert.equal(await bcrypt.compare('MemberPass123!',stored.passwordHash),true);
  assert.equal((await call('/member',{cookie:memberCookie})).status,200);
});
test('duplicate email and short password are rejected',async()=>{
  assert.equal((await call('/api/auth/member/register',{body:{name:'M',email:'member@example.test',password:'MemberPass123!'}})).status,409);
  assert.equal((await call('/api/auth/member/register',{body:{name:'M',email:'new@example.test',password:'123'}})).status,400);
});
test('member cannot access Admin API or page',async()=>{
  assert.equal((await call('/api/admin/summary',{cookie:memberCookie})).status,403);
  const response=await call('/admin',{cookie:memberCookie});assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/admin/login');
});
test('anonymous and forged internal header cannot access protected pages',async()=>{
  const response=await call('/admin',{headers:{'x-internal-user':Buffer.from(JSON.stringify({role:'admin'})).toString('base64')}});assert.equal(response.status,303);
  assert.equal((await call('/api/admin/summary')).status,401);
  assert.equal((await (await call('/public',{headers:{'x-internal-user':'forged'}})).json()).header,null);
});
test('member login cannot authenticate an admin',async()=>{
  assert.equal((await call('/api/auth/member/login',{body:{email:'admin@example.test',password:'AdminPass123!'}})).status,401);
});
test('admin login requires both correct access code and an admin account',async()=>{
  assert.equal((await call('/api/auth/admin/login',{body:{email:'admin@example.test',password:'AdminPass123!',accessCode:'wrong'}})).status,401);
  assert.equal((await call('/api/auth/admin/login',{body:{email:'member@example.test',password:'MemberPass123!',accessCode:process.env.ADMIN_ACCESS_CODE}})).status,401);
  const response=await call('/api/auth/admin/login',{body:{email:'admin@example.test',password:'AdminPass123!',accessCode:process.env.ADMIN_ACCESS_CODE}});assert.equal(response.status,200);adminCookie=cookieOf(response);
  assert.equal((await call('/api/admin/summary',{cookie:adminCookie})).status,200);
  assert.equal((await call('/admin',{cookie:adminCookie})).status,200);
  assert.equal((await call('/member',{cookie:adminCookie})).status,303);
});
test('cross-origin and non-JSON mutations are blocked',async()=>{
  assert.equal((await call('/api/auth/logout',{body:{},cookie:memberCookie,origin:'https://attacker.invalid'})).status,403);
  const response=await fetch(base+'/api/auth/logout',{method:'POST',headers:{Origin:process.env.APP_ORIGIN,Cookie:memberCookie}});assert.equal(response.status,403);
});
test('login regenerates session ID; logout revokes session',async()=>{
  const response=await call('/api/auth/member/login',{cookie:memberCookie,body:{email:'member@example.test',password:'MemberPass123!'}});assert.equal(response.status,200);const newCookie=cookieOf(response);assert.notEqual(newCookie,memberCookie);
  assert.equal((await call('/member',{cookie:memberCookie})).status,303);memberCookie=newCookie;
  assert.equal((await call('/api/auth/logout',{cookie:adminCookie,body:{}})).status,200);
  assert.equal((await call('/api/admin/summary',{cookie:adminCookie})).status,401);
});
test('suspending a member revokes access on next request',async()=>{
  users.find(u=>u.role==='member').status='suspended';assert.equal((await call('/member',{cookie:memberCookie})).status,303);
});
