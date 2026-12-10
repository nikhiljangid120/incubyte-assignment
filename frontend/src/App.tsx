import { useCallback, useEffect, useState } from 'react';
import { LogOut, Ticket } from 'lucide-react';
import { bookingsApi, eventsApi, type EventPayload } from './api/client';
import { AuthForm } from './components/AuthForm';
import { EventModal } from './components/EventModal';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookings } from './components/MyBookings';
import type {
  AuthResponse,
  AuthUser,
  BookingItem,
  EventItem,
  SearchFilters,
} from './types';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });
  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [eventsRes, bookingsRes] = await Promise.all([
        eventsApi.getUpcoming(),
        bookingsApi.getMyBookings(),
      ]);
      setEvents(eventsRes.data);
      setBookings(bookingsRes.data);
    } catch {
      showToast('err', 'Failed to load events or bookings');
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAuthSuccess = (data: AuthResponse) => {
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setEvents([]);
    setBookings([]);
  };

  const handleSearch = async (filters: SearchFilters) => {
    const hasFilter = Object.values(filters).some((v) => v && v !== '');
    const res = hasFilter
      ? await eventsApi.search(filters)
      : await eventsApi.getUpcoming();
    setEvents(res.data);
  };

  const handleBook = async (eventId: string, tickets: number) => {
    try {
      await bookingsApi.book(eventId, tickets);
      showToast('ok', `Booked ${tickets} ticket(s) successfully!`);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Booking failed';
      showToast('err', msg);
    }
  };

  const handleCancel = async (bookingId: string) => {
    try {
      await bookingsApi.cancel(bookingId);
      showToast('ok', 'Booking cancelled and seats restored');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Cancellation failed';
      showToast('err', msg);
    }
  };

  const handleSaveEvent = async (payload: EventPayload) => {
    if (editingEvent) {
      await eventsApi.update(editingEvent.id, payload);
      showToast('ok', 'Event updated');
    } else {
      await eventsApi.create(payload);
      showToast('ok', 'Event created');
    }
    await loadData();
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await eventsApi.remove(eventId);
      showToast('ok', 'Event deleted');
      await loadData();
    } catch {
      showToast('err', 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    try {
      await eventsApi.addSeats(eventId, seats);
      showToast('ok', `Added ${seats} seats`);
      await loadData();
    } catch {
      showToast('err', 'Failed to add seats');
    }
  };

  if (!user) {
    return <AuthForm onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl">
              <Ticket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-none">StagePass</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {user.name} ({user.role})
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                activeTab === 'events'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Upcoming Events
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                activeTab === 'bookings'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              My Bookings ({bookings.length})
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {toast && (
          <div
            className={`mb-6 px-4 py-3 rounded-xl border text-sm font-medium ${
              toast.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {toast.text}
          </div>
        )}

        {activeTab === 'events' ? (
          <EventsDashboard
            events={events}
            role={user.role}
            onSearch={handleSearch}
            onBook={handleBook}
            onCreateClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
            onEditClick={(event) => {
              setEditingEvent(event);
              setModalOpen(true);
            }}
            onDelete={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        ) : (
          <MyBookings bookings={bookings} onCancel={handleCancel} />
        )}
      </main>

      {modalOpen && (
        <EventModal
          initialEvent={editingEvent}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveEvent}
        />
      )}
    </div>
  );
}

export default App;
