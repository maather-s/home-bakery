
import dotenv from 'dotenv';
import {resolve} from 'node:path';
import {resetDelivery} from './resetDelivery.js';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {randomBytes,createHash} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {User,Bakery,Order,Review} from './models/Models.js';
import {active,publicShops,profile,catalogRoutes} from './catalog.js';
import bakeries from './seed.js';

const root=resolve(import.meta.dirname,'..');
dotenv.config({path:[resolve(import.meta.dirname,'.env'),resolve(root,'.env')]});

let uri=process.env.MONGO_URI || process.env.MONGODB_URI;
let local;
if (process.env.NODE_ENV === 'production' && !uri) {
  throw new Error('MONGODB_URI is required in production');
}

if(!uri){
  const {MongoMemoryServer}=await import('mongodb-memory-server');
  const dbPath=process.env.BAKERY_DATA || resolve(root,'.mongodb');
  mkdirSync(dbPath,{recursive:true});
  local=await MongoMemoryServer.create({
    instance:{
      dbPath,
      storageEngine:'wiredTiger',
      launchTimeout:60000,
      ...(process.platform==='win32'?{}:{args:['--nounixsocket']})
    }
  });
  uri=local.getUri('home_bakery');
}

await mongoose.connect(uri,{writeConcern:{w:'majority',j:true}});
await Promise.all([User.init(),Bakery.init(),Review.init()]);

for(const bakery of bakeries){
  await Bakery.updateOne(
    {id:bakery.id},
    {$setOnInsert:{...bakery,demo:true}},
    {upsert:true}
  );
}

await Bakery.updateMany(
  {id:{$in:bakeries.map(b=>b.id)},demo:{$exists:false}},
  {$set:{demo:true}}
);

for(const shop of await Bakery.find().select('id name')) {
  if(await Bakery.countDocuments({name:shop.name})===1)
    await Order.updateMany(
      {bakery:shop.name,bakeryId:{$exists:false},liveId:null},
      {$set:{bakeryId:shop.id}}
    );
}

console.log('MongoDB connected',mongoose.connection.name);

if(process.argv[2]==='admin'){
  const email=process.argv[3]?.trim().toLowerCase();
  const user=email && await User.findOneAndUpdate({email},{admin:true});
  console.log(user?'Administrator enabled':'Account not found');
  await mongoose.disconnect();
  await local?.stop({doCleanup:false});
  process.exit(user?0:1);
}

const app=express();

app.use(cors({
  origin: ['http://localhost:5175', 'http://127.0.0.1:5175'],
  credentials: true
}));

app.disable("x-powered-by");

const api=express.Router();
app.use('/api',api);
api.use(express.json({limit:'12kb'}));

const hash=value=>createHash('sha256').update(value).digest('hex');
const token=()=>randomBytes(24).toString('hex');
const clean=value=>typeof value==='string'?value.trim():'';
const fail=(res,message,status=400)=>res.status(status).json({message});

api.use(async(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(req.method!=='GET' && !req.is('application/json'))
    return fail(res,'JSON required');

  const sid=req.headers.cookie?.match(/(?:^|; *)bakery=([a-f0-9]{48})/);

  if(sid) req.user=await User.findOne({
    session:hash(sid[1]),
    expires:{$gt:new Date()}
  });

  next();
});

api.get('/start',async(req,res)=>
  res.json({user:await profile(req.user),bakeries:await publicShops()})
);

api.post('/account/forgot',async(req,res)=>{
  const email=clean(req.body.email).toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email))
    return fail(res,'Enter your email address.');

  const deliver=resetDelivery(server.address().port,!!local);
  if(!deliver)
    return fail(res,'Password reset email is not configured.',503);

  const secret=token();
  const user=await User.findOneAndUpdate({
    email,
    $or:[
      {resetExpires:null},
      {resetExpires:{$lte:new Date(Date.now()+14*60000)}}
    ]
  },{
    resetHash:hash(secret),
    resetExpires:new Date(Date.now()+15*60000)
  });

  res.json({preview:!!deliver.preview});

  if(user) {
    try {await deliver(user.email,secret)}
    catch {
      console.error('Password reset delivery failed');
      await User.updateOne(
        {_id:user._id,resetHash:hash(secret)},
        {$unset:{resetHash:1,resetExpires:1}}
      );
    }
  }
});

