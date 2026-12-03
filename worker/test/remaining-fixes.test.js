import { describe, it, expect } from 'vitest';
import { claimCoupon, releaseCoupon } from '../src/coupons.js';
import { recordAccessRequest } from '../src/staff.js';
import { safeKey } from '../src/db.js';

function memDb(data) {
  const root = structuredClone(data);
  const seg = (p) => String(p).split('/').filter(Boolean);
  const get = (p) => seg(p).reduce((o, k) => (o == null ? undefined : o[k]), root) ?? null;
  const put = (p, v) => { const ks = seg(p), last = ks.pop(); const par = ks.reduce((o, k) => (o[k] ??= {}), root); if (v == null) delete par[last]; else par[last] = structuredClone(v); };
  return { root, __db: {
    get: async (p) => structuredClone(get(p)), put: async (p, v) => put(p, v), remove: async (p) => put(p, null),
    patch: async (p, v) => { for (const [k, x] of Object.entries(v)) put(`${p}/${k}`, x); },
    getWithEtag: async (p) => ({ value: structuredClone(get(p)), etag: JSON.stringify(get(p)) }),
    putIfMatch: async (p, v, etag) => { if (JSON.stringify(get(p)) !== etag) return false; put(p, v); return true; },
  } };
}

describe('coupon "1 per customer" under simultaneous orders', () => {
  it('5 orders at the same instant: only one gets the code', async () => {
    const m = memDb({ coupons: { WELCOME: { code: 'WELCOME', active: true, per_customer_limit: 1, used_count: 0 } } });
    const res = await Promise.all([1, 2, 3, 4, 5].map((n) => claimCoupon(m, 'WELCOME', `GM-${n}`, { uid: 'u1', phone: '9876543210', discount: 50 })));
    expect(res.filter(Boolean)).toHaveLength(1);
    expect(m.root.coupons.WELCOME.used_count).toBe(1);
  });
  it('cancelling gives the customer their use back, once', async () => {
    const m = memDb({ coupons: { FIRST: { code: 'FIRST', active: true, first_order_only: true, used_count: 0 } } });
    expect(await claimCoupon(m, 'FIRST', 'GM-1', { uid: 'u1', phone: '9876543210', discount: 50 })).toBe(true);
    expect(await claimCoupon(m, 'FIRST', 'GM-2', { uid: 'u1', phone: '9876543210', discount: 50 })).toBe(false);
    await Promise.all([releaseCoupon(m, 'FIRST', 'GM-1'), releaseCoupon(m, 'FIRST', 'GM-1')]);
    expect(m.root.coupons.FIRST.used_count).toBe(0);
    expect(await claimCoupon(m, 'FIRST', 'GM-3', { uid: 'u1', phone: '9876543210', discount: 50 })).toBe(true);
  });
});

describe('access requests and lookalike emails', () => {
  it("a_b@ can't take over or see a.b@'s request", async () => {
    const m = memDb({ access_requests: { [safeKey('a.b@x.com')]: { email: 'a.b@x.com', status: 'pending' } } });
    await expect(recordAccessRequest(m, { email: 'a_b@x.com', sub: 'U9' })).rejects.toMatchObject({ status: 409 });
    expect(m.root.access_requests[safeKey('a.b@x.com')].email).toBe('a.b@x.com');
  });
});
