import {useEffect,useState} from 'react';
import ForgotPassword from './components/ForgotPassword';
import Login from './components/Login';
import Register from './components/Register';
import Home from './components/Home';
import Orders from './components/Orders';
import {About,Bakeries,BakeryDetails,Cart,ContactPage,Tracking,WriteReview,Notice,PageHeading} from './components/CustomerPages';
import {Dashboard,ManageBakeries,ManageProducts,ManageUsers} from './components/ManagementPages';
import {api} from './api';
import {resolvePage} from './routes';
import {ShoppingBag,Heart,MapPin,LayoutDashboard,Menu as MenuIcon} from 'lucide-react';
import './features.css';

const go=page=>location.hash=page;
function readCart(email){try{return JSON.parse(localStorage.getItem('bakery-cart:'+email))||null}catch{return null}}
function Shell({user,cart,page,logout,children}){
  const [open,setOpen]=useState(false);
  const managing=user.admin||user.owner;
  const nav=[['home','Map',MapPin],['bakeries','All bakeries'],['favourites','Favourites',Heart],['cart','Cart',ShoppingBag],['orders','My orders'],['profile','My profile'],['about','About us'],['contact','Contact us']];
  if(managing)nav.unshift(['dashboard','Dashboard',LayoutDashboard],['manage-bakeries',user.admin?'Manage bakeries':'My bakeries'],['manage-products','Products'],['manage-orders','Incoming orders'],['reports','Reports']);
  if(user.admin)nav.unshift(['manage-users','Users'],['support','Support inbox']);
  const count=Object.values(cart?.quantities||{}).reduce((a,b)=>a+b,0);
  return <div className="feature-app">
    <header className="feature-header"><a className="wordmark" href={managing?'#dashboard':'#home'}><span>🧁</span> Home Bakery</a><span className="header-user">{user.admin?'Administrator':user.owner?'Bakery owner':'Customer'} · {user.fullName}</span><a className="cart-link" href="#cart"><ShoppingBag size={20}/>{count}</a><button className="mobile-menu" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><MenuIcon size={24}/></button></header>
    <div className="feature-body"><aside className={'side-nav '+(open?'is-open':'')}><p className="nav-label">Navigate</p>{nav.map(([id,title,Icon])=><a key={id} className={page===id||page.startsWith(id+'/')?'active':''} href={'#'+id} onClick={()=>setOpen(false)}>{Icon&&<Icon size={18}/>}<span>{title}</span>{id==='cart'&&count>0&&<span className="nav-count">{count}</span>}</a>)}<button className="sign-out" onClick={logout}>Sign out</button></aside><main className="feature-main">{children}</main></div>
  </div>;
}
export default function App(){
  const [hash,setHash]=useState(location.hash),[user,setUser]=useState(null),[shops,setShops]=useState(null),[error,setError]=useState(''),[cart,setCartState]=useState(null);
  const page=resolvePage(hash,user);
  function installUser(u){setUser(u);setCartState(u?readCart(u.email):null)}
  async function refresh(){const data=await api('start');setShops(data.bakeries);setUser(data.user);return data}
  useEffect(()=>{
    let active=true;
    api('start').then(data=>{if(active){setShops(data.bakeries);installUser(data.user)}}).catch(()=>{if(active)setError('Cannot reach Home Bakery. Check the server and reload.')});
    const change=()=>{setHash(location.hash);setError('');window.scrollTo(0,0)};
    window.addEventListener('hashchange',change);
    return ()=>{active=false;window.removeEventListener('hashchange',change)};
  },[]);
  useEffect(()=>{
    if(shops&&!user&&page==='login'&&hash!=='#login')location.replace('#login');
    if(shops&&user&&!hash)go(user.admin||user.owner?'dashboard':'home');
  },[shops,user,page,hash]);
  async function account(action,data){
    const result=await api('account/'+action,data);
    installUser(result.user);
    go(result.user.admin||result.user.owner?'dashboard':'home');
  }
  async function logout(){
    try{if(user)await api('logout',{});installUser(null);go('login')}catch(e){setError(e.message)}
  }
  function setCart(value){
    setCartState(value);
    try{if(user){if(value)localStorage.setItem('bakery-cart:'+user.email,JSON.stringify(value));else localStorage.removeItem('bakery-cart:'+user.email)}}catch{/* storage unavailable */}
  }
  function addToCart(shopId,quantities){
    if(cart?.shopId!==shopId&&Object.values(cart?.quantities||{}).some(n=>n>0)&&!confirm('Your cart contains items from another bakery. Replace them?'))return false;
    const next=cart?.shopId===shopId?{...cart.quantities}:{};
    for(const [id,n] of Object.entries(quantities))if(n>0)next[id]=Math.min(20,(next[id]||0)+n);
    setCart({shopId,quantities:next});return true;
  }
  async function favourite(id,saved){const result=await api('favourites',{id,saved},'PUT');setUser(u=>({...u,favourites:result.favourites}))}
  if(!shops)return <main className="sheet">{error||'Loading Home Bakery…'}</main>;
  if(page==='register')return <Register onNavigateToLogin={()=>go('login')} onRegisterSuccess={data=>account('register',data)}/>;
  if(['login','admin-login'].includes(page))return <Login key={page} admin={page==='admin-login'} onNavigateToRegister={()=>go('register')} onLoginSuccess={data=>account(page==='admin-login'?page:'login',data)}/>;
  if(page==='forgot-password')return <main className="sheet"><a href="#login">← Back to login</a><ForgotPassword key={hash} hash={hash}/></main>;
  if(!user)return null;
  const shop=shops.find(s=>s.id===page);
  const management=['dashboard','manage-bakeries','manage-products','manage-orders','reports','manage-users','support'];
  const [base,param]=page.split('/');
  const restricted=management.includes(base)&&(!(user.admin||user.owner)||(['manage-users','support'].includes(base)&&!user.admin));
  if(page==='home')return <Home user={user} userName={user.fullName} bakeries={shops} onSignOut={logout}/>;
  let content;
  if(restricted)content=<div className="panel"><h1>Access restricted</h1><a href="#home">Return home</a></div>;
  else if(shop)content=<BakeryDetails key={shop.id} shop={shop} user={user} onFavourite={favourite} addToCart={addToCart}/>;
  else if(page==='bakeries'||page==='favourites')content=<Bakeries key={page} shops={shops} user={user} onFavourite={favourite} onlySaved={page==='favourites'}/>;
  else if(page==='cart'||page==='checkout')content=<Cart key={page} cart={cart} setCart={setCart} shops={shops} checkout={page==='checkout'} refresh={refresh}/>;
  else if(page==='orders')content=<Orders key={page}/>;
  else if(base==='track')content=<Tracking key={page} id={param}/>;
  else if(base==='review')content=<WriteReview key={page} id={param} refresh={refresh}/>;
  else if(page==='about')content=<About/>;
  else if(page==='contact'||page==='support')content=<ContactPage key={page} admin={page==='support'}/>;
  else if(page==='dashboard'||page==='reports')content=<Dashboard key={page} admin={user.admin} report={page==='reports'}/>;
  else if(page==='manage-bakeries')content=<ManageBakeries admin={user.admin} refresh={refresh}/>;
  else if(base==='manage-products')content=<ManageProducts key={page} initialId={param} refresh={refresh}/>;
  else if(page==='manage-orders')content=<Orders key={page} admin={user.admin} managing/>;
  else if(page==='manage-users')content=<ManageUsers/>;
  else if(page==='profile')content=<><PageHeading title="My profile"/><form className="panel stack" onSubmit={async e=>{e.preventDefault();try{setUser(await api('profile',Object.fromEntries(new FormData(e.currentTarget)),'PUT'));setError('');go('home')}catch(err){setError(err.message)}}}><p>{user.email}</p><label>Full name<input required name="fullName" defaultValue={user.fullName}/></label><label>Phone<input required name="phone" defaultValue={user.phone}/></label><button className="button primary">Save changes</button></form></>;
  else content=<div className="panel"><h1>Page not found</h1><a href="#home">Return home</a></div>;
  return <Shell key={page} user={user} cart={cart} page={page} logout={logout}><Notice error={error}/>{content}</Shell>;
}
