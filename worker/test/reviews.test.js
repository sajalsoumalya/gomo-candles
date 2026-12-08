import { describe, it, expect, vi } from 'vitest';

let who = { uid: 'u1', profile: { name: 'Riya Das' } };
vi.mock('../src/account.js', async (orig) => ({ ...(await orig()), requireCustomer: async () => who }));
const { createReview, reviewSummaries, adminDecideReview } = await import('../src/reviews.js');

function memDb(data) {
  const root = structuredClone(data);
  const seg = (p) => String(p).split('/').filter(Boolean);
  const get = (p) => (p ? seg(p).reduce((o, k) => (o == null ? undefined : o[k]), root) : root) ?? null;
  const put = (p, v) => { const ks = seg(p), last = ks.pop(); const par = ks.reduce((o, k) => (o[k] ??= {}), root); if (v == null) delete par[last]; else par[last] = structuredClone(v); };
  return { root, __db: {
    get: async (p) => structuredClone(get(p)), put: async (p, v) => put(p, v), remove: async (p) => put(p, null),
    patch: async (p, v) => { for (const [k, x] of Object.entries(v)) put(p ? `${p}/${k}` : k, x); },
    getWithEtag: async (p) => ({ value: structuredClone(get(p)), etag: JSON.stringify(get(p)) }),
    putIfMatch: async (p, v, etag) => { if (JSON.stringify(get(p)) !== etag) return false; put(p, v); return true; },
  } };
}
const base = () => ({
  products: { candle: { id: 'candle', name: 'Evil Eye Candle', price: 449, published: true }, sachet: { id: 'sachet', name: 'Sachet', price: 199, published: true } },
  offers: { trio: { id: 'trio', name: 'Trio', price: 799, items: [{ product_id: 'candle', qty: 1 }, { product_id: 'sachet', qty: 1 }] } },
  user_orders: { u1: { 'GM-1': '2026-12-01', 'GM-2': '2026-12-02' } },
  orders: {
    'GM-1': { order_no: 'GM-1', uid: 'u1', status: 'delivered', items: { a: { kind: 'offer', ref_id: 'trio', qty: 1 } } },
    'GM-2': { order_no: 'GM-2', uid: 'u1', status: 'shipped', items: { a: { kind: 'product', ref_id: 'sachet', qty: 1 } } },
  },
});
const req = (b) => new Request('https://x/api/reviews', { method: 'POST', body: JSON.stringify(b) });

describe('reviews', () => {
  it('a customer with a delivered order (inside a combo) can review; it waits for approval', async () => {
    const m = memDb(base());
    const r = await (await createReview(req({ product_id: 'candle', rating: 5, text: 'Lovely scent, burns evenly.' }), m)).json();
    expect(r.status).toBe('pending');
    expect(await reviewSummaries(m)).toEqual({});
    const [id] = Object.keys(m.root.reviews.candle);
    await adminDecideReview(new Request('https://x', { method: 'POST', body: '{"status":"approved"}' }), m, 'candle', id, { email: 'o@x' });
    const s = await reviewSummaries(m);
    expect(s.candle).toMatchObject({ count: 1, avg: 5 });
    expect(s.candle.list[0].name).toBe('Riya');
  });
  it('only once per product, and not before delivery', async () => {
    const m = memDb(base());
    await createReview(req({ product_id: 'candle', rating: 4, text: 'Very calming in the evening.' }), m);
    await expect(createReview(req({ product_id: 'candle', rating: 5, text: 'Second try, again!' }), m)).rejects.toMatchObject({ status: 409 });
    m.root.orders['GM-1'].status = 'shipped';
    await expect(createReview(req({ product_id: 'sachet', rating: 5, text: 'Not delivered yet!' }), m)).rejects.toMatchObject({ status: 403 });
  });
  it('rejects empty or bad ratings, and orders of other customers do not count', async () => {
    const m = memDb(base());
    await expect(createReview(req({ product_id: 'candle', rating: 9, text: 'x' }), m)).rejects.toMatchObject({ status: 422 });
    who = { uid: 'u2', profile: { name: 'Someone' } };
    m.root.user_orders.u2 = { 'GM-1': '2026-12-01' }; // index points at u1's order
    await expect(createReview(req({ product_id: 'candle', rating: 5, text: 'Never bought this one.' }), m)).rejects.toMatchObject({ status: 403 });
    who = { uid: 'u1', profile: { name: 'Riya Das' } };
  });
});