api.post('/account/:action',async(req,res)=>{
  const {action}=req.params;

  if(!['login','admin-login','register','reset'].includes(action))
    return fail(res,'Unknown account action.',404);

  const email=clean(req.body.email).toLowerCase();
  const password=req.body.password;

  if((action!=='reset' && !/^\S+@\S+\.\S+$/.test(email)) ||
    typeof password!=='string' ||
    password.length<8 ||
    bcrypt.truncates(password))
    return fail(res,'Enter a valid email and a password of 8 to 72 bytes.');

  let user;

  if(action==='register'){
    const fullName=clean(req.body.fullName);
    const phone=clean(req.body.phone);

    if(!fullName || fullName.length>80 ||
      !/^\+?[\d -]{7,20}$/.test(phone))
      return fail(res,'Check your name and phone number.');

    user=new User({
      email,
      fullName,
      phone,
      password:await bcrypt.hash(password,12)
    });

  }else if(action==='reset'){
    const resetHash=hash(clean(req.body.token));

    user=await User.findOneAndUpdate(
      {resetHash,resetExpires:{$gt:new Date()}},
      {
        $set:{password:await bcrypt.hash(password,12)},
        $unset:{resetHash:1,resetExpires:1,session:1,expires:1}
      }
    );

    if(!user)
      return fail(res,'This link is invalid or expired. Request another link.');

    return res.json({});

  }else{
    user=await User.findOne({email});

    if(!user ||
      !await bcrypt.compare(password,user.password) ||
      (action==='admin-login' && !user.admin))
      return fail(res,'Check your credentials and account type.',401);
  }

  const sid=token();
  user.session=hash(sid);
  user.expires=new Date(Date.now()+86400000);

  await user.save();

  res.cookie('bakery',sid,{
    httpOnly:true,
    sameSite:'strict',
    secure:req.secure,
    maxAge:86400000
  });

  res.json({user:await profile(user)});
});

api.use((req,res,next)=>
  req.user?next():fail(res,'Please sign in again.',401)
);

catalogRoutes(api);

api.post('/logout',async(req,res)=>{
  await User.updateOne({_id:req.user._id},{session:null});
  res.clearCookie('bakery').json({});
});

api.put('/profile',async(req,res)=>{
  const fullName=clean(req.body.fullName);
  const phone=clean(req.body.phone);

  if(!fullName || fullName.length>80 ||
    !/^\+?[\d -]{7,20}$/.test(phone))
    return fail(res,'Check your name and phone number.');

  const user=await User.findByIdAndUpdate(
    req.user._id,
    {fullName,phone},
    {returnDocument:'after'}
  );

  res.json(await profile(user));
});

api.delete('/orders/:id',async(req,res)=>{
  const order=await Order.findOneAndUpdate({
    _id:req.params.id,
    customer:req.user._id,
    status:'Pending'
  },{status:'Cancelled'},{returnDocument:'after'});

  if(!order)
    return fail(res,'Only your pending orders can be cancelled.',409);

  res.json(order);
});

api.get('/orders',async(req,res)=>{
  const owned=await Bakery.find({
    owner:req.user._id,...active
  }).distinct('id');

  const managing=req.query.scope==='manage';

  if(managing&&!req.user.admin&&!owned.length)
    return fail(res,'Bakery management access required.',403);

  const query=Order.find(
    managing
      ?(req.user.admin?{}:{bakeryId:{$in:owned},liveId:null})
      :req.user.admin&&req.query.scope!=='mine'
        ?{}
        :{customer:req.user._id}
  ).sort('-createdAt');

  if(managing||(req.user.admin&&req.query.scope!=='mine'))
    query.populate('customer','fullName phone');

  res.json(await query);
});

