import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES } from '../format.js';
import EventTicket from '../components/EventTicket.jsx';
import BookModal from '../components/BookModal.jsx';

const EMPTY = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export default function EventsPage() {
  const [filters, setFilters] = useState(EMPTY);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');

  const load = useCallback(async (f) => {
    try {
      setError('');
      const params = { ...f, from: f.from && new Date(f.from).toISOString(), to: f.to && new Date(f.to + 'T23:59:59').toISOString() };
      setEvents(await api('/events/search', { params }));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Re-run the search shortly after the filters change
  useEffect(() => {
    const t = setTimeout(() => load(filters), 300);
    return () => clearTimeout(t);
  }, [filters, load]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <>
      <h1 className="text-3xl font-extrabold sm:text-4xl">Upcoming events</h1>

      <section aria-label="Search and filter" className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="col-span-2 md:col-span-1"><label className="label" htmlFor="f-name">Event name</label>
          <input id="f-name" className="field" placeholder="Jazz, summit…" value={filters.name} onChange={set('name')} /></div>
        <div className="col-span-2 md:col-span-1"><label className="label" htmlFor="f-venue">Venue</label>
          <input id="f-venue" className="field" placeholder="Arena, Mumbai…" value={filters.venue} onChange={set('venue')} /></div>
        <div><label className="label" htmlFor="f-cat">Category</label>
          <select id="f-cat" className="field capitalize" value={filters.category} onChange={set('category')}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="f-min">Min ₹</label>
            <input id="f-min" type="number" min="0" className="field" value={filters.minPrice} onChange={set('minPrice')} /></div>
          <div><label className="label" htmlFor="f-max">Max ₹</label>
            <input id="f-max" type="number" min="0" className="field" value={filters.maxPrice} onChange={set('maxPrice')} /></div>
        </div>
        <div><label className="label" htmlFor="f-from">From</label>
          <input id="f-from" type="date" className="field" value={filters.from} onChange={set('from')} /></div>
        <div><label className="label" htmlFor="f-to">To</label>
          <input id="f-to" type="date" className="field" value={filters.to} onChange={set('to')} /></div>
        <div className="col-span-2 flex items-end">
          <button className="btn-ghost w-full md:w-auto" onClick={() => setFilters(EMPTY)}>Clear filters</button>
        </div>
      </section>

      {toast && <p role="status" className="mt-4 rounded-lg bg-lime px-4 py-2 text-sm font-bold">{toast}</p>}
      {error && <p role="alert" className="mt-4 text-coral">{error}</p>}
      {events === null && !error && <p className="mt-6 text-ink/60">Loading events…</p>}
      {events?.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink/70">
          No events match these filters. Try widening the price or date range.
        </p>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {events?.map((ev) => <EventTicket key={ev._id} event={ev} onBook={setSelected} />)}
      </div>

      {selected && (
        <BookModal
          event={selected}
          onClose={() => setSelected(null)}
          onBooked={(msg) => { setSelected(null); setToast(msg); load(filters); }}
        />
      )}
    </>
  );
}
