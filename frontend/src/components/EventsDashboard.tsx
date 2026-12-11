import { useState, type FormEvent } from 'react';
import {
  Calendar,
  Edit3,
  MapPin,
  Plus,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import type { EventCategory, EventItem, SearchFilters, UserRole } from '../types';

interface EventsDashboardProps {
  events: EventItem[];
  role: UserRole;
  onSearch: (filters: SearchFilters) => Promise<void>;
  onBook: (eventId: string, tickets: number) => Promise<void>;
  onCreateClick: () => void;
  onEditClick: (event: EventItem) => void;
  onDelete: (eventId: string) => Promise<void>;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
}

export function EventsDashboard({
  events,
  role,
  onSearch,
  onBook,
  onCreateClick,
  onEditClick,
  onDelete,
  onAddSeats,
}: EventsDashboardProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    name: '',
    venue: '',
    category: '',
    minPrice: '',
    maxPrice: '',
  });
  const [ticketCounts, setTicketCounts] = useState<Record<string, number>>({});
  const [seatInputs, setSeatInputs] = useState<Record<string, number>>({});

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSearch(filters);
  };

  const handleReset = async () => {
    const empty: SearchFilters = {
      name: '',
      venue: '',
      category: '',
      minPrice: '',
      maxPrice: '',
    };
    setFilters(empty);
    await onSearch(empty);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearchSubmit}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <input
          type="text"
          value={filters.name ?? ''}
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          placeholder="Search event name..."
          className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
        />
        <input
          type="text"
          value={filters.venue ?? ''}
          onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
          placeholder="Venue..."
          className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
        />
        <select
          value={filters.category ?? ''}
          onChange={(e) =>
            setFilters({
              ...filters,
              category: e.target.value as EventCategory | '',
            })
          }
          className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
        >
          <option value="">All Categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
          <option value="other">Other</option>
        </select>
        <input
          type="number"
          min={0}
          value={filters.minPrice ?? ''}
          onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
          placeholder="Min ₹"
          className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
        />
        <input
          type="number"
          min={0}
          value={filters.maxPrice ?? ''}
          onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
          placeholder="Max ₹"
          className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium"
          >
            <Search className="w-4 h-4" />
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl text-sm"
          >
            Reset
          </button>
        </div>
      </form>

      {role === 'admin' && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold shadow-lg"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-12 text-center">
          <p className="text-slate-300 font-medium">No upcoming events found.</p>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing your filters{role === 'admin' ? ' or create a new event' : ''}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => {
            // Mirror backend booking guards in the UI so users cannot submit invalid orders
            const isPast = new Date(event.dateTime) <= new Date();
            const isSoldOut = event.seatsAvailable <= 0;
            const disabled = isPast || isSoldOut;
            const qty = ticketCounts[event.id] ?? 1;
            const extraSeats = seatInputs[event.id] ?? 10;

            return (
              <div
                key={event.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono text-indigo-400">
                      {event.eventCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium capitalize bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {event.category}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white leading-snug">
                    {event.name}
                  </h3>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-400">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{event.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{new Date(event.dateTime).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-white">
                      ₹{Number(event.ticketPrice).toFixed(2)}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isSoldOut ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {isSoldOut
                        ? 'Sold Out'
                        : `${event.seatsAvailable} seats left`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      aria-label={`Tickets for ${event.name}`}
                      min={1}
                      max={Math.max(1, event.seatsAvailable)}
                      disabled={disabled}
                      value={qty}
                      onChange={(e) =>
                        setTicketCounts({
                          ...ticketCounts,
                          [event.id]: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-20 px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white disabled:opacity-40"
                    />
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onBook(event.id, qty)}
                      className="flex-1 py-2 px-4 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white transition"
                    >
                      {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book'}
                    </button>
                  </div>

                  {role === 'admin' && (
                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          value={extraSeats}
                          onChange={(e) =>
                            setSeatInputs({
                              ...seatInputs,
                              [event.id]: Math.max(1, Number(e.target.value)),
                            })
                          }
                          className="w-16 px-2 py-1 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => onAddSeats(event.id, extraSeats)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Seats
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditClick(event)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          title="Edit event"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(event.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                          title="Delete event"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
