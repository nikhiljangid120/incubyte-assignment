import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';

interface MyBookingsProps {
  bookings: BookingItem[];
  onCancel: (bookingId: string) => Promise<void>;
}

export function MyBookings({ bookings, onCancel }: MyBookingsProps) {
  if (bookings.length === 0) {
    return (
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-12 text-center">
        <Ticket className="w-10 h-10 text-slate-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-white">No bookings yet</h3>
        <p className="text-sm text-slate-400 mt-1">
          Explore upcoming events and reserve your seats.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {bookings.map((booking) => {
        const eventDate = booking.event?.dateTime
          ? new Date(booking.event.dateTime)
          : null;
        const canCancel =
          booking.status === 'confirmed' &&
          (!eventDate || eventDate > new Date());

        return (
          <div
            key={booking.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-indigo-400">
                    {booking.event?.eventCode ?? 'EVENT'}
                  </span>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {booking.event?.name ?? 'Event Booking'}
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-700/50 text-slate-400 border border-slate-700'
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              {booking.event && (
                <div className="mt-3 space-y-1.5 text-sm text-slate-400">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-500" />
                    <span>{booking.event.venue}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    <span>{new Date(booking.event.dateTime).toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400">
                  {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} • Booked{' '}
                  {new Date(booking.bookedAt).toLocaleDateString()}
                </p>
                <p className="text-base font-bold text-white">
                  ₹{Number(booking.totalPrice).toFixed(2)}
                </p>
              </div>

              {canCancel && (
                <button
                  type="button"
                  onClick={() => onCancel(booking.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-sm font-medium transition"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
