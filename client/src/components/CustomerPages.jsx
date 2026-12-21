import {useEffect,useState} from 'react';
import {api,money} from '../api';
import {
  Heart,
  ShoppingBag,
  MapPin,
  Search,
  Star,
  ChevronRight,
  PackageCheck,
  MessageCircle
} from 'lucide-react';
 
export function Notice({error,success}){

  return <>
    {error&&
<p className="notice error" role="alert">{error}</p>

    }
    {success&&
<p className="notice success" role="status">{success}</p>

    }
</>;

}
 
 
export function PageHeading({title,subtitle,action}){

  return (
<div className="page-heading">
<div>
<h1>{title}</h1>

        {subtitle&&<p className="muted">{subtitle}</p>}
</div>

      {action}
</div>

  );

}
 
 
export function Empty({title,children}){

  return (
<div className="empty-state">
<ShoppingBag size={32}/>
<h2>{title}</h2>

      {children}
</div>

  );

}
 
 
export function useLoad(path){
 
  const [data,setData]=useState(null);

  const [error,setError]=useState('');
 
  useEffect(()=>{

    let active=true;
 
    api(path).then(v=>{

      if(active){

        setData(v);

        setError('');

      }

    }).catch(e=>{

      if(active)setError(e.message);

    });
 
    return ()=>{active=false};
 
  },[path]);
 
  async function reload(){

    try{

      setData(await api(path));

      setError('');

    }catch(e){

      setError(e.message);

    }

  }
 
  return {data,error,setError,reload};

}
 
 
// BAKERY CARD
 
export function BakeryCard({shop,favourites,onFavourite}){
 
  const saved=favourites.includes(shop.id);
 
  const [error,setError]=useState('');

  const [busy,setBusy]=useState(false);
 
  return (
 
    <article className="bakery-card">
 
      <div

        className="bakery-art"

        style={{background:shop.thumbBg||'#f6d9b8'}}
>
 
        <span aria-hidden="true">

          {shop.emoji||'🧁'}
</span>
 
        <button

          className={'heart-button '+(saved?'saved':'')}

          aria-label={saved?'Remove from favourites':'Save to favourites'}

          disabled={busy}

          onClick={async()=>{

            setBusy(true);

            try{

              await onFavourite(shop.id,!saved);

              setError('');

            }catch(e){

              setError(e.message);

            }finally{

              setBusy(false);

            }

          }}
>
<Heart

            fill={saved?'currentColor':'none'}

            size={21}

          />
</button>
 
      </div>
 
      <div className="card-content">
 
        <div className="badge-row">
<span className="tag">{shop.badge}</span>
 
          {shop.demo&&
<span className="tag">Sample listing</span>

          }
</div>
 
        <h2>{shop.name}</h2>
 
        <p className="muted inline-icon">
<MapPin size={15}/>

          {shop.area}
</p>
 
        <p className="inline-icon">
<Star size={16} color="#b9471f"/>

          {shop.rating

            ?shop.rating+' ('+shop.reviews+' reviews)'

            :'No reviews yet'}
</p>
 
        <p className="muted">

          {shop.menu.length} products
</p>
 
        <Notice error={error}/>
 
        <a className="button primary" href={'#'+shop.id}>

          View bakery <ChevronRight size={16}/>
</a>
 
      </div>
 
    </article>
 
  );

}
 
 
// ALL BAKERIES AND FAVOURITES
 
export function Bakeries({

  shops,

  user,

  onFavourite,

  onlySaved=false

}){
 
  const [search,setSearch]=useState('');
  const [area,setArea]=useState('All areas');
  const [delivery,setDelivery]=useState(false);
  const filtered=shops.filter(s=>
    (!onlySaved||user.favourites.includes(s.id)) &&
    (area==='All areas'||s.area===area) &&
    (!delivery||s.badge.includes('Delivery')) &&
    [s.name,s.area,...s.menu.map(p=>p.name)]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())

  );
 
  return <>
    <PageHeading
      title={onlySaved?'My favourites':'All bakeries'}
      subtitle={onlySaved
        ?'The bakeries you have saved.'
        :'Explore registered bakery menus and order your favourite treats.'

      }

    />
 
    <div className="filter-bar">
 
      <label className="search-field">
<Search size={19}/>
 
        <input

          aria-label="Search bakeries and products"

          placeholder="Search bakeries or products"

          value={search}

          onChange={e=>setSearch(e.target.value)}

        />
