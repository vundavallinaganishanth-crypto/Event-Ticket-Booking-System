import { money, when, hasStarted } from '../format.js';

const TONE = {
  concert: 'bg-violet text-white',
  conference: 'bg-ink text-white',
  sports: 'bg-lime text-ink',
  theatre: 'bg-coral text-white',
  other: 'bg-ink/10 text-ink',
};

/** One event rendered as a ticket: details on the left, price + action on the stub. */
export default function EventTicket({ event, onBook }) {
  const started = hasStarted(event.date);
  const soldOut = event.seatsAvailable === 0;
  const label = started ? 'Started' : soldOut ? 'Sold out' : 'Book tickets';
  return (
    <article className="ticket flex" style={{ '--cut-x': 'calc(100% - 8.5rem)' }}>
      <div className="flex-1 p-5">
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${TONE[event.category]}`}>
          {event.category}
        </span>
        <h3 className="mt-2 text-xl font-extrabold leading-snug">{event.name}</h3>
        <p className="mt-1 text-sm text-ink/70">{event.venue}</p>
        <p className="mt-3 text-sm font-medium">{when(event.date)}</p>
        <p className="mt-1 text-xs text-ink/50">Code {event.code}</p>
      </div>
      <div className="flex w-34 shrink-0 flex-col items-center justify-center gap-2 border-l-2 border-dashed border-ink/15 p-3 text-center" style={{ width: '8.5rem' }}>
        <p className="font-display text-2xl font-extrabold">{money(event.price)}</p>
        <p className={`text-xs font-bold ${event.seatsAvailable <= 5 && !soldOut ? 'text-coral' : 'text-ink/60'}`}>
          {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
        </p>
        <button className="btn-primary w-full !px-2" disabled={started || soldOut} onClick={() => onBook(event)}>
          {label}
        </button>
      </div>
    </article>
  );
}
