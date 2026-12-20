import mongoose from 'mongoose';

const UserSchema=new mongoose.Schema({
  fullName:String, email:{type:String,unique:true}, phone:String,
  password:String, resetHash:String, resetExpires:Date, session:String, expires:Date, admin:Boolean
});
const BakerySchema=new mongoose.Schema({
  id:{type:String,unique:true},name:String,emoji:String,thumbBg:String,
  area:String,distance:String,rating:String,reviews:String,badge:String,
  pin:{left:String,top:String},menu:[{name:String,price:Number}]
},{id:false});
const OrderSchema=new mongoose.Schema({
  customer:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  bakery:String,liveId:String,items:[{name:String,quantity:Number}],total:Number,
  method:String,address:String,status:{type:String,default:'Pending'}
},{timestamps:true});

export const User=mongoose.model('User',UserSchema);
export const Bakery=mongoose.model('Bakery',BakerySchema);
export const Order=mongoose.model('Order',OrderSchema);