</label>
 
      <select
        aria-label="Area"
        value={area}
        onChange={e=>setArea(e.target.value)}
>
 
        {['All areas',...new Set(shops.map(s=>s.area))]
          .map(a=>(
<option key={a}>{a}</option>

          ))

        }
 
      </select>
      <label className="check-label">
        <input
          type="checkbox"
          checked={delivery}
          onChange={e=>setDelivery(e.target.checked)}

        />
 
        Delivery
 
      </label>
 
    </div>
    <p className="muted">
      {filtered.length}
      {' '}
      {filtered.length===1?'bakery':'bakeries'}
</p>
 
    {filtered.length?
      <div className="bakery-grid">
        {filtered.map(s=>(
<BakeryCard

            key={s.id}
            shop={s}
            favourites={user.favourites}
            onFavourite={onFavourite}

          />

        ))}
 
      </div>
 
      :
 
      <Empty

        title={onlySaved

          ?'No matching favourites'

          :'No matching bakeries'}
>
<a href="#bakeries">Explore all bakeries</a>
</Empty>
 
    }
 
  </>;

}
 
 
// BAKERY DETAILS AND PRODUCT CATEGORIES
 
export function BakeryDetails({
  shop,
  user,
  onFavourite,
  addToCart

}){
 
  const [counts,setCounts]=useState({});
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');
  const [busy,setBusy]=useState(false);
  const reviews=useLoad('reviews/'+shop.id);
 
  // Product category filtering
 
  const [category,setCategory]=useState('All');
  const categories=[
    'All',
    'Cakes',
    'Cookies',
    'Pastries',
    'Bread',
    'Desserts',
    'Other'

  ];
 
  const visibleProducts=shop.menu.filter(p=>

    category==='All' ||

    (p.category||'Other')===category

  );
 
  const selected=shop.menu.filter(p=>counts[p._id]>0);
 
  const total=selected.reduce(

    (sum,p)=>sum+p.price*counts[p._id],

    0

  );
 
  const saved=user.favourites.includes(shop.id);
 
  function quantity(id,step){
 
    setCounts(old=>({

      ...old,

      [id]:Math.max(

        0,

        Math.min(20,(old[id]||0)+step)

      )

    }));
 
  }
 
  return <>
 
    <a href="#bakeries">← All bakeries</a>
 
    <div

      className="detail-hero"

      style={{background:shop.thumbBg||'#f6d9b8'}}
>
 
      <span aria-hidden="true">

        {shop.emoji||'🧁'}
</span>
 
      <div>
 
        <h1>{shop.name}</h1>
 
        <p>{shop.area} · {shop.badge}</p>
 
        <p>

          {shop.rating

            ?'★ '+shop.rating+' · '+shop.reviews+' reviews'

            :'No verified reviews yet'}
</p>
 
        {shop.demo&&
<span className="tag">

            Sample listing for demonstration
</span>

        }
 
      </div>
 
      <button

        className="button secondary"

        disabled={busy}

        onClick={async()=>{
 
          setBusy(true);
 
          try{

            await onFavourite(shop.id,!saved);

          }catch(e){

            setError(e.message);

          }finally{

            setBusy(false);

          }
 
        }}
>
 
        <Heart

          fill={saved?'currentColor':'none'}

          size={19}

        />
 
        {saved?'Saved':'Save'}
 
      </button>
 
    </div>
 
    <div className="feature-grid">
 
      <div className="panel">
 
        <h2>About this bakery</h2>
 
        <p>

          {shop.description||'No description provided.'}
</p>
 
        <p>
<strong>Opening hours:</strong>

          {' '}

          {shop.hours||'Not provided'}
</p>
 
        <p>
<strong>Location:</strong>

          {' '}

          {shop.address||shop.area}
</p>
 
        {Number.isFinite(shop.lat)&&

         Number.isFinite(shop.lon)&&
 
          <a

            href={

              'https://www.openstreetmap.org/?mlat='+

              shop.lat+

              '&mlon='+shop.lon+

              '#map=16/'+shop.lat+'/'+shop.lon

            }

            target="_blank"

            rel="noreferrer"
>

            View location ↗
</a>
 
        }
 
      </div>
 
      <div className="panel">
 
        <h2>Order summary</h2>
 
        <p>

          {selected.reduce(

            (sum,p)=>sum+counts[p._id],0

          )}

          {' '}items selected
</p>
 
        <strong className="large-number">

          {money(total)}
</strong>
 
        <p className="muted">

          Pay on pickup or delivery.
</p>
 
        <button

          className="button primary"

          disabled={!selected.length}

          onClick={()=>{
 
            if(addToCart(shop.id,counts)){

              setCounts({});

              setSuccess('Added to your cart.');

            }
 
          }}
>
 
          <ShoppingBag size={18}/>

          Add to cart
 
        </button>
 
        <a href="#cart">View cart →</a>
 
        <Notice error={error} success={success}/>
 
      </div>
 
    </div>
 
    <h2 className="section-title">Menu</h2>
 
 
    {/* Category Buttons */}
 
    <div className="actions">
 
      {categories.map(item=>(
 
        <button

          key={item}

          type="button"

          className={

            category===item

              ?'button primary'

              :'button secondary'

          }

          aria-pressed={category===item}

          onClick={()=>setCategory(item)}
>
 
          {item}
 
        </button>
 
      ))}
 
    </div>
 
    {shop.menu.length>0&&visibleProducts.length===0&&
 
      <p>No products in this category.</p>
 
    }
 
 
    {/* Filtered Products */}
 
    <div className="product-grid">
 
      {visibleProducts.map(p=>(
 
        <article

          className="panel product"

          key={p._id}
>
 
          <div className="product-icon">

            {shop.emoji||'🧁'}
</div>
 
          <div>
 
            <h3>{p.name}</h3>
 
            <span className="tag">

              {p.category||'Other'}
</span>
 
            <p className="muted">

              {p.description}
</p>
 
            <strong>{money(p.price)}</strong>
 
          </div>
 
          <div className="quantity">
 
            <button

              aria-label={'Remove '+p.name}

              disabled={!counts[p._id]}

              onClick={()=>quantity(p._id,-1)}
>

              −
</button>
 
            <span>{counts[p._id]||0}</span>
 
            <button

              aria-label={'Add '+p.name}

              disabled={counts[p._id]>=20}

              onClick={()=>quantity(p._id,1)}
>

              +
</button>
 
          </div>
 
        </article>
 
      ))}
 
    </div>
 
    {!shop.menu.length&&
<Empty title="No products yet"/>

    }
 
 
    {/* Customer Reviews */}
 
    <h2 className="section-title">Customer reviews</h2>
 
    <Notice error={reviews.error}/>
 
    {reviews.data===null&&!reviews.error&&
<p>Loading reviews…</p>

    }
 
    {reviews.data?.length===0&&
<p className="muted">

        No verified reviews yet.

        Customers can review completed orders.
</p>

    }
 
    <div className="stack">
 
      {reviews.data?.map((r,i)=>(
 
        <article key={i} className="panel">
 
          <strong>

            {'★'.repeat(r.rating)}

            {'☆'.repeat(5-r.rating)}

            {' '}· Verified order
</strong>
 
          <p>{r.comment||'No comment'}</p>
 
          <small>

            {new Date(r.createdAt).toLocaleDateString()}
</small>
 
        </article>
 
      ))}
 
    </div>
 
  </>;

}
 
 
// SHOPPING CART AND CHECKOUT
 