api.post('/orders/live',async(req,res)=>{
  const {liveId,bakery,items,method}=req.body;
  const address=method==='Delivery'?clean(req.body.address):'';

  if(!/^(node|way|relation)\d+$/.test(clean(liveId)) ||
    !clean(bakery) ||
    bakery.length>200 ||
    !Array.isArray(items) ||
    !items.length ||
    items.length>20 ||
    !items.every(item=>
      clean(item?.name) &&
      item.name.length<=100 &&
      Number.isInteger(item.quantity) &&
      item.quantity>=1 &&
      item.quantity<=20
    ))
    return fail(res,'Check the bakery, items and quantities.');

  if(method!=='Pickup' &&
    !(method==='Delivery' && address && address.length<=300))
    return fail(res,'Check your delivery address.');

  res.json(await Order.create({
    customer:req.user._id,
    liveId:clean(liveId),
    bakery:clean(bakery),
    items:items.map(item=>({
      name:item.name.trim(),
      quantity:item.quantity
    })),
    method,
    address,
    status:'Saved'
  }));
});

api.post('/orders',async(req,res)=>{
  const {id,counts,method,productIds,expectedTotal}=req.body;
  const shop=await Bakery.findOne({id:clean(id),...active});
  const address=method==='Delivery'?clean(req.body.address):'';

  if(!shop ||
    !Array.isArray(counts) ||
    counts.length!==shop.menu.length ||
    !counts.every(n=>Number.isInteger(n)&&n>=0&&n<=20) ||
    !counts.some(Boolean))
    return fail(res,'Choose between 1 and 20 of each item you want.');

  if(method!=='Pickup' &&
    !(method==='Delivery' &&
      shop.badge.includes('Delivery') &&
      address &&
      address.length<=300))
    return fail(res,'Check your delivery options and address.');

  if(productIds!==undefined &&
    (!Array.isArray(productIds) ||
      productIds.length!==shop.menu.length ||
      !shop.menu.every((item,i)=>String(item._id)===productIds[i])))
    return fail(res,'The bakery menu changed. Refresh your cart.',409);

  const items=shop.menu.map((item,i)=>({
    name:item.name,
    quantity:counts[i]
  })).filter(i=>i.quantity);

  const total=shop.menu.reduce(
    (sum,item,i)=>sum+item.price*counts[i],0
  );

  if(expectedTotal!==undefined&&expectedTotal!==total)
    return fail(res,'Prices changed. Refresh your cart before ordering.',409);

  res.json(await Order.create({
    customer:req.user._id,
    bakery:shop.name,
    bakeryId:shop.id,
    items,
    total,
    method,
    address
  }));
});

api.put('/orders/:id',async(req,res)=>{
  const owned=await Bakery.find({
    owner:req.user._id,...active
  }).distinct('id');

  if(!req.user.admin&&!owned.length)
    return fail(res,'Administrator or bakery owner access required.',403);

  const {status}=req.body;

  if(!['Pending','Preparing','Ready','Completed','Cancelled'].includes(status))
    return fail(res,'Invalid status');

  const order=await Order.findOneAndUpdate({
    _id:req.params.id,
    liveId:null,
    ...(req.user.admin?{}:{bakeryId:{$in:owned}})
  },{status},{returnDocument:'after'});

  if(!order)
    return fail(res,'Order not found',404);

  res.json(order);
});

api.use((req,res)=>fail(res,'Page not found',404));

api.use((error,req,res,_next)=>{
  if(error.code===11000)
    return fail(res,'Email already registered.',409);

  fail(res,'Unable to process this request.',error.status||500);
});

const serveClient=process.argv.includes('--serve-client');

if(serveClient)
  app.use(express.static(resolve(root,'client/dist')));

const PORT=Number(process.env.PORT || 3002);

export const server=app.listen(PORT,'0.0.0.0',()=>
  console.log('Home Bakery running on port ' + server.address().port)
);

export async function close(){
  await new Promise(resolve=>server.close(resolve));
  await mongoose.disconnect();
  await local?.stop({doCleanup:false});
}

process.once('SIGINT',close);
process.once('SIGTERM',close);
