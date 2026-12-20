import {useState} from 'react';
import {api,money} from '../api';

export default function Menu({shop,user,login}){
  const [counts,setCounts]=useState(()=>shop.menu.map(()=>0));
  const [method,setMethod]=useState('Pickup');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [order,setOrder]=useState(null);
  const total=shop.menu.reduce((sum,item,i)=>sum+counts[i]*item.price,0);

  async function submit(e){
    e.preventDefault();
    setBusy(true);
    try{
      const address=e.target.elements.address?.value;
      setOrder(await api('orders',{id:shop.id,counts,method,address}));
    }catch(err){setError(err.message)}
    finally{setBusy(false)}
  }
  if(order) return <>
    <h1>Order received</h1>
    <p>{shop.name} · {money(order.total)} · {method}</p>
    <a href="#orders">Track your order →</a>
  </>;
  return <>
    <div style={{background:shop.thumbBg}} className="rounded-2xl p-6">
      <span className="text-5xl">{shop.emoji}</span>
      <h1 className="mt-4">{shop.name}</h1>
      <p>{shop.area} · ★ {shop.rating} · {shop.badge}</p>
    </div>
    <form onSubmit={submit}>
      {shop.menu.map((item,i)=><div key={item._id} className="flex items-center justify-between border-b border-orange-100 pb-4">
        <div><strong>{item.name}</strong><p>{money(item.price)}</p></div>
        {user && <div className="flex items-center gap-3">
          {[-1,1].map(step=><span key={step}>
            {step===1 && <strong className="mr-3">{counts[i]}</strong>}
            <button type="button" className="rounded-full bg-orange-50 w-9 h-9"
              aria-label={(step===1?'Add ':'Remove ')+item.name}
              disabled={counts[i]+step<0 || counts[i]+step>20}
              onClick={()=>setCounts(counts.map((n,j)=>i===j?n+step:n))}>{step===1?'+':'−'}</button>
          </span>)}
        </div>}
      </div>)}
      {user?<><label>Receive your order<select value={method} onChange={e=>setMethod(e.target.value)}>
        <option>Pickup</option>{shop.badge.includes('Delivery') && <option>Delivery</option>}
      </select></label>
      {method==='Delivery' && <label>Delivery address<input name="address" required maxLength={300}/></label>}
      <p>Pay on {method.toLowerCase()} · {money(total)}</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={!total||busy}>{busy?'Placing order…':'Place order'}</button></>:
      <button type="button" className="primary" onClick={login}>Log in to order</button>}
    </form>
  </>;
}
