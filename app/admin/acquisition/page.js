'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LEAD_CATEGORIES, LEAD_STATUSES, CHANNELS } from '../../../lib/acquisition';
import AdminLogin from '../../../components/AdminLogin';

const STATUS_LABEL = {
  new: 'New', researching: 'Researching', qualified: 'Qualified', contacted: 'Contacted',
  interested: 'Interested', follow_up: 'Follow up', registered: 'Registered', rejected: 'Rejected',
};
const CHANNEL_LABEL = { email: 'Email', whatsapp: 'WhatsApp', instagram: 'Instagram', call: 'Call script' };
const CAT_LABEL = { designer: 'Designer', brand: 'Brand', tailor: 'Tailor', boutique: 'Boutique', retailer: 'Retailer', other: 'Other' };

async function api(url, options) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

// Accepts JSON ({leads:[...]} or [...]) or one business per line:
// "Name | location | instagram | website | email".
function parseBulk(text) {
  const t = text.trim();
  if (!t) return [];
  if (t[0] === '[' || t[0] === '{') {
    const parsed = JSON.parse(t);
    return Array.isArray(parsed) ? parsed : parsed.leads || [];
  }
  return t.split('\n').map((line) => {
    const [businessName, location, instagram, website, email] = line.split('|').map((s) => s.trim());
    return { businessName, location, instagram, website, email };
  }).filter((l) => l.businessName);
}

