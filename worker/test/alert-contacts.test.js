import { describe, it, expect } from 'vitest';
import { getSettings, validateSettingsInput, alertRecipients } from '../src/settings.js';
import { notifyOrderEvent } from '../src/notify.js';

// Settings → Notifications: a list of team members, each choosing which order alerts they get.
const envWith = (settings, extra = {}) => {
  const sent = [];
  return {
    sent,
    env: {
      ADMIN_EMAILS: 'owner@gomo.in', OPENWA_URL: 'https://wa', POSTAL_URL: 'https://mail', POSTAL_API_KEY: 'k', MAIL_FROM: 'shop@gomo.in', ...extra,
      __db: { get: async (p) => (p === 'settings' ? structuredClone(settings) : null), patch: async () => {}, put: async () => {}, push: async () => 'id' },
    },
  };
};
const fakeFetch = (sent) => async (url, init) => {
  const body = JSON.parse(init.body || '{}');
  sent.push(/wa/.test(url) ? { ch: 'whatsapp', to: body.chatId || body.to || body.phone || JSON.stringify(body) } : { ch: 'email', to: [].concat(body.to)[0] });
  return new Response(JSON.stringify({ id: 'x', status: 'success', data: { messages: {} } }), { status: 200, headers: { 'content-type': 'application/json' } });
};
const ORDER = { order_no: 'GM-261201-1405', total: 199, payment_method: 'razorpay', payment_status: 'paid', customer_name: 'A', phone: '9000000001', items: {} };
const NEW = { customer_whatsapp: false, customer_email: false };

describe('team alert contacts', () => {
  it('old saved number/email lists show up as contacts with every alert on', async () => {
    const { env } = envWith({ notify: { admin_whatsapp: ['919811111111'], admin_emails: ['a@x.in'] } });
    const s = await getSettings(env);
    expect(s.notify.contacts.map((c) => [c.whatsapp, c.email, c.active, c.alerts.new_order])).toEqual([['919811111111', '', true, true], ['', 'a@x.in', true, true]]);
    expect(s.notify.admin_whatsapp).toEqual([]);
  });

  it('saving cleans numbers, needs a name and a way to reach them, and drops the old lists', async () => {
    const current = await getSettings(envWith({}).env);
    let fields = {};
    try { validateSettingsInput({ notify: { customer_whatsapp: true, customer_email: true, contacts: [
      { name: '  Priya ', whatsapp: '98111 11111', email: 'Priya@X.in', alerts: { new_order: true, cancelled: false, issues: true } },
      { name: 'Ravi', whatsapp: '', email: '' },
      { name: '', email: 'bad' },
    ] } }, {}, current); } catch (e) { fields = e.details.fields; }
    expect(fields).toMatchObject({ 'notify.contacts.1.whatsapp': expect.any(String), 'notify.contacts.2.name': expect.any(String), 'notify.contacts.2.email': expect.any(String) });
    const ok = validateSettingsInput({ notify: { contacts: [{ name: '  Priya ', whatsapp: '98111 11111', email: 'Priya@X.in', alerts: { cancelled: false } }] } }, {}, current);
    expect(ok.notify.contacts[0]).toMatchObject({ name: 'Priya', whatsapp: '919811111111', email: 'priya@x.in', active: true, alerts: { new_order: true, cancelled: false, issues: true } });
    expect(ok.notify.admin_whatsapp).toEqual([]);
  });

  it('each alert goes only to active people who chose it, without repeats', () => {
    const settings = { notify: { contacts: [
      { name: 'Owner', whatsapp: '919811111111', email: 'o@x.in', alerts: { new_order: true, cancelled: true, issues: true }, active: true },
      { name: 'Packer', whatsapp: '919822222222', email: '', alerts: { new_order: true, cancelled: false, issues: false }, active: true },
      { name: 'Away', whatsapp: '919833333333', email: 'away@x.in', alerts: { new_order: true }, active: false },
      { name: 'Dup', whatsapp: '919811111111', email: '', alerts: {}, active: true },
    ] } };
    expect(alertRecipients(settings, 'new_order')).toEqual({ whatsapp: ['919811111111', '919822222222'], email: ['o@x.in'] });
    expect(alertRecipients(settings, 'cancelled')).toEqual({ whatsapp: ['919811111111'], email: ['o@x.in'] });
  });

  it('a new order is sent on WhatsApp and email to everyone who chose New orders', async () => {
    const { env, sent } = envWith({ notify: { ...NEW, contacts: [
      { id: 'a', name: 'Owner', whatsapp: '919811111111', email: 'o@x.in', alerts: { new_order: true }, active: true },
      { id: 'b', name: 'Partner', whatsapp: '919822222222', email: 'p@x.in', alerts: { new_order: true }, active: true },
      { id: 'c', name: 'Packer', whatsapp: '919833333333', email: '', alerts: { new_order: false }, active: true },
    ] } });
    const res = await notifyOrderEvent(env, ORDER, [], 'order_placed', { admin: true }, fakeFetch(sent));
    const to = res.map((r) => `${r.channel}:${r.to}`);
    expect(to.sort()).toEqual(['email:o@x.in', 'email:p@x.in', 'whatsapp:919811111111', 'whatsapp:919822222222']);
  });

  it('nobody chose an alert: it still reaches the super admin by email', async () => {
    const { env, sent } = envWith({ notify: { ...NEW, contacts: [{ id: 'a', name: 'Off', whatsapp: '919811111111', email: '', alerts: { new_order: true }, active: false }] } });
    const res = await notifyOrderEvent(env, ORDER, [], 'order_placed', { admin: true }, fakeFetch(sent));
    expect(res.map((r) => `${r.channel}:${r.to}`)).toEqual(['email:owner@gomo.in']);
  });
});