export function Cart({

  cart,

  setCart,

  shops,

  checkout=false,

  refresh

}){
 
  const shop=shops.find(s=>s.id===cart?.shopId);
 
  const lines=shop?.menu.filter(

    p=>cart.quantities[p._id]>0

  )||[];
 
  const missing=cart

    ?Object.keys(cart.quantities).some(id=>

       cart.quantities[id]>0 &&

       !lines.some(p=>p._id===id)

     )

    :false;
 
  const total=lines.reduce(

    (sum,p)=>sum+p.price*cart.quantities[p._id],

    0

  );
 
  const [method,setMethod]=useState('Pickup');

  const [busy,setBusy]=useState(false);

  const [error,setError]=useState('');

  const [order,setOrder]=useState(null);
 
  function quantity(id,step){
 
    const next={

      ...cart.quantities,

      [id]:Math.max(

        0,

        Math.min(20,cart.quantities[id]+step)

      )

    };
 
    setCart({...cart,quantities:next});
 
  }
 
  async function submit(e){
 
    e.preventDefault();

    setBusy(true);

    setError('');
 
    try{
 
      const result=await api('orders',{
 
        id:shop.id,
 
        counts:shop.menu.map(

          p=>cart.quantities[p._id]||0

        ),
 
        productIds:shop.menu.map(p=>p._id),
 
        expectedTotal:total,
 
        method,
 
        address:new FormData(e.currentTarget).get('address')
 
      });
 
      setOrder(result);

      setCart(null);
 
    }catch(e){
 
      setError(e.message);
 
    }finally{
 
      setBusy(false);
 
    }
 
  }
 
  if(order)return (
 
    <div className="panel confirmation">
 
      <PackageCheck size={48}/>
 
      <h1>Order placed!</h1>
 
      <p>{order.bakery} · {money(order.total)}</p>
 
      <a

        className="button primary"

        href={'#track/'+order._id}
>

        Track order
</a>
 
      <a href="#bakeries">Continue exploring</a>
 
    </div>
 
  );
 
  return <>
 
    <PageHeading
 
      title={checkout?'Checkout':'Shopping cart'}
 
      subtitle={checkout

        ?'Confirm your items and receipt method.'

        :'Review your items before checkout.'

      }
 
      action={
<a href={checkout?'#cart':'#bakeries'}>

          {checkout?'← Back to cart':'Continue shopping →'}
</a>

      }
 
    />
 
    {!shop||!lines.length?
 
      <Empty

        title={cart

          ?'Your items are no longer available'

          :'Your cart is empty'}
>
 
        {cart&&
<button onClick={()=>setCart(null)}>

            Clear cart
</button>

        }
 
        <a href="#bakeries">Explore bakeries</a>
 
      </Empty>
 
      :
 
      <div className="feature-grid cart-grid">
 
        <div className="panel stack">
 
          <h2>{shop.name}</h2>
 
          {missing&&
 
            <div className="notice error">
 
              Some products are no longer available.
 
              <button onClick={()=>setCart({
 
                ...cart,
 
                quantities:Object.fromEntries(

                  lines.map(p=>[

                    p._id,

                    cart.quantities[p._id]

                  ])

                )
 
              })}>
 
                Remove unavailable items
 
              </button>
 
            </div>
 
          }
 
          {lines.map(p=>(
 
            <div className="cart-line" key={p._id}>
 
              <div>
 
                <strong>{p.name}</strong>
 
                <p className="muted">

                  {money(p.price)} each
</p>
 
              </div>
 
              {checkout?
 
                <span>× {cart.quantities[p._id]}</span>
 
                :
 
                <div className="quantity">
 
                  <button

                    aria-label={'Remove '+p.name}

                    onClick={()=>quantity(p._id,-1)}
>

                    −
</button>
 
                  {cart.quantities[p._id]}
 
                  <button

                    aria-label={'Add '+p.name}

                    disabled={cart.quantities[p._id]>=20}

                    onClick={()=>quantity(p._id,1)}
>

                    +
</button>
 
                </div>
 
              }
 
              <strong>

                {money(p.price*cart.quantities[p._id])}
</strong>
 
            </div>
 
          ))}
 
          {!checkout&&
 
            <button onClick={()=>setCart(null)}>

              Clear cart
</button>
 
          }
 
        </div>
 
        <div className="panel stack">
 
          <h2>Order total</h2>
 
          <strong className="large-number">

            {money(total)}
</strong>
 
          <p className="muted">

            Pay on receipt. No online payment is collected.
</p>
 
          {shop.demo&&
 
            <p className="notice">

              This is a sample bakery.

              Orders are for project demonstration.
</p>
 
          }
 
          {checkout?
 
            <form onSubmit={submit} className="stack">
 
              <label>

                Receive your order
 
                <select

                  value={method}

                  onChange={e=>setMethod(e.target.value)}
>
 
                  <option>Pickup</option>
 
                  {shop.badge.includes('Delivery')&&
<option>Delivery</option>

                  }
 
                </select>
 
              </label>
 
              {method==='Delivery'&&
 
                <label>

                  Delivery address
 
                  <input

                    name="address"

                    maxLength={300}

                    required

                  />
 
                </label>
 
              }
 
              <Notice error={error}/>
 
              {error&&
 
                <button

                  type="button"

                  onClick={async()=>{

                    await refresh();

                    setError('Review your updated cart.');

                  }}
>

                  Refresh catalogue
</button>
 
              }
 
              <button

                className="button primary"

                disabled={busy||missing}
>

                {busy?'Placing order…':'Place order'}
</button>
 
            </form>
 
            :
 
            <a
 
              className={

                'button primary '+(missing?'disabled':'')

              }
 
              href={missing?'#cart':'#checkout'}
 
              aria-disabled={missing}
 
            >
 
              Proceed to checkout
 
            </a>
 
          }
 
        </div>
 
      </div>
 
    }
 
  </>;

}
 
 
// ORDER TRACKING
 
