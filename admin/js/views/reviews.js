// Reviews: customers who received an order can review its products. Nothing shows on the shop until it is approved here.
import { api } from '../api.js';
import { esc, loading, toast, fmtDate } from '../ui.js';

let tab = 'pending';

export async function render(el, ctx) {
  el.innerHTML = loading('Loading reviews…');
  const d = await api(`/api/admin/reviews?status=${encodeURIComponent(tab)}`);
  if (!ctx.isCurrent()) return;
  draw(el, d, ctx);
}

const stars = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);

function draw(el, d, ctx) {
  const c = d.counts || {};
  el.innerHTML = `
    <div class="page-head"><div><h1>Reviews</h1><p>Only customers whose order was delivered can review a product. Approve a review to show it on the product page (with a "Verified buyer" label); reject spam or anything inappropriate.</p></div></div>
    <div class="chips" style="margin-bottom:14px">
      ${[['pending', `Waiting (${c.pending || 0})`], ['approved', `Shown (${c.approved || 0})`], ['rejected', `Hidden (${c.rejected || 0})`]].map(([k, l]) => `<button type="button" class="chip ${tab === k ? 'on' : ''}" data-tab="${k}">${esc(l)}</button>`).join('')}
    </div>
    ${d.reviews.length ? `<div class="grid" style="gap:12px">${d.reviews.map((r) => `
      <div class="card" data-r="${esc(r.product_id)}/${esc(r.id)}">
        <div class="row-between"><b>${esc(r.product_name)}</b><span style="color:#e0a43a;letter-spacing:1px" aria-label="${r.rating} out of 5">${stars(r.rating)}</span></div>
        <p style="margin:8px 0;line-height:1.55">${esc(r.text)}</p>
        <small class="muted">${esc(r.name)} · order <a href="#/orders/${esc(r.order_no)}">${esc(r.order_no)}</a> · ${esc(fmtDate(r.created_at))}${r.decided_by ? ` · ${esc(r.status)} by ${esc(r.decided_by)}` : ''}</small>
        <div class="row" style="gap:8px;margin-top:10px">
          ${r.status !== 'approved' ? '<button class="btn btn-primary btn-sm" data-set="approved">Approve and show</button>' : ''}
          ${r.status !== 'rejected' ? '<button class="btn btn-line btn-sm" data-set="rejected">Hide</button>' : ''}
        </div>
      </div>`).join('')}</div>`
    : `<div class="card empty"><b>${tab === 'pending' ? 'No reviews waiting' : 'Nothing here yet'}</b>${tab === 'pending' ? 'New reviews from customers appear here for you to approve.' : ''}</div>`}`;

  el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; render(el, ctx); }));
  el.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', async () => {
    const [pid, id] = b.closest('[data-r]').dataset.r.split('/');
    b.disabled = true;
    try {
      await api(`/api/admin/reviews/${encodeURIComponent(pid)}/${encodeURIComponent(id)}`, { method: 'POST', body: { status: b.dataset.set } });
      toast(b.dataset.set === 'approved' ? 'Approved: now shown on the shop' : 'Hidden from the shop', 'ok');
      render(el, ctx);
    } catch (e) { b.disabled = false; toast(e.message, 'err'); }
  }));
}
