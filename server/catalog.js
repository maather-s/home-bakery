import { randomBytes } from 'node:crypto';
import { Bakery, User, Order, Review, Contact } from './models/Models.js';

const clean = v => typeof v === 'string' ? v.trim() : '';
const fail = (res, message, status = 400) => res.status(status).json({ message });
export const active = { archived: { $ne: true } };
export async function publicShops() {
  const shops = await Bakery.find(active).select('-owner').lean();
  const ratings = await Review.aggregate([{ $group: { _id: '$bakeryId', rating: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  const byId = new Map(ratings.map(r => [r._id, r]));
  return shops.map(shop => {
    const r = byId.get(shop.id);
    return { ...shop, rating: r ? r.rating.toFixed(1) : null, reviews: r ? r.count : 0, distance: undefined, pin: undefined };
  });
}
export async function profile(u) {
  if (!u) return null;
  return {
    fullName: u.fullName, email: u.email, phone: u.phone, admin: !!u.admin,
    owner: !!await Bakery.exists({ owner: u._id, ...active }), favourites: u.favourites || []
  };
}
const ownership = req => req.user.admin ? {} : { owner: req.user._id };
async function canManage(req, res, next) {
  if (req.user.admin || await Bakery.exists({ owner: req.user._id, ...active })) return next();
  return fail(res, 'Bakery management access required.', 403);
}
function admin(req, res, next) { return req.user.admin ? next() : fail(res, 'Administrator access required.', 403) }
async function shopFor(req) {
  return Bakery.findOne({ id: req.params.id, ...ownership(req), ...(req.user.admin ? {} : active) });
}
function details(body) {
  const name = clean(body.name), area = clean(body.area), description = clean(body.description),
    hours = clean(body.hours), address = clean(body.address);
  if (!name || name.length > 100 || !area || area.length > 100 || description.length > 1000 || hours.length > 120 || address.length > 300)
    throw new Error('Enter valid bakery name, area and details.');
  const fields = { name, area, description, hours, address, badge: body.delivery === true ? '🚚 Delivery' : '🛍 Pickup only' };
  if (body.lat !== '' && body.lat != null || body.lon !== '' && body.lon != null) {
    if (body.lat === '' || body.lat == null || body.lon === '' || body.lon == null) throw new Error('Enter both coordinates or leave both blank.');
    const lat = Number(body.lat), lon = Number(body.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('Invalid coordinates.');
    fields.lat = lat; fields.lon = lon;
  } else { fields.lat = null; fields.lon = null }
  return fields;
}
function menuItem(body) {
  const name = clean(body.name);
  const description = clean(body.description);
  const price = body.price;
  const category = clean(body.category) || 'Other';

  const categories = [
    'Cakes',
    'Cookies',
    'Pastries',
    'Bread',
    'Desserts',
    'Other'
  ];

  if (!name || name.length > 100 ||
    description.length > 500 ||
    !Number.isInteger(price) ||
    price < 1 || price > 1000000)
    throw new Error('Enter a name and a valid positive price in baisa.');

  if (!categories.includes(category))
    throw new Error('Invalid product category.');

  return { name, description, price, category };
}

export function catalogRoutes(api) {
  api.put('/favourites', async (req, res) => {
    const id = clean(req.body.id);
    if (!await Bakery.exists({ id, ...active }) && req.body.saved === true) return fail(res, 'Bakery not found.', 404);
    if (typeof req.body.saved !== 'boolean') return fail(res, 'Invalid favourite request.');
    const user = await User.findByIdAndUpdate(req.user._id, req.body.saved ? { $addToSet: { favourites: id } } : { $pull: { favourites: id } }, { returnDocument: 'after' });
    res.json({ favourites: user.favourites });
  });
  api.get('/reviews/:id', async (req, res) => {
    const rows = await Review.find({ bakeryId: req.params.id }).select('rating comment createdAt -_id').sort('-createdAt').limit(100);
    res.json(rows);
  });
  api.post('/reviews', async (req, res) => {
    const { rating } = req.body, comment = clean(req.body.comment);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000) return fail(res, 'Choose 1–5 stars and up to 1,000 characters.');
    const orderId = clean(req.body.orderId);
    if (!/^[a-f0-9]{24}$/i.test(orderId)) return fail(res, 'Invalid order.');
    const order = await Order.findOne({ _id: orderId, customer: req.user._id, status: 'Completed', liveId: null, bakeryId: { $exists: true, $ne: null } });
    if (!order) return fail(res, 'Only your completed bakery orders can be reviewed.', 403);
    try { await Review.create({ customer: req.user._id, bakeryId: order.bakeryId, order: order._id, rating, comment }); }
    catch (e) { if (e.code === 11000) return fail(res, 'This order has already been reviewed.', 409); throw e }
    res.json({ ok: true });
  });
  api.get('/my-reviews', async (req, res) => res.json(await Review.find({ customer: req.user._id }).select('order rating comment bakeryId createdAt')));
  api.get('/contact', async (req, res) => {
    const query = Contact.find(req.user.admin && req.query.scope === 'manage' ? {} : { customer: req.user._id }).sort('-createdAt').limit(200);
    if (req.user.admin && req.query.scope === 'manage') query.populate('customer', 'fullName email');
    res.json(await query);
  });
  api.post('/contact', async (req, res) => {
    const subject = clean(req.body.subject), message = clean(req.body.message);
    if (!subject || subject.length > 120 || !message || message.length > 2000) return fail(res, 'Enter a subject and a message.');
    res.json(await Contact.create({ customer: req.user._id, subject, message }));
  });
  api.put('/contact/:id', admin, async (req, res) => {
    const reply = clean(req.body.reply);
    if (!reply || reply.length > 2000) return fail(res, 'Enter a reply.');
    const item = await Contact.findByIdAndUpdate(req.params.id, { reply, closed: true }, { returnDocument: 'after' });
    if (!item) return fail(res, 'Message not found.', 404);
    res.json(item);
  });
  api.get('/manage/bakeries', canManage, async (req, res) => {
    const query = Bakery.find({ ...ownership(req), ...(req.user.admin ? {} : active) }).sort('name');
    if (req.user.admin) query.populate('owner', 'email fullName');
    res.json(await query);
  });
  api.post('/manage/bakeries', admin, async (req, res) => {
    let fields; try { fields = details(req.body) } catch (e) { return fail(res, e.message) }
    res.json(await Bakery.create({ ...fields, id: 'bakery-' + randomBytes(8).toString('hex'), emoji: '🧁', thumbBg: '#f6d9b8', menu: [], demo: req.body.demo !== false }));
  });
  api.put('/manage/bakeries/:id', canManage, async (req, res) => {
    const shop = await shopFor(req); if (!shop) return fail(res, 'Bakery not found.', 404);
    let fields; try { fields = details(req.body) } catch (e) { return fail(res, e.message) }
    Object.assign(shop, fields);
    if (req.user.admin && typeof req.body.demo === 'boolean') shop.demo = req.body.demo;
    await shop.save(); res.json(shop);
  });
  api.put('/manage/bakeries/:id/archive', admin, async (req, res) => {
    if (typeof req.body.archived !== 'boolean') return fail(res, 'Invalid archive request.');
    const shop = await Bakery.findOneAndUpdate({ id: req.params.id }, { archived: req.body.archived }, { returnDocument: 'after' });
    if (!shop) return fail(res, 'Bakery not found.', 404); res.json(shop);
  });
  api.put('/manage/bakeries/:id/owner', admin, async (req, res) => {
    const email = clean(req.body.email).toLowerCase();
    const user = email ? await User.findOne({ email }) : null;
    if (email && !user) return fail(res, 'No registered account has this email.', 404);
    if (user?.admin) return fail(res, 'Assign a non-administrator account.');
    const shop = await Bakery.findOneAndUpdate({ id: req.params.id }, { owner: user ? user._id : null }, { returnDocument: 'after' });
    if (!shop) return fail(res, 'Bakery not found.', 404);
    res.json(shop);
  });
  api.post('/manage/bakeries/:id/products', canManage, async (req, res) => {
    const shop = await shopFor(req); if (!shop || shop.archived) return fail(res, 'Active bakery not found.', 404);
    if (shop.menu.length >= 100) return fail(res, 'Maximum 100 products per bakery.');
    let item; try { item = menuItem(req.body) } catch (e) { return fail(res, e.message) }
    shop.menu.push(item); await shop.save(); res.json(shop);
  });
  api.put('/manage/bakeries/:id/products/:product', canManage, async (req, res) => {
    const shop = await shopFor(req), product = shop?.menu.id(req.params.product);
    if (!shop || shop.archived || !product) return fail(res, 'Product not found.', 404);
    let item; try { item = menuItem(req.body) } catch (e) { return fail(res, e.message) }
    Object.assign(product, item); await shop.save(); res.json(shop);
  });
  api.delete('/manage/bakeries/:id/products/:product', canManage, async (req, res) => {
    const shop = await shopFor(req), product = shop?.menu.id(req.params.product);
    if (!shop || shop.archived || !product) return fail(res, 'Product not found.', 404);
    product.deleteOne(); await shop.save(); res.json(shop);
  });
  api.get('/manage/users', admin, async (req, res) => res.json(await User.find().select('fullName email admin').sort('fullName').limit(500)));
  api.get('/manage/dashboard', canManage, async (req, res) => {
    const shops = await Bakery.find({ ...ownership(req), ...active }).select('id name').lean();
    const filter = req.user.admin ? {} : { bakeryId: { $in: shops.map(s => s.id) }, liveId: null };
    const orders = await Order.find(filter).select('bakery bakeryId status total createdAt liveId').lean();
    const confirmed = orders.filter(o => !o.liveId);
    const completed = confirmed.filter(o => o.status === 'Completed');
    const revenue = completed.reduce((sum, o) => sum + (o.total || 0), 0);
    const byStatus = Object.fromEntries(['Pending', 'Preparing', 'Ready', 'Completed', 'Cancelled', 'Saved'].map(s => [s, orders.filter(o => o.status === s).length]));
    const sales = shops.map(shop => ({
      name: shop.name, orders: confirmed.filter(o => o.bakeryId === shop.id).length,
      revenue: completed.filter(o => o.bakeryId === shop.id).reduce((sum, o) => sum + (o.total || 0), 0)
    }));
    res.json({ shops: shops.length, orders: confirmed.length, customers: req.user.admin ? await User.countDocuments({ admin: { $ne: true } }) : null, revenue, byStatus, sales });
  });
}