export function Tracking({id}){
 
  const {data,error,reload}=useLoad('orders?scope=mine');
 
  const order=data?.find(o=>o._id===id);
 
  const steps=[

    'Pending',

    'Preparing',

    'Ready',

    'Completed'

  ];
 
  return <>
 
    <PageHeading

      title="Order tracking"

      action={
<button

          className="button secondary"

          onClick={reload}
>

          Refresh status
</button>

      }

    />
 
    <a href="#orders">← My orders</a>
 
    <Notice error={error}/>
 
    {!data&&!error&&<p>Loading order…</p>}
 
    {data&&!order&&<Empty title="Order not found"/>}
 
    {order&&
 
      <div className="panel stack">
 
        <h2>{order.bakery}</h2>
 
        <p className="muted">

          Order #{order._id.slice(-8)}

          {' '}·{' '}

          {new Date(order.createdAt).toLocaleString()}
</p>
 
        {order.liveId?
 
          <p className="notice">

            Saved only. This order was not sent

            to the external bakery.
</p>
 
          :
 
          order.status==='Cancelled'?
 
            <p className="notice error">

              This order was cancelled.
</p>
 
            :
 
            <ol className="timeline">
 
              {steps.map((step,i)=>(
 
                <li

                  className={

                    i<=steps.indexOf(order.status)

                      ?'done'

                      :''

                  }

                  key={step}
>
 
                  <span>

                    {i<=steps.indexOf(order.status)?'✓':i+1}
</span>
 
                  <div>
 
                    <strong>{step}</strong>
 
                    {step===order.status&&
<p className="muted">Current status</p>

                    }
 
                  </div>
 
                </li>
 
              ))}
 
            </ol>
 
        }
 
        <div>
 
          {order.items.map(p=>(
<p key={p._id}>

              {p.quantity} × {p.name}
</p>

          ))}
 
        </div>
 
        <p>{order.method} {order.address}</p>
 
        {!order.liveId&&
<strong>{money(order.total)}</strong>

        }
 
        {order.status==='Completed'&&
 
          <a

            className="button primary"

            href={'#review/'+order._id}
>

            Write a review
</a>
 
        }
 
      </div>
 
    }
 
  </>;

}
 
 
// WRITE REVIEW
 
