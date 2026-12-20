import {useState,useEffect} from 'react';
import {api,money} from '../api';

export default function Orders({admin}){
  const [orders,setOrders]=useState(null);
  const [error,setError]=useState('');
  async function load(){
    try{setOrders(await api('orders'));setError('')}
    catch(e){setError(e.message)}
  }
  useEffect(()=>{
    let active=true;
    api('orders').then(data=>{if(active) setOrders(data)})
      .catch(err=>{if(active) setError(err.message)});
    return ()=>{active=false};
  },[]);
  async function update(id,status){
    try{
      await api('orders/'+id,{status},admin?'PUT':'DELETE');
      await load();
    }catch(e){setError(e.message)}
  }
  return <>
    <div className="flex justify-between"><h1>{admin?'Manage orders':'My orders'}</h1><button onClick={load}>Refresh</button></div>
    {error && <p role="alert">{error}</p>}
    {!orders && !error && <p>Loading orders…</p>}
    {orders?.length===0 && <a href="#home">No orders yet. Explore bakeries →</a>}
    {orders?.map(order=><article key={order._id} className="rounded-xl bg-orange-50 p-5 space-y-2">
      <h2 className="font-bold text-lg">{order.bakery}</h2>
      <small>{new Date(order.createdAt).toLocaleString()}</small>
      {admin && <p>{order.customer?.fullName} · {order.customer?.phone}</p>}
      {order.items.map(item=><p key={item._id}>{item.quantity} × {item.name}</p>)}
      <p>{order.method} {order.address}</p>
      {order.liveId ? <strong>Saved in Home Bakery · Not sent to the bakery</strong>
        : <strong>{money(order.total)} · {order.status}</strong>}
      {!admin && order.status==='Pending' && <div><button onClick={()=>{
        if(confirm('Cancel this order?')) update(order._id,'Cancelled');
      }}>Cancel order</button></div>}
      {admin && !order.liveId && <select aria-label="Order status" value={order.status} onChange={e=>update(order._id,e.target.value)}>
        {['Pending','Preparing','Ready','Completed','Cancelled'].map(status=><option key={status}>{status}</option>)}
      </select>}
    </article>)}
  </>;
}
