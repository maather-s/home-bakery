import mongoose from 'mongoose';

const UserSchema=new mongoose.Schema({
  fullName:String, email:{type:String,unique:true}, phone:String,
  password:String, resetHash:String, resetExpires:Date, session:String, expires:Date, admin:Boolean,
  favourites:{type:[String],default:[]}
});
const BakerySchema=new mongoose.Schema({
  id:{type:String,unique:true},name:String,emoji:String,thumbBg:String,
  area:String,distance:String,rating:String,reviews:String,badge:String,
  description:String,hours:String,address:String,lat:Number,lon:Number,
  demo:Boolean,archived:{type:Boolean,default:false},
  owner:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  pin:{left:String,top:String},
  menu: [{
    name: String,
    price: Number,
    description: String,
    category: {
        type: String,
        enum: [
            'Cakes',
            'Cookies',
            'Pastries',
            'Bread',
            'Desserts',
            'Other'
        ],
        default: 'Other'
    }
}]
},{id:false});
const OrderSchema=new mongoose.Schema({
  customer:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  bakery:String,bakeryId:String,liveId:String,items:[{name:String,quantity:Number}],total:Number,
  method:String,address:String,status:{type:String,default:'Pending'}
},{timestamps:true});
const ReviewSchema=new mongoose.Schema({
  customer:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  bakeryId:{type:String,required:true,index:true},order:{type:mongoose.Schema.Types.ObjectId,unique:true,required:true},
  rating:{type:Number,min:1,max:5,required:true},comment:String
},{timestamps:true});
const ContactSchema=new mongoose.Schema({
  customer:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  subject:String,message:String,reply:String,closed:{type:Boolean,default:false}
},{timestamps:true});

export const User=mongoose.model('User',UserSchema);
export const Bakery=mongoose.model('Bakery',BakerySchema);
export const Order=mongoose.model('Order',OrderSchema);
export const Review=mongoose.model('Review',ReviewSchema);
export const Contact=mongoose.model('Contact',ContactSchema);
