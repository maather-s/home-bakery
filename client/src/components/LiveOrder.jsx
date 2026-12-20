import {useEffect,useRef,useState} from 'react';
import {api} from '../api';

export default function LiveOrder({bakery,onClose}){
  const dialog=useRef(null);
  const [items,setItems]=useState([{name:'',quantity:1}]);
  const [method,setMethod]=useState('Pickup');
  const [order,setOrder]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const element=dialog.current;
    element.showModal();
    return ()=>element.close();
  },[]);
  function change(index,fields){
    setItems(items.map((item,i)=>i===index?{...item,...fields}:item));
  }
  async function submit(event){
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const address=new FormData(event.currentTarget).get('address');
      setOrder(await api('orders/live',{liveId:bakery.id,bakery:bakery.name,items,method,address}));
    } catch(err){setError(err.message)}
    finally {setBusy(false)}
  }
  return <dialog ref={dialog} aria-labelledby="order-title" onCancel={event=>{
    event.preventDefault();
    if(!busy) onClose();
  }} className="sheet m-auto max-h-[90dvh] overflow-auto text-[#3b2417] backdrop:bg-black/40">
    <div className="flex justify-between gap-4">
      <h1 id="order-title">{order?'Order saved':bakery.name}</h1>
      <button disabled={busy} onClick={onClose}>Close</button>
    </div>
    {order ? <>
      <h2 className="font-bold">{order.bakery}</h2>
      <small>Order #{order._id.slice(-8)} · {new Date(order.createdAt).toLocaleString()}</small>
      {order.items.map(item=><p key={item._id}>{item.quantity} × {item.name}</p>)}
      <p>{order.method} {order.address}</p>
      <p>Saved to My orders. The bakery has not received this order. No payment was taken.</p>
      <a href="#orders">View my orders →</a>
    </> : <form onSubmit={submit}>
      <p>Enter what you’d like to order. This saves the details in Home Bakery only. The bakery won’t receive the order.</p>
      {items.map((item,i)=><div key={i} className="flex gap-3 items-end">
        <label className="flex-1">Item<input required maxLength={100} placeholder="e.g. Sourdough loaf"
          value={item.name} onChange={e=>change(i,{name:e.target.value})}/></label>
        <label className="w-20">Qty<input required type="number" min="1" max="20"
          value={item.quantity} onChange={e=>change(i,{quantity:e.target.value===''?'':Number(e.target.value)})}/></label>
        {items.length>1 && <button type="button" className="py-3" aria-label={'Remove item '+(i+1)}
          onClick={()=>setItems(items.filter((_,j)=>i!==j))}>×</button>}
      </div>)}
      {items.length<20 && <button type="button" className="self-start"
        onClick={()=>setItems([...items,{name:'',quantity:1}])}>+ Add item</button>}
      <label>Order method<select value={method} onChange={e=>setMethod(e.target.value)}>
        <option>Pickup</option><option>Delivery</option>
      </select></label>
      {method==='Delivery' && <label>Delivery address<input name="address" required maxLength={300}/></label>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy?'Saving…':'Place order in app only'}</button>
    </form>}
    <a href={bakery.url} target="_blank" rel="noreferrer">View on Google Maps ↗</a>
  </dialog>;
}
