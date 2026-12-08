// Product reviews.
//   reviews/{product_id}/{id} = { uid, name, rating 1-5, text, order_no, status: pending|approved|rejected, created_at, decided_* }
//   review_by_user/{uid}/{product_id} = id        (one review per customer per product)
// Only a customer with a DELIVERED order containing the product can review it ("Verified buyer").
// Reviews show on the shop only after an admin approves them (Admin → Reviews).
import { HttpError, json, readJson, nowIso } from './util.js';
import { db, pushKey, rateLimit, values } from './db.js';
import { requireCustomer } from './account.js';
import { loadCatalog } from './catalog.js';

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const firstName = (n) => clean(String(n || '').split(' ')[0], 30) || 'GoMo customer';

/** Products in an order (offers expanded to their products). */
function productsInOrder(order, catalog) {
  const ids = new Set();
  for (const it of values(order.items)) {
    if (it.kind === 'product') ids.add(it.ref_id);
    else if (it.kind === 'offer') for (const x of catalog.offersById[it.ref_id]?.items || []) ids.add(x.product_id);
  }
  return ids;
}

/** Delivered orders of this customer that contain the product → the newest order number, or null. */
async function deliveredOrderWith(env, uid, productId, catalog) {
  const d = db(env);
  const idx = (await d.get(`user_orders/${uid}`)) || {};
  const nos = Object.entries(idx).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 50).map(([no]) => no);
  for (const no of nos) {
    const o = await d.get(`orders/${no}`);
    if (o && o.uid === uid && o.status === 'delivered' && productsInOrder(o, catalog).has(productId)) return no;
  }
  return null;
}

/** GET /api/reviews/mine — what this customer may review, and what they already wrote. */
export async function myReviewOptions(request, env) {
  const { uid } = await requireCustomer(request, env);
  const d = db(env);
  const catalog = await loadCatalog(env);
  const mine = (await d.get(`review_by_user/${uid}`)) || {};
  const idx = (await d.get(`user_orders/${uid}`)) || {};
  const can = new Set();
  for (const no of Object.keys(idx).slice(0, 50)) {
    const o = await d.get(`orders/${no}`);
    if (o && o.uid === uid && o.status === 'delivered') for (const id of productsInOrder(o, catalog)) can.add(id);
  }
  return json({ can_review: [...can].filter((id) => !mine[id] && catalog.productsById[id]), reviewed: Object.keys(mine) });
}

/** POST /api/reviews { product_id, rating, text } */
export async function createReview(request, env) {
  const { uid, profile } = await requireCustomer(request, env);
  if (!(await rateLimit(env, `review:${uid}`, 10, 3600))) throw new HttpError(429, 'Too many reviews at once. Please try again later.');
  const body = await readJson(request);
  const productId = clean(body.product_id, 80);
  const rating = Math.round(Number(body.rating));
  const text = clean(body.text, 800);
  const fields = {};
  if (!(rating >= 1 && rating <= 5)) fields.rating = 'Choose 1 to 5 stars.';
  if (text.length < 10) fields.text = 'Please write at least a few words (10 characters).';
  if (Object.keys(fields).length) throw new HttpError(422, 'Please complete your review.', { fields });
  const catalog = await loadCatalog(env);
  if (!catalog.productsById[productId]) throw new HttpError(404, 'Product not found.');
  const d = db(env);
  if (await d.get(`review_by_user/${uid}/${productId}`)) throw new HttpError(409, 'You have already reviewed this product. Thank you!');
  const orderNo = await deliveredOrderWith(env, uid, productId, catalog);
  if (!orderNo) throw new HttpError(403, 'You can review a product once your order with it has been delivered.', { code: 'not_delivered' });
  const id = pushKey();
  const rec = { uid, name: firstName(profile?.name), rating, text, order_no: orderNo, status: 'pending', created_at: nowIso() };
  // claim "one per customer per product" atomically
  const { value, etag } = await d.getWithEtag(`review_by_user/${uid}/${productId}`);
  if (value || !(await d.putIfMatch(`review_by_user/${uid}/${productId}`, id, etag))) throw new HttpError(409, 'You have already reviewed this product. Thank you!');
  await d.put(`reviews/${productId}/${id}`, rec);
  return json({ ok: true, status: 'pending' }, 201);
}

/** For the public catalog: approved reviews per product → { avg, count, list (newest 8) }. */
export async function reviewSummaries(env) {
  const all = (await db(env).get('reviews')) || {};
  const out = {};
  for (const [pid, map] of Object.entries(all)) {
    const ok = Object.values(map || {}).filter((r) => r && r.status === 'approved').sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    if (!ok.length) continue;
    out[pid] = {
      count: ok.length,
      avg: Math.round((ok.reduce((s, r) => s + r.rating, 0) / ok.length) * 10) / 10,
      list: ok.slice(0, 8).map((r) => ({ name: r.name, rating: r.rating, text: r.text, date: r.created_at.slice(0, 10), verified: true })),
    };
  }
  return out;
}

// ------------------------------------------------------------------ admin (area: catalog)

export async function adminListReviews(request, env) {
  const status = new URL(request.url).searchParams.get('status') || 'pending';
  const all = (await db(env).get('reviews')) || {};
  const catalog = await loadCatalog(env);
  const rows = [];
  for (const [pid, map] of Object.entries(all)) {
    for (const [id, r] of Object.entries(map || {})) {
      if (status !== 'all' && r.status !== status) continue;
      rows.push({ id, product_id: pid, product_name: catalog.productsById[pid]?.name || pid, ...r });
    }
  }
  rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const map of Object.values(all)) for (const r of Object.values(map || {})) if (counts[r?.status] != null) counts[r.status]++;
  return json({ reviews: rows.slice(0, 200), counts });
}

export async function adminDecideReview(request, env, productId, id, admin) {
  const body = await readJson(request);
  const status = body.status;
  if (!['approved', 'rejected', 'pending'].includes(status)) throw new HttpError(422, 'Choose approve or reject.');
  const d = db(env);
  const path = `reviews/${productId}/${id}`;
  if (!(await d.get(path))) throw new HttpError(404, 'Review not found.');
  const patch = { status, decided_by: admin?.email || null, decided_at: nowIso() };
  if (typeof body.reply === 'string') patch.reply = clean(body.reply, 400) || null;
  await d.patch(path, patch);
  return json({ ok: true });
}
