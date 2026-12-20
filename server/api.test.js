import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {User} from './models/Models.js';

test('Bakery accounts, order ownership, status, recovery and persistence',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'bakery-test-'));
  process.env.MONGODB_URI='';
  process.env.BAKERY_DATA=directory;
  process.env.PORT='0';
  let app;
  async function start(version){
    app=await import('./index.js?test='+version);
    if(!app.server.listening) await once(app.server,'listening');
  }
  t.after(async()=>{
    if(app) await app.close();
    await rm(directory,{recursive:true,force:true});
  });
  await start(1);
  let cookie='';
  async function request(path,body,status=200,method=body?'POST':'GET'){
    const url='http://127.0.0.1:'+app.server.address().port+'/api/'+path;
    const response=await fetch(url,{
      method,headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)
    });
    const result=await response.json();
    assert.equal(response.status,status,path+' '+(result.message||''));
    if(response.headers.has('set-cookie')) cookie=response.headers.get('set-cookie').split(';')[0];
    return result;
  }
  const shops=(await request('start')).bakeries;
  assert.equal(shops.length,6);
  await request('orders',undefined,401);
  const person={email:'customer@example.test',fullName:'Customer',phone:'+968 9123 4567',password:'a test password',admin:true};
  const {user,recovery}=await request('account/register',person);
  assert.equal(recovery,undefined);
  assert.equal(user.admin,false);
  assert.equal(user.password,undefined);
  await request('account/register',person,409);
  await request('account/admin-login',person,401);
  await request('profile',{...person,fullName:'Updated'},200,'PUT');
  const order={id:'sweet-crumbs',counts:[2,1,0],method:'Pickup',total:1};
  await request('orders',{...order,counts:[-1,0,0]},400);
  await request('orders',{...order,id:'cloud-nine',method:'Delivery',address:'Street'},400);
  const saved=await request('orders',order);
  assert.equal(saved.total,3200);
  const path='orders/'+saved._id;
  await request(path,{status:'Ready'},403,'PUT');
  await request('logout',{});
  await request('orders',undefined,401);
  const other={...person,email:'admin@example.test'};
  await request('account/register',other);
  assert.deepEqual(await request('orders'),[]);
  await request(path,{},409,'DELETE');
  await User.updateOne({email:other.email},{admin:true});
  await request('account/admin-login',other);
  await request(path,{status:'Ready'},200,'PUT');
  await request('logout',{});
  process.env.RESEND_API_KEY='test';
  process.env.RESET_FROM='test@example.test';
  process.env.APP_URL='https://example.test';
  const original=globalThis.fetch;
  let mail;
  try{
    globalThis.fetch=(url,options)=>{
      if(url!=='https://api.resend.com/emails') return original(url,options);
      mail=JSON.parse(options.body);
      return Promise.resolve({ok:true});
    };
    assert.deepEqual(await request('account/forgot',{email:'unknown@example.test'}),{preview:false});
    assert.equal(mail,undefined);
    assert.deepEqual(await request('account/forgot',{email:person.email}),{preview:false});
  }finally{globalThis.fetch=original}
  assert.deepEqual(mail.to,[person.email]);
  const reset={email:person.email,password:'replacement password',token:mail.text.split('token=')[1]};
  await request('account/reset',{...reset,token:'invalid'},400);
  await request('account/reset',reset);
  await request('account/reset',reset,400);
  await request('account/login',person,401);
  await request('account/login',reset);
  const live={liveId:'node123',bakery:'Nearby bakery',items:[{name:'Cake',quantity:2}],method:'Delivery',address:'Street'};
  await request('orders/live',{...live,address:''},400);
  await request('orders/live',{...live,items:[]},400);
  const record=await request('orders/live',{...live,status:'Ready',total:500});
  assert.equal(record.status,'Saved');
  assert.equal(record.total,undefined);
  assert.equal(record.items[0].quantity,2);
  const second=await request('orders',order);
  await request('orders/'+second._id,{},200,'DELETE');
  await app.close();
  app=null;
  await start(2);
  assert.equal((await request('start')).user.fullName,'Updated');
  const history=await request('orders');
  assert.equal(history.length,3);
  assert.deepEqual(history.map(o=>o.status),['Cancelled','Saved','Ready']);
});
