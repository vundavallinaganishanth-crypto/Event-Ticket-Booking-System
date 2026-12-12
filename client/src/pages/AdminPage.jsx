import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES, money, when, toLocalInput } from '../format.js';

const BLANK = { code: '', name: '', venue: '', category: 'concert', date: '', price: '', seatsAvailable: '' };

export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => api('/events').then(setEvents).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const reset = () => { setForm(BLANK); setEditingId(null); };

  async function save(e) {
    e.preventDefault();
    setError(''); setNotice('');
    const body = {
      ...form,
      date: new Date(form.date).toISOString(),
      price: Number(form.price),
      seatsAvailable: Number(form.seatsAvailable),
    };
    try {
      await api(editingId ? `/events/${editingId}` : '/events', { method: editingId ? 'PUT' : 'POST', body });
      setNotice(editingId ? 'Event updated' : 'Event added');
      reset(); load();
    } catch (err) { setError(err.message); }
  }

  function edit(ev) {
    setEditingId(ev._id);
    setForm({ ...ev, date: toLocalInput(ev.date) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(ev) {
    if (!window.confirm(`Delete "${ev.name}"? This cannot be undone.`)) return;
    try { await api(`/events/${ev._id}`, { method: 'DELETE' }); setNotice('Event deleted'); load(); }
    catch (err) { setError(err.message); }
  }

  async function addSeats(ev) {
    const input = window.prompt(`How many seats should be added to "${ev.name}"?`, '10');
    if (input === null) return;
    try {
      await api(`/events/${ev._id}/add-seats`, { method: 'POST', body: { seats: Number(input) } });
      setNotice('Seats added'); load();
    } catch (err) { setError(err.message); }
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold sm:text-4xl">Manage events</h1>

      <form onSubmit={save} className="mt-5 grid gap-3 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4" aria-label="Event form">
        <h2 className="text-lg font-extrabold sm:col-span-2 lg:col-span-4">{editingId ? 'Edit event' : 'Add an event'}</h2>
        <div><label className="label" htmlFor="a-code">Event code</label>
          <input id="a-code" className="field" required value={form.code} onChange={set('code')} /></div>
        <div className="lg:col-span-2"><label className="label" htmlFor="a-name">Name</label>
          <input id="a-name" className="field" required value={form.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="a-cat">Category</label>
          <select id="a-cat" className="field capitalize" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select></div>
        <div className="lg:col-span-2"><label className="label" htmlFor="a-venue">Venue</label>
          <input id="a-venue" className="field" required value={form.venue} onChange={set('venue')} /></div>
        <div><label className="label" htmlFor="a-date">Date and time</label>
          <input id="a-date" type="datetime-local" className="field" required value={form.date} onChange={set('date')} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="a-price">Price ₹</label>
            <input id="a-price" type="number" min="0" className="field" required value={form.price} onChange={set('price')} /></div>
          <div><label className="label" htmlFor="a-seats">Seats</label>
            <input id="a-seats" type="number" min="0" step="1" className="field" required value={form.seatsAvailable} onChange={set('seatsAvailable')} /></div>
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <button className="btn-primary">{editingId ? 'Save changes' : 'Add event'}</button>
          {editingId && <button type="button" className="btn-ghost" onClick={reset}>Cancel editing</button>}
        </div>
      </form>

      {notice && <p role="status" className="mt-4 rounded-lg bg-lime px-4 py-2 text-sm font-bold">{notice}</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-coral/10 px-4 py-2 text-sm font-medium text-coral">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-ink/10 text-ink/60">
            <tr><th className="p-3">Event</th><th className="p-3">When</th><th className="p-3">Price</th><th className="p-3">Seats</th><th className="p-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev._id} className="border-b border-ink/5 last:border-0">
                <td className="p-3"><p className="font-bold">{ev.name}</p><p className="text-xs text-ink/60">{ev.code} · {ev.venue}</p></td>
                <td className="p-3">{when(ev.date)}</td>
                <td className="p-3">{money(ev.price)}</td>
                <td className="p-3">{ev.seatsAvailable}</td>
                <td className="flex flex-wrap justify-end gap-2 p-3">
                  <button className="btn-ghost !py-1" onClick={() => addSeats(ev)}>Add seats</button>
                  <button className="btn-ghost !py-1" onClick={() => edit(ev)}>Edit</button>
                  <button className="btn-danger !py-1" onClick={() => remove(ev)}>Delete</button>
                </td>
              </tr>
            ))}
            {events.length === 0 && <tr><td className="p-6 text-center text-ink/60" colSpan="5">No upcoming events yet. Add the first one above.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
