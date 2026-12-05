// Run after npm run build. Isolated HTTP smoke test, never a production server.
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const next = require('next');
const users=[];
require.cache[require.resolve('../config/prisma')]={exports:{user:{
  async findUnique({where}) {return users.find(u=>u.id===where.id);},
  async findFirst({where}) {return users.find(u=>Object.entries(where).every(([k,v])=>u[k]===v));}
}}};
process.env.ADMIN_ACCESS_CODE='isolated-test-admin-code';
const {pageGuard,refreshUser,sameOrigin}=require('../middleware/security');
async function main(){
  for(const role of ['member','admin']) users.push({id:role==='member'?1n:2n,name:`Test ${role}`,email:`${role}@example.test`,role,status:'active',passwordHash:await bcrypt.hash('TestPassword123!',4)});
  const app=next({dev:false,dir:require('node:path').resolve(__dirname,'..')});await app.prepare();
  const server=express();server.use(express.json(),session({name:'thailand.travel.sid',secret:'isolated-test-secret-32-characters',resave:false,saveUninitialized:false}));
  server.use('/api',sameOrigin,refreshUser);server.use('/api/auth',require('../routes/auth'));
  server.use(refreshUser,pageGuard);server.use((req,res)=>app.getRequestHandler()(req,res));
  const listener=server.listen(0,'127.0.0.1');await new Promise(resolve=>listener.once('listening',resolve));
  const base=`http://127.0.0.1:${listener.address().port}`;process.env.APP_ORIGIN=base;
  try {
    for(const [route,text] of [['/','วันนี้ ไปจังหวัดไหนดี?'],['/login','เข้าสู่ระบบ Member'],['/register','สมัครสมาชิก'],['/admin/login','เข้าสู่ระบบ Admin']]){
      const response=await fetch(base+route);assert.equal(response.status,200);assert.ok((await response.text()).includes(text),route);console.log(`PASS SSR ${route}`);
    }
    for(const role of ['member','admin']){
      const response=await fetch(`${base}/api/auth/${role}/login`,{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:`${role}@example.test`,password:'TestPassword123!',accessCode:process.env.ADMIN_ACCESS_CODE})});
      assert.equal(response.status,200);const cookie=response.headers.get('set-cookie').split(';')[0];
      const page=await fetch(`${base}/${role}`,{headers:{Cookie:cookie},redirect:'manual'});assert.equal(page.status,200);assert.ok((await page.text()).includes(`Test ${role}`));console.log(`PASS protected SSR /${role}`);
    }
    const anonymous=await fetch(`${base}/admin`,{redirect:'manual'});assert.equal(anonymous.status,303);console.log('PASS anonymous redirect');
  } finally {await new Promise(resolve=>listener.close(resolve));await app.close();}
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