export function WriteReview({id,refresh}){
 
  const {data,error}=useLoad('orders?scope=mine');
 
  const mine=useLoad('my-reviews');
 
  const order=data?.find(o=>o._id===id);
 
  const review=mine.data?.find(r=>r.order===id);
 
  const [rating,setRating]=useState(5);

  const [comment,setComment]=useState('');

  const [err,setErr]=useState('');

  const [done,setDone]=useState(false);

  const [busy,setBusy]=useState(false);
 
  async function submit(e){
 
    e.preventDefault();

    setBusy(true);
 
    try{
 
      await api('reviews',{

        orderId:id,

        rating,

        comment

      });
 
      setDone(true);
 
      await refresh();
 
    }catch(e){
 
      setErr(e.message);
 
    }finally{
 
      setBusy(false);
 
    }
 
  }
 
  return <>
 
    <PageHeading title="Review your order"/>
 
    <a href="#orders">← My orders</a>
 
    <Notice error={error||mine.error||err}/>
 
    {!data&&<p>Loading…</p>}
 
    {(done||review)?
 
      <div className="panel">
 
        <h2>Thank you for your review.</h2>
 
        <p>

          {review

            ?'★'.repeat(review.rating)

            :'Your review has been saved.'}
</p>
 
      </div>
 
      :
 
      data&&(!order||order.status!=='Completed'||!order.bakeryId)?
 
        <Empty title="Only completed catalogue orders can be reviewed"/>
 
        :
 
        order&&
 
        <form className="panel stack" onSubmit={submit}>
 
          <h2>{order.bakery}</h2>
 
          <label>
 
            Rating
 
            <select

              value={rating}

              onChange={e=>setRating(Number(e.target.value))}
>
 
              {[5,4,3,2,1].map(n=>(
 
                <option key={n} value={n}>

                  {'★'.repeat(n)} · {n}
</option>
 
              ))}
 
            </select>
 
          </label>
 
          <label>
 
            Your review
 
            <textarea

              value={comment}

              onChange={e=>setComment(e.target.value)}

              maxLength={1000}

              rows={5}

            />
 
          </label>
 
          <button

            className="button primary"

            disabled={busy}
>

            Submit review
</button>
 
        </form>
 
    }
 
  </>;

}
 
 
// ABOUT PAGE
 
