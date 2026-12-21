import { useState } from 'react';
import { api, money } from '../api';
import { PageHeading, Notice, Empty, useLoad } from './CustomerPages';
import { Store, ClipboardList, Users, Wallet, Package, BarChart3, MessageCircle } from 'lucide-react';

export function Dashboard({ admin, report = false }) {

  const { data, error, reload } = useLoad('manage/dashboard');

  const tiles = data ? [
    { title: 'Active bakeries', value: data.shops, Icon: Store },
    { title: 'Catalogue orders', value: data.orders, Icon: ClipboardList },
    ...(admin ? [
      { title: 'Non-admin accounts', value: data.customers, Icon: Users }
    ] : []),
    { title: 'Completed order value', value: money(data.revenue), Icon: Wallet }
  ] : [];

  const total = data
    ? Object.values(data.byStatus).reduce((a, b) => a + b, 0)
    : 0;

  return <>
    <PageHeading
      title={report ? 'Sales reports' : admin ? 'Administrator dashboard' : 'Bakery owner dashboard'}
      subtitle={report ? 'Completed orders only are included in sales value.' : 'Manage your bakery operations and monitor order activity.'}
      action={
        <button className="button secondary" onClick={reload}>
          Refresh
        </button>
      }
    />

    <Notice error={error} />

    {!data && !error && <p>Loading dashboard…</p>}

    {data && <>
      <div className="kpi-grid">
        {tiles.map(({ title, value, Icon }) => (
          <article className="panel kpi" key={title}>
            <Icon size={24} />
            <p className="muted">{title}</p>
            <strong className="large-number">{value}</strong>
          </article>
        ))}
      </div>

      {!report &&
        <div className="shortcut-grid">
          {[
            {
              href: 'manage-bakeries',
              title: admin ? 'Manage bakeries' : 'My bakeries',
              Icon: Store
            },
            {
              href: 'manage-products',
              title: 'Manage products',
              Icon: Package
            },
            {
              href: 'manage-orders',
              title: 'Incoming orders',
              Icon: ClipboardList
            },
            {
              href: 'reports',
              title: 'Sales reports',
              Icon: BarChart3
            },
            ...(admin ? [
              {
                href: 'manage-users',
                title: 'Manage users',
                Icon: Users
              },
              {
                href: 'support',
                title: 'Support inbox',
                Icon: MessageCircle
              }
            ] : [])
          ].map(({ href, title, Icon }) => (
            <a
              key={href}
              className="panel shortcut"
              href={'#' + href}
            >
              <Icon size={22} />
              {title} →
            </a>
          ))}
        </div>
      }

      <div className="feature-grid">

        <div className="panel stack">
          <h2>Order status</h2>

          {Object.entries(data.byStatus).map(([status, count]) => (
            <div key={status} className="bar-row">
              <div>
                <span>{status}</span>
                <strong>{count}</strong>
              </div>

              <div className="bar-track">
                <div
                  style={{
                    width: (total ? count / total * 100 : 0) + '%'
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="panel stack">
          <h2>Bakery sales</h2>

          <p className="muted">
            All-time catalogue order count and completed order value;
            not verified payments.
          </p>

          {data.sales.length ?
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Bakery</th>
                    <th>Orders</th>
                    <th>Completed value</th>
                  </tr>
                </thead>

                <tbody>
                  {data.sales.map(s => (
                    <tr key={s.name}>
                      <td>{s.name}</td>
                      <td>{s.orders}</td>
                      <td>{money(s.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            :
            <Empty title="No active bakeries" />
          }
        </div>

      </div>
    </>}
  </>;
}


function BakeryForm({ shop, admin, onSaved, onCancel }) {

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {

    e.preventDefault();

    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(form);

    setBusy(true);
    setError('');

    try {
      await api(
        'manage/bakeries' + (shop ? '/' + shop.id : ''),
        {
          ...values,
          delivery: form.has('delivery'),
          ...(admin ? { demo: form.has('demo') } : {})
        },
        shop ? 'PUT' : 'POST'
      );

      await onSaved();

    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel stack" onSubmit={submit}>

      <h2>{shop ? 'Edit ' + shop.name : 'Add bakery'}</h2>

      <div className="form-grid">

        <label>
          Bakery name
          <input
            name="name"
            required
            maxLength={100}
            defaultValue={shop?.name}
          />
        </label>

        <label>
          Area
          <input
            name="area"
            required
            maxLength={100}
            defaultValue={shop?.area}
          />
        </label>

        <label>
          Opening hours
          <input
            name="hours"
            maxLength={120}
            defaultValue={shop?.hours}
            placeholder="e.g. Sun–Thu 9 am–5 pm"
          />
        </label>

        <label>
          Public address
          <input
            name="address"
            maxLength={300}
            defaultValue={shop?.address}
          />
        </label>

        <label>
          Map latitude (optional)
          <input
            name="lat"
            type="number"
            min="-90"
            max="90"
            step="any"
            defaultValue={shop?.lat ?? ''}
          />
        </label>

        <label>
          Map longitude (optional)
          <input
            name="lon"
            type="number"
            min="-180"
            max="180"
            step="any"
            defaultValue={shop?.lon ?? ''}
          />
        </label>

      </div>

      <p className="muted">
        Only enter a business location that the bakery
        authorizes for public display.
      </p>

      <label>
        Description
        <textarea
          name="description"
          rows={4}
          maxLength={1000}
          defaultValue={shop?.description}
        />
      </label>

      <label className="check-label">
        <input
          type="checkbox"
          name="delivery"
          defaultChecked={shop?.badge?.includes('Delivery')}
        />
        Offers delivery
      </label>

      {admin &&
        <label className="check-label">
          <input
            type="checkbox"
            name="demo"
            defaultChecked={shop?.demo ?? true}
          />
          Sample listing (demo)
        </label>
      }

      <Notice error={error} />

      <div className="actions">

        <button
          type="submit"
          className="button primary"
          disabled={busy}
        >
          Save bakery
        </button>

        <button
          type="button"
          className="button secondary"
          onClick={onCancel}
        >
          Cancel
        </button>

      </div>
    </form>
  );
}


export function ManageBakeries({ admin, refresh }) {

  const { data, error, reload } = useLoad('manage/bakeries');

  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function saved() {
    setEdit(null);
    setSuccess('Bakery saved.');
    await reload();
    await refresh();
  }

  async function archive(shop) {

    if (!confirm(
      shop.archived
        ? 'Restore this bakery?'
        : 'Archive this bakery? Existing orders will be retained.'
    )) return;

    setBusy(true);

    try {
      await api(
        'manage/bakeries/' + shop.id + '/archive',
        { archived: !shop.archived },
        'PUT'
      );

      await saved();

    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function assign(e, shop) {

    e.preventDefault();
    setBusy(true);

    try {
      await api(
        'manage/bakeries/' + shop.id + '/owner',
        {
          email: new FormData(e.currentTarget).get('email')
        },
        'PUT'
      );

      await saved();

    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return <>

    <PageHeading
      title={admin ? 'Manage bakeries' : 'My bakeries'}
      subtitle={admin
        ? 'Create, edit, assign owners or archive bakery listings.'
        : 'Edit the bakery listings assigned to your account.'
      }
      action={admin &&
        <button
          className="button primary"
          onClick={() => setEdit('new')}
        >
          + Add bakery
        </button>
      }
    />

    <Notice error={error || err} success={success} />

    {edit &&
      <BakeryForm
        key={edit}
        admin={admin}
        shop={data?.find(s => s.id === edit)}
        onSaved={saved}
        onCancel={() => setEdit(null)}
      />
    }

    {!data && !error && <p>Loading bakeries…</p>}

    {data?.length === 0 &&
      <Empty title="No bakeries assigned" />
    }

    <div className="management-grid">

      {data?.map(shop => (

        <article key={shop.id} className="panel stack">

          <div className="badge-row">

            <span className="tag">
              {shop.archived ? 'Archived' : 'Active'}
            </span>

            {shop.demo &&
              <span className="tag">Sample</span>
            }

          </div>

          <h2>{shop.emoji} {shop.name}</h2>

          <p className="muted">
            {shop.area} · {shop.menu.length} products
          </p>

          <div className="actions">

            <button
              className="button secondary"
              onClick={() => {
                setEdit(shop.id);
                window.scrollTo(0, 0);
              }}
            >
              Edit
            </button>

            {!shop.archived &&
              <a
                className="button secondary"
                href={'#manage-products/' + shop.id}
              >
                Products
              </a>
            }

            {admin &&
              <button
                disabled={busy}
                onClick={() => archive(shop)}
              >
                {shop.archived ? 'Restore' : 'Archive'}
              </button>
            }

          </div>

          {admin &&
            <form
              key={shop.owner?._id || 'none'}
              className="stack"
              onSubmit={e => assign(e, shop)}
            >

              <label>
                Owner email
                <input
                  name="email"
                  type="email"
                  defaultValue={shop.owner?.email || ''}
                  placeholder="Registered account email"
                />
              </label>

              <p className="muted">
                Leave blank to remove the assignment.
              </p>

              <button
                className="button secondary"
                disabled={busy}
              >
                Save owner
              </button>

            </form>
          }

        </article>
      ))}

    </div>

  </>;
}


// PRODUCT FORM WITH CATEGORY DROPDOWN

function ProductForm({ shop, product, onSaved, onCancel }) {

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const categories = [
    'Cakes',
    'Cookies',
    'Pastries',
    'Bread',
    'Desserts',
    'Other'
  ];

  async function submit(e) {

    e.preventDefault();

    setBusy(true);
    setError('');

    try {

      const values = Object.fromEntries(
        new FormData(e.currentTarget)
      );

      const price = Math.round(Number(values.omr) * 1000);

      await api(
        'manage/bakeries/' + shop.id + '/products' +
        (product ? '/' + product._id : ''),

        {
          name: values.name,
          description: values.description,
          price,
          category: values.category
        },

        product ? 'PUT' : 'POST'
      );

      await onSaved();

    } catch (e) {

      setError(e.message);

    } finally {

      setBusy(false);

    }
  }

  return (

    <form className="panel stack" onSubmit={submit}>

      <h2>{product ? 'Edit product' : 'Add product'}</h2>

      <div className="form-grid">

        <label>
          Product name

          <input
            name="name"
            required
            maxLength={100}
            defaultValue={product?.name}
          />

        </label>

        <label>
          Category

          <select
            name="category"
            required
            defaultValue={product?.category || 'Other'}
          >

            {categories.map(category => (

              <option
                key={category}
                value={category}
              >
                {category}
              </option>

            ))}

          </select>

        </label>

        <label>
          Price (OMR)

          <input
            name="omr"
            type="number"
            required
            min=".001"
            max="1000"
            step=".001"
            defaultValue={product ? product.price / 1000 : ''}
          />

        </label>

      </div>

      <label>
        Description

        <textarea
          name="description"
          rows={3}
          maxLength={500}
          defaultValue={product?.description}
        />

      </label>

      <Notice error={error} />

      <div className="actions">

        <button
          className="button primary"
          disabled={busy}
        >
          Save product
        </button>

        <button
          type="button"
          className="button secondary"
          onClick={onCancel}
        >
          Cancel
        </button>

      </div>

    </form>

  );
}


// MANAGE PRODUCTS

export function ManageProducts({ initialId, refresh }) {

  const { data, error, reload } = useLoad('manage/bakeries');

  const [id, setId] = useState(initialId || '');
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const shops = data?.filter(s => !s.archived) || [];

  const shop = shops.find(s => s.id === id) || shops[0];

  async function saved() {

    setEdit(null);
    setSuccess('Product list updated.');

    await reload();
    await refresh();

  }

  async function remove(p) {

    if (!confirm('Remove ' + p.name + ' from the menu?')) return;

    setBusy(true);

    try {

      await api(
        'manage/bakeries/' + shop.id + '/products/' + p._id,
        {},
        'DELETE'
      );

      await saved();

    } catch (e) {

      setErr(e.message);

    } finally {

      setBusy(false);

    }
  }

  return <>

    <PageHeading
      title="Manage products"
      subtitle="Add products, update prices and maintain bakery menus."
      action={shop &&
        <button
          className="button primary"
          onClick={() => setEdit('new')}
        >
          + Add product
        </button>
      }
    />

    <Notice error={error || err} success={success} />

    {!data && !error &&
      <p>Loading products…</p>
    }

    {data && !shop ?

      <Empty title="No active bakeries">
        <a href="#manage-bakeries">Manage bakeries</a>
      </Empty>

      :

      shop && <>

        <label className="panel">
          Bakery

          <select
            value={shop.id}
            onChange={e => {
              setId(e.target.value);
              setEdit(null);
            }}
          >

            {shops.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}

          </select>

        </label>

        {edit &&

          <ProductForm
            key={shop.id + edit}
            shop={shop}
            product={shop.menu.find(p => p._id === edit)}
            onSaved={saved}
            onCancel={() => setEdit(null)}
          />

        }

        <div className="panel table-scroll">

          <table>

            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {shop.menu.map(p => (

                <tr key={p._id}>

                  <td>
                    <strong>{p.name}</strong>
                    <p className="muted">
                      {p.description}
                    </p>
                  </td>

                  <td>
                    {p.category || 'Other'}
                  </td>

                  <td>
                    {money(p.price)}
                  </td>

                  <td>

                    <div className="actions">

                      <button
                        onClick={() => {
                          setEdit(p._id);
                          window.scrollTo(0, 0);
                        }}
                      >
                        Edit
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => remove(p)}
                      >
                        Remove
                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

          {!shop.menu.length &&
            <Empty title="No products yet" />
          }

        </div>

      </>

    }

  </>;
}


// MANAGE USERS

export function ManageUsers() {

  const users = useLoad('manage/users');
  const shops = useLoad('manage/bakeries');

  return <>

    <PageHeading
      title="Manage users"
      subtitle="View registered accounts and bakery owner assignments."
      action={
        <a
          className="button secondary"
          href="#manage-bakeries"
        >
          Assign owners
        </a>
      }
    />

    <Notice error={users.error || shops.error} />

    <div className="panel table-scroll">

      <table>

        <thead>

          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Assigned bakeries</th>
          </tr>

        </thead>

        <tbody>

          {users.data?.map(u => {

            const assigned = shops.data?.filter(
              s => s.owner?._id === u._id && !s.archived
            ) || [];

            return (

              <tr key={u._id}>

                <td>{u.fullName}</td>

                <td>{u.email}</td>

                <td>
                  {u.admin
                    ? 'Administrator'
                    : assigned.length
                      ? 'Bakery owner'
                      : 'Customer'
                  }
                </td>

                <td>
                  {assigned.map(s => s.name).join(', ') || '—'}
                </td>

              </tr>

            );

          })}

        </tbody>

      </table>

    </div>

  </>;
}