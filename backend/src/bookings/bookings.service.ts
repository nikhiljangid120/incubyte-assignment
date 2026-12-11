import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Event } from '../events/entities/event.entity';
import { Booking, BookingStatus } from './entities/booking.entity';

@Injectable()
export class BookingsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<Booking> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestException(
        'Ticket count must be a whole number of at least 1',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      // Lock the event row for the duration of the transaction to prevent concurrent overselling
      const event = await manager.findOne(Event, {
        where: { id: eventId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!event) {
        throw new NotFoundException(`Event "${eventId}" not found`);
      }

      if (new Date(event.dateTime) <= new Date()) {
        throw new BadRequestException('Cannot book tickets for a past event');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestException(
          `Only ${event.seatsAvailable} seat(s) available for this event`,
        );
      }

      event.seatsAvailable -= tickets;
      await manager.save(Event, event);

      // Snapshot ticketPrice at booking time so later admin price edits do not alter past receipts
      const totalPrice = Number((Number(event.ticketPrice) * tickets).toFixed(2));
      const booking = manager.create(Booking, {
        userId,
        eventId,
        tickets,
        totalPrice,
        status: BookingStatus.CONFIRMED,
      });

      return manager.save(Booking, booking);
    });
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestException(
        'Seats to add must be a whole number of at least 1',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      // Lock the event row for the duration of the transaction to prevent concurrent overselling
      const event = await manager.findOne(Event, {
        where: { id: eventId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!event) {
        throw new NotFoundException(`Event "${eventId}" not found`);
      }

      event.seatsAvailable += seats;
      return manager.save(Event, event);
    });
  }

  async findMyBookings(userId: string): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: { userId },
      relations: { event: true },
      order: { bookedAt: 'DESC' },
    });
  }

  async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
    return this.dataSource.transaction(async (manager) => {
      const booking = await manager.findOne(Booking, {
        where: { id: bookingId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!booking) {
        throw new NotFoundException(`Booking "${bookingId}" not found`);
      }

      if (booking.userId !== userId) {
        throw new ForbiddenException(
          'You are only allowed to cancel your own bookings',
        );
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new BadRequestException('Booking has already been cancelled');
      }

      const event = await manager.findOne(Event, {
        where: { id: booking.eventId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!event) {
        throw new NotFoundException(`Event "${booking.eventId}" not found`);
      }

      if (new Date(event.dateTime) <= new Date()) {
        throw new BadRequestException(
          'Cannot cancel booking after the event has started',
        );
      }

      event.seatsAvailable += booking.tickets;
      booking.status = BookingStatus.CANCELLED;

      await manager.save(Event, event);
      return manager.save(Booking, booking);
    });
  }
}