export function About(){
 
  return <>
 
    <PageHeading

      title="About Home Bakery"

      subtitle="Discover home bakeries, menus and local treats."

    />
 
    <div className="panel stack">
 
      <h2>How it works</h2>
 
      <p>

        Browse registered bakeries, choose products

        and place pickup or delivery orders.

        Track your order through your account.
</p>
 
      <p>

        Our location map also shows nearby bakeries

        listed in OpenStreetMap.

        Saved requests for external map listings

        are not sent to those businesses.
</p>
 
      <p>

        Sample shops are labelled for demonstration.

        No online payment is taken.
</p>
 
      <a className="button primary" href="#bakeries">

        Explore bakeries
</a>
 
      <a href="#contact">Contact us</a>
 
    </div>
 
  </>;

}
 
 
// CONTACT PAGE AND SUPPORT INBOX
 
export function ContactPage({admin=false}){
 
  const {data,error,reload}=useLoad(

    'contact'+(admin?'?scope=manage':'')

  );
 
  const [err,setErr]=useState('');

  const [success,setSuccess]=useState('');

  const [busy,setBusy]=useState(false);
 
  async function send(e,id){
 
    e.preventDefault();
 
    const form=e.currentTarget;
 
    setBusy(true);

    setErr('');
 
    try{
 
      await api(

        id?'contact/'+id:'contact',

        Object.fromEntries(new FormData(form)),

        id?'PUT':'POST'

      );
 
      form.reset();
 
      setSuccess(

        id

          ?'Reply saved.'

          :'Message sent to the platform inbox.'

      );
 
      await reload();
 
    }catch(e){
 
      setErr(e.message);
 
    }finally{
 
      setBusy(false);
 
    }

  }
 
  return <>
 
    <PageHeading
 
      title={admin?'Support inbox':'Contact us'}
 
      subtitle={admin

        ?'Read and reply to customer messages.'

        :'Send a message to the Home Bakery administrator.'

      }
 
    />
 
    <Notice

      error={error||err}

      success={success}

    />
 
    {!admin&&
 
      <form className="panel stack" onSubmit={send}>
 
        <label>

          Subject
 
          <input

            name="subject"

            required

            maxLength={120}

          />
 
        </label>
 
        <label>

          Message
 
          <textarea

            name="message"

            required

            maxLength={2000}

            rows={5}

          />
 
        </label>
 
        <button

          className="button primary"

          disabled={busy}
>
 
          <MessageCircle size={18}/>

          Send message
 
        </button>
 
      </form>
 
    }
 
    <h2 className="section-title">

      {admin?'Messages':'My messages'}
</h2>
 
    {data?.length===0&&
<Empty title="No messages yet"/>

    }
 
    {data?.map(item=>(
 
      <article

        className="panel stack"

        key={item._id}
>
 
        <h2>{item.subject}</h2>
 
        <p className="muted">
 
          {new Date(item.createdAt).toLocaleDateString()}
 
          {' '}·{' '}
 
          {item.closed?'Replied':'Open'}
 
          {admin&&

            ' · '+(item.customer?.email||'Unknown customer')

          }
 
        </p>
 
        <p className="prewrap">

          {item.message}
</p>
 
        {item.reply&&
 
          <div className="notice">
 
            <strong>Administrator reply</strong>
 
            <p className="prewrap">

              {item.reply}
</p>
 
          </div>
 
        }
 
        {admin&&
 
          <form

            className="stack"

            onSubmit={e=>send(e,item._id)}
>
 
            <label>
 
              Reply
 
              <textarea

                name="reply"

                defaultValue={item.reply||''}

                required

                maxLength={2000}

              />
 
            </label>
 
            <button

              className="button secondary"

              disabled={busy}
>

              Save reply
</button>
 
          </form>
 
        }
 
      </article>
 
    ))}
 
  </>;

}
