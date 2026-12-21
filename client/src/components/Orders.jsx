import {useState} from 'react';
import {api,money} from '../api';
import {PageHeading,Notice,Empty,useLoad} from './CustomerPages';

export default function Orders({admin=false,managing=false}){
  const {data:orders,error,reload}=useLoad('orders'+(managing?'?scope=manage':'?scope=mine'));
  const [err,setError]=useState(''),[busy,setBusy]=useState(''),[statusFilter,setFilter]=useState('All');
  async function update(id,status){
    setBusy(id);setError('');
    try{await api('orders/'+id,{status},admin||managing?'PUT':'DELETE');await reload()}
    catch(e){setError(e.message)}finally{setBusy('')}
  }
  const visible=orders?.filter(o=>statusFilter==='All'||o.status===statusFilter);
  return <>
    <PageHeading title={managing?'Manage orders':'My orders'} subtitle={managing?'Review incoming orders and update their status.':'Review and track your orders.'} action={<button className="button secondary" onClick={reload}>Refresh</button>}/>
    <Notice error={error||err}/>
    <label>Filter by status<select value={statusFilter} onChange={e=>setFilter(e.target.value)}>{['All','Pending','Preparing','Ready','Completed','Cancelled','Saved'].map(s=><option key={s}>{s}</option>)}</select></label>
    {!orders&&!error&&<p>Loading orders…</p>}
    {visible?.length===0&&<Empty title="No matching orders">{!managing&&<a href="#bakeries">Explore bakeries →</a>}</Empty>}
    <div className="management-grid">{visible?.map(order=><article key={order._id} className="panel stack">
      <div className="badge-row"><span className="tag">{order.status}</span><small className="muted">#{order._id.slice(-8)}</small></div>
      <h2>{order.bakery}</h2><small>{new Date(order.createdAt).toLocaleString()}</small>
      {managing&&<p>{order.customer?.fullName} · {order.customer?.phone}</p>}
      <div>{order.items.map(item=><p key={item._id}>{item.quantity} × {item.name}</p>)}</div>
      <p>{order.method} {order.address}</p>
      {order.liveId?<strong>Saved in Home Bakery · Not sent to the bakery</strong>:<strong>{money(order.total)}</strong>}
      {!managing&&<div className="actions"><a className="button secondary" href={'#track/'+order._id}>Track order</a>{order.status==='Completed'&&order.bakeryId&&<a href={'#review/'+order._id}>Review order</a>}{order.status==='Pending'&&<button disabled={busy===order._id} onClick={()=>{if(confirm('Cancel this order?'))update(order._id,'Cancelled')}}>Cancel order</button>}</div>}
      {managing&&!order.liveId&&<label>Order status<select disabled={busy===order._id} value={order.status} onChange={e=>update(order._id,e.target.value)}>{['Pending','Preparing','Ready','Completed','Cancelled'].map(s=><option key={s}>{s}</option>)}</select></label>}
    </article>)}</div>
  </>;
}
