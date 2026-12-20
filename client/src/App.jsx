import {useEffect,useState} from 'react';
import ForgotPassword from './components/ForgotPassword';
import Login from './components/Login';
import Register from './components/Register';
import Home from './components/Home';
import Menu from './components/Menu';
import Orders from './components/Orders';
import {api} from './api';

import {resolvePage} from './routes';
const go=page=>location.hash=page;

export default function App(){
  const [hash,setHash]=useState(location.hash);
  const [user,setUser]=useState(null);
  const [shops,setShops]=useState(null);
  const [error,setError]=useState('');
  const page=resolvePage(hash,user);
  useEffect(()=>{
    if(shops && !user && page==='login' && hash!=='#login') location.replace('#login');
  },[shops,user,page,hash]);

  useEffect(()=>{
    api('start').then(data=>{
      setShops(data.bakeries);
      setUser(data.user);
    }).catch(()=>setError('Cannot reach Home Bakery. Check the server and reload.'));
    const change=()=>{
      setHash(location.hash);
      setError('');
      window.scrollTo(0,0);
    };
    window.addEventListener('hashchange',change);
    return ()=>window.removeEventListener('hashchange',change);
  },[]);

  async function account(action,data){
    const result=await api('account/'+action,data);
    setUser(result.user);
    go(result.user.admin?'orders':'home');

  }
  async function logout(){
    try{
      if(user) await api('logout',{});
      setUser(null);
      go('login');
    }catch(e){setError(e.message)}
  }
  if(!shops) return <main className="sheet">{error||'Loading Home Bakery…'}</main>;
  const shop=shops.find(item=>item.id===page);
  if(page==='register') return <Register onNavigateToLogin={()=>go('login')} onRegisterSuccess={data=>account('register',data)}/>;
  if(['login','admin-login'].includes(page))
    return <Login key={page} admin={page==='admin-login'} onNavigateToRegister={()=>go('register')}
      onLoginSuccess={data=>account(page==='admin-login'?page:'login',data)}/>;
  if(!shop && !['orders','profile','forgot-password'].includes(page))
    return <>{error && <p role="alert">{error}</p>}<Home user={user} userName={user?.fullName||'Guest'} bakeries={shops} onSignOut={logout}/></>;

  return <main className="sheet" key={page}>
    <nav className="flex justify-between"><a href="#home">← Home Bakery</a>
      {user?<button onClick={logout}>Sign out</button>:<a href="#login">Log in</a>}
    </nav>
    {error && <p role="alert">{error}</p>}
    {page==='forgot-password' && <ForgotPassword key={hash} hash={hash}/>}
    {page==='profile' && <><h1>My profile</h1><p>{user.email}</p>
      <form onSubmit={async e=>{
        e.preventDefault();
        try{
          setUser(await api('profile',Object.fromEntries(new FormData(e.target)),'PUT'));
          go('home');
        }catch(err){setError(err.message)}
      }}>
        <label>Full name<input required name="fullName" defaultValue={user.fullName}/></label>
        <label>Phone<input required name="phone" defaultValue={user.phone}/></label>
        <button className="primary">Save changes</button>
      </form>
      <a href="#orders">{user.admin?'Manage orders':'My orders'} →</a></>}
    {page==='orders' && <Orders admin={user.admin}/>}
    {shop && <Menu shop={shop} user={user} login={()=>go('login')}/>}
  </main>;
}