export default function Acquisition() {
  const [me, setMe] = useState(undefined);
  const [leads, setLeads] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [panel, setPanel] = useState(null); // 'add' | 'import' | 'discover'
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const selected = leads.find((l) => l.id === selectedId) || null;
  const shown = useMemo(() => (filter === 'all' ? leads : leads.filter((l) => l.status === filter)), [leads, filter]);

  const loadMe = useCallback(() => {
    fetch('/api/admin/me').then((r) => (r.ok ? r.json() : null)).then(setMe).catch(() => setMe(null));
  }, []);
  useEffect(loadMe, [loadMe]);

  useEffect(() => {
    if (me?.isAdmin) loadLeads();
  }, [me]);

  useEffect(() => {
    if (!selectedId) { setMessages([]); return; }
    api(`/api/admin/leads/${selectedId}/messages`).then((d) => setMessages(d.messages)).catch(() => setMessages([]));
  }, [selectedId]);

  function flash(message, isError) {
    if (isError) { setError(message); setNotice(''); } else { setNotice(message); setError(''); }
    setTimeout(() => { setNotice(''); setError(''); }, 5000);
  }

  async function loadLeads() {
    try { setLeads((await api('/api/admin/leads')).leads); } catch (e) { flash(e.message, true); }
  }

  async function patchLead(id, body) {
    try {
      const { lead } = await api(`/api/admin/leads/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setLeads((ls) => ls.map((l) => (l.id === id ? lead : l)));
      flash('Saved.');
    } catch (e) { flash(e.message, true); }
  }

  async function deleteLead(id) {
    if (!confirm('Delete this lead and its drafts?')) return;
    try {
      await api(`/api/admin/leads/${id}`, { method: 'DELETE' });
      setLeads((ls) => ls.filter((l) => l.id !== id));
      if (selectedId === id) setSelectedId(null);
      flash('Deleted.');
    } catch (e) { flash(e.message, true); }
  }

  async function research(id) {
    setBusy('research');
    try {
      const { lead } = await api(`/api/admin/leads/${id}/research`, { method: 'POST' });
      setLeads((ls) => ls.map((l) => (l.id === id ? lead : l)));
      flash('Research done.');
    } catch (e) { flash(e.message, true); } finally { setBusy(''); }
  }

  async function generate(channel) {
    setBusy(channel);
    try {
      const { message } = await api(`/api/admin/leads/${selectedId}/messages`, { method: 'POST', body: JSON.stringify({ channel }) });
      setMessages((m) => [message, ...m]);
      flash(`${CHANNEL_LABEL[channel]} draft ready.`);
    } catch (e) { flash(e.message, true); } finally { setBusy(''); }
  }

  async function patchMessage(id, body) {
    try {
      const { message } = await api(`/api/admin/messages/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setMessages((m) => m.map((x) => (x.id === id ? message : x)));
    } catch (e) { flash(e.message, true); }
  }

  async function deleteMessage(id) {
    try { await api(`/api/admin/messages/${id}`, { method: 'DELETE' }); setMessages((m) => m.filter((x) => x.id !== id)); }
    catch (e) { flash(e.message, true); }
  }

  if (me === undefined) return <main className="min-h-screen" />;
  if (!me?.isAdmin) {
    return (
      <main className="min-h-screen grid place-items-center px-6 pt-24">
        <div className="glass p-8 max-w-md text-center">
          <h1 className="font-display text-3xl">Admins only</h1>
          <p className="font-body text-canvas/70 mt-3">Sign in with an admin account to use the acquisition workspace.</p>
          <AdminLogin onDone={loadMe} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 sm:px-8 pt-24 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-3xl">Brand acquisition</h1>
          <p className="font-mono text-xs text-canvas/50 mt-1">
            {leads.length} leads · AI {me.aiConnected ? 'connected' : 'not connected'} · Places {me.placesConnected ? 'connected' : 'not connected'}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setPanel(panel === 'add' ? null : 'add')} className="pill-gold text-sm">+ Add lead</button>
          <button onClick={() => setPanel(panel === 'import' ? null : 'import')} className="pill-ghost text-sm">Import list</button>
          <button onClick={() => setPanel(panel === 'discover' ? null : 'discover')} className="pill-ghost text-sm">Discover</button>
        </div>
      </div>

      {notice && <p role="status" className="mb-3 text-sm text-greenFit">{notice}</p>}
      {error && <p role="alert" className="mb-3 text-sm text-tight">{error}</p>}

      {panel === 'add' && <AddLead onSaved={(l) => { setLeads((ls) => [l, ...ls]); setPanel(null); setSelectedId(l.id); flash('Lead added.'); }} onError={(m) => flash(m, true)} />}
      {panel === 'import' && <ImportLeads onDone={(r) => { loadLeads(); setPanel(null); flash(`Imported ${r.added}, skipped ${r.skipped}.`); }} onError={(m) => flash(m, true)} />}
      {panel === 'discover' && <Discover connected={me.placesConnected} onError={(m) => flash(m, true)} onDone={(r) => { loadLeads(); flash(`Imported ${r.added}, skipped ${r.skipped}.`); }} />}

      <div className="flex flex-wrap gap-2 my-4">
        {['all', ...LEAD_STATUSES].map((s) => (
          <button key={s} onClick={() => setFilter(s)} aria-pressed={filter === s}
            className={`font-mono text-xs px-3 py-1.5 rounded-full border focus-ring ${filter === s ? 'border-gold text-gold' : 'border-canvas/20 text-canvas/60'}`}>
            {s === 'all' ? `All (${leads.length})` : `${STATUS_LABEL[s]} (${leads.filter((l) => l.status === s).length})`}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-5">
        <section className="space-y-2 max-h-[70vh] overflow-auto pr-1">
          {shown.length === 0 && <p className="font-body text-sm text-canvas/55 p-4">No leads here yet.</p>}
          {shown.map((lead) => (
            <button key={lead.id} onClick={() => setSelectedId(lead.id)}
              className={`w-full text-left glass p-4 focus-ring ${selectedId === lead.id ? '!border-gold' : ''}`}>
              <div className="flex justify-between items-start gap-2">
                <span className="font-display text-lg">{lead.businessName}</span>
                <span className="font-mono text-xs text-gold shrink-0">{lead.score}</span>
              </div>
              <p className="font-mono text-[11px] text-canvas/55 mt-1">
                {CAT_LABEL[lead.category]} · {STATUS_LABEL[lead.status]}{lead.location ? ` · ${lead.location}` : ''}
              </p>
            </button>
          ))}
        </section>

        {selected ? (
          <LeadDetail
            key={selected.id}
            lead={selected}
            messages={messages}
            me={me}
            busy={busy}
            onPatch={patchLead}
            onDelete={deleteLead}
            onResearch={research}
            onGenerate={generate}
            onPatchMessage={patchMessage}
            onDeleteMessage={deleteMessage}
          />
        ) : (
          <section className="glass p-6 hidden lg:block"><p className="font-body text-canvas/55">Select a lead to research and draft outreach.</p></section>
        )}
      </div>
    </main>
  );
}

const FIELDS = [
  ['businessName', 'Business name'], ['location', 'Location'], ['website', 'Website'],
  ['email', 'Email'], ['phone', 'Phone'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'],
];

function AddLead({ onSaved, onError }) {
  const [form, setForm] = useState({ category: 'designer' });
  async function submit(e) {
    e.preventDefault();
    try { onSaved((await api('/api/admin/leads', { method: 'POST', body: JSON.stringify(form) })).lead); }
    catch (err) { onError(err.message); }
  }
  return (
    <form onSubmit={submit} className="glass p-5 mb-4 grid sm:grid-cols-2 gap-3">
      {FIELDS.map(([key, label]) => (
        <label key={key} className="font-body text-sm text-canvas/70">{label}
          <input className="field mt-1" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required={key === 'businessName'} />
        </label>
      ))}
      <label className="font-body text-sm text-canvas/70">Category
        <select className="field mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {LEAD_CATEGORIES.map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
        </select>
      </label>
      <label className="font-body text-sm text-canvas/70 sm:col-span-2">Notes
        <textarea className="field mt-1" rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </label>
      <button className="pill-gold sm:col-span-2">Save lead</button>
    </form>
  );
}

function ImportLeads({ onDone, onError }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      const leads = parseBulk(text);
      if (!leads.length) throw new Error('Nothing to import — add one business per line.');
      onDone(await api('/api/admin/leads/import', { method: 'POST', body: JSON.stringify({ leads }) }));
    } catch (e) { onError(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="glass p-5 mb-4">
      <p className="font-body text-sm text-canvas/70 mb-2">
        One business per line: <span className="font-mono text-xs">Name | location | instagram | website | email</span> (only the name is required). Or paste JSON.
      </p>
      <textarea className="field font-mono text-xs" rows={6} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Mai Atafo | Lagos | @maiatafo | maiatafo.com&#10;Ugo Monye | Lagos | @ugomonye" />
      <button onClick={submit} disabled={busy} className="pill-gold mt-3 disabled:opacity-60">{busy ? 'Importing…' : 'Import'}</button>
    </div>
  );
}

function Discover({ connected, onDone, onError }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('designer');
  const [candidates, setCandidates] = useState([]);
  const [picked, setPicked] = useState({});
  const [busy, setBusy] = useState(false);

  async function search() {
    setBusy(true);
    try {
      const { candidates } = await api('/api/admin/discover', { method: 'POST', body: JSON.stringify({ query, category }) });
      setCandidates(candidates);
      setPicked(Object.fromEntries(candidates.map((_, i) => [i, true])));
    } catch (e) { onError(e.message); } finally { setBusy(false); }
  }
  async function importPicked() {
    const leads = candidates.filter((_, i) => picked[i]);
    if (!leads.length) return onError('Tick at least one business.');
    try { onDone(await api('/api/admin/leads/import', { method: 'POST', body: JSON.stringify({ leads }) })); setCandidates([]); }
    catch (e) { onError(e.message); }
  }

  return (
    <div className="glass p-5 mb-4">
      {!connected && <p className="font-body text-sm text-tight mb-3">Google Places isn&apos;t connected. Add GOOGLE_PLACES_API_KEY to enable live discovery. Until then, use Import.</p>}
      <div className="flex flex-wrap gap-2">
        <input className="field flex-1 min-w-48" value={query} onChange={(e) => setQuery(e.target.value)} placeholder='e.g. menswear tailor Lagos' />
        <select className="field w-40" value={category} onChange={(e) => setCategory(e.target.value)}>
          {LEAD_CATEGORIES.map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
        </select>
        <button onClick={search} disabled={busy || !connected} className="pill-gold disabled:opacity-60">{busy ? 'Searching…' : 'Search'}</button>
      </div>
      {candidates.length > 0 && (
        <div className="mt-4 space-y-2 max-h-72 overflow-auto">
          {candidates.map((c, i) => (
            <label key={i} className="flex items-start gap-3 text-sm font-body">
              <input type="checkbox" checked={!!picked[i]} onChange={(e) => setPicked({ ...picked, [i]: e.target.checked })} className="mt-1 accent-gold" />
              <span><b>{c.businessName}</b> <span className="text-canvas/55">{c.location}{c.website ? ` · ${c.website}` : ' · no website'}</span></span>
            </label>
          ))}
          <button onClick={importPicked} className="pill-gold mt-2">Import selected</button>
        </div>
      )}
    </div>
  );
}

function LeadDetail({ lead, messages, me, busy, onPatch, onDelete, onResearch, onGenerate, onPatchMessage, onDeleteMessage }) {
  const [form, setForm] = useState(lead);
  useEffect(() => setForm(lead), [lead]);
  const changed = JSON.stringify(form) !== JSON.stringify(lead);

  return (
    <section className="glass p-5 sm:p-6 space-y-5">
      <div className="flex justify-between items-start gap-3">
        <input className="font-display text-2xl bg-transparent border-b border-canvas/20 focus:outline-none focus:border-gold w-full"
          value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
        <button onClick={() => onDelete(lead.id)} className="font-mono text-xs text-canvas/50 underline shrink-0">Delete</button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {[['location', 'Location'], ['website', 'Website'], ['email', 'Email'], ['phone', 'Phone'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp']].map(([k, label]) => (
          <label key={k} className="font-body text-xs text-canvas/60">{label}
            <input className="field mt-1" value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </label>
        ))}
        <label className="font-body text-xs text-canvas/60">Status
          <select className="field mt-1" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </label>
        <label className="font-body text-xs text-canvas/60">Follow-up date
          <input type="date" className="field mt-1" value={form.followUpDate || ''} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
        </label>
      </div>
      <label className="font-body text-xs text-canvas/60 block">Notes
        <textarea className="field mt-1" rows={2} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </label>
      {changed && <button onClick={() => onPatch(lead.id, form)} className="pill-gold text-sm">Save changes</button>}

      <div className="border-t border-canvas/15 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg">AI research</h3>
          <button onClick={() => onResearch(lead.id)} disabled={!me.aiConnected || busy === 'research'} className="pill-ghost text-sm disabled:opacity-50">
            {busy === 'research' ? 'Researching…' : lead.research ? 'Re-run' : 'Research with AI'}
          </button>
        </div>
        {!me.aiConnected && <p className="font-body text-xs text-tight mt-2">AI not connected (add OPENROUTER_API_KEY).</p>}
        {lead.research
          ? <p className="font-body text-sm text-canvas/80 whitespace-pre-wrap mt-3 bg-canvas/5 rounded-xl p-4">{lead.research}</p>
          : <p className="font-body text-sm text-canvas/50 mt-2">No research yet.</p>}
      </div>

      <div className="border-t border-canvas/15 pt-4">
        <h3 className="font-display text-lg mb-2">Draft outreach</h3>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((c) => (
            <button key={c} onClick={() => onGenerate(c)} disabled={!me.aiConnected || busy === c} className="pill-ghost text-sm disabled:opacity-50">
              {busy === c ? '…' : `+ ${CHANNEL_LABEL[c]}`}
            </button>
          ))}
        </div>
        <div className="space-y-3 mt-4">
          {messages.map((m) => <MessageCard key={m.id} m={m} onPatch={onPatchMessage} onDelete={onDeleteMessage} />)}
          {messages.length === 0 && <p className="font-body text-sm text-canvas/50">No drafts yet.</p>}
        </div>
      </div>
    </section>
  );
}

function MessageCard({ m, onPatch, onDelete }) {
  const [subject, setSubject] = useState(m.subject);
  const [body, setBody] = useState(m.body);
  const dirty = subject !== m.subject || body !== m.body;
  const badge = m.approvalStatus === 'sent' ? 'text-greenFit' : m.approvalStatus === 'approved' ? 'text-gold' : 'text-canvas/50';
  return (
    <div className="rounded-xl border border-canvas/15 p-4 bg-canvas/5">
      <div className="flex justify-between items-center mb-2">
        <span className="font-mono text-xs text-canvas/70">{CHANNEL_LABEL[m.channel]} <span className={badge}>· {m.approvalStatus}{m.responseStatus !== 'none' ? ` · ${m.responseStatus}` : ''}</span></span>
        <button onClick={() => onDelete(m.id)} className="font-mono text-xs text-canvas/40 underline">Remove</button>
      </div>
      {m.channel === 'email' && (
        <input className="field mb-2 text-sm" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
      )}
      <textarea className="field font-body text-sm" rows={m.channel === 'call' ? 8 : 5} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="flex flex-wrap gap-2 mt-3">
        {dirty && <button onClick={() => onPatch(m.id, { subject, body })} className="pill-gold text-xs">Save edits</button>}
        <button onClick={() => onPatch(m.id, { approvalStatus: 'approved' })} className="pill-ghost text-xs">Approve</button>
        <button onClick={() => onPatch(m.id, { approvalStatus: 'sent' })} className="pill-ghost text-xs">Mark sent</button>
        <button onClick={() => onPatch(m.id, { responseStatus: 'replied' })} className="pill-ghost text-xs">Got reply</button>
      </div>
      <p className="font-mono text-[10px] text-canvas/40 mt-2">drafted by {m.model || 'AI'} · you must approve before sending</p>
    </div>
  );
}
