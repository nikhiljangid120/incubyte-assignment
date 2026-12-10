import { Injectable } from '@nestjs/common';
import { Booking } from './entities/booking.entity';
import { Event } from '../events/entities/event.entity';

@Injectable()
export class BookingsService {
  async bookTickets(
    _userId: string,
    _eventId: string,
    _tickets: number,
  ): Promise<Booking> {
    throw new Error('Not implemented');
  }

  async addSeats(_eventId: string, _seats: number): Promise<Event> {
    throw new Error('Not implemented');
  }

  async findMyBookings(_userId: string): Promise<Booking[]> {
    throw new Error('Not implemented');
  }

  async cancelBooking(_userId: string, _bookingId: string): Promise<Booking> {
    throw new Error('Not implemented');
  }
}
