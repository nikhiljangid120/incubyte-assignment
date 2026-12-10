import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { vi, type Mock } from 'vitest';
import { Event } from '../events/entities/event.entity';
import { BookingsService } from './bookings.service';
import { Booking, BookingStatus } from './entities/booking.entity';

describe('BookingsService', () => {
  let service: BookingsService;
  let mockManager: {
    findOne: Mock;
    create: Mock;
    save: Mock;
  };
  let mockDataSource: {
    transaction: Mock;
  };
  let mockBookingRepo: {
    find: Mock;
  };

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    mockManager = {
      findOne: vi.fn(),
      create: vi.fn((_entity, data) => ({ id: 'booking-1', ...data })),
      save: vi.fn(async (_entity, data) => data),
    };

    mockDataSource = {
      transaction: vi.fn(async (cb) => cb(mockManager)),
    };

    mockBookingRepo = {
      find: vi.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: DataSource, useValue: mockDataSource },
        { provide: getRepositoryToken(Booking), useValue: mockBookingRepo },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
  });

  describe('bookTickets', () => {
    it('books tickets atomically, computes totalPrice, and decrements seatsAvailable', async () => {
      const event = {
        id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 250.5,
        seatsAvailable: 10,
      };
      mockManager.findOne.mockResolvedValue(event);

      const booking = await service.bookTickets('user-1', 'evt-1', 3);

      expect(event.seatsAvailable).toBe(7);
      expect(booking.tickets).toBe(3);
      expect(booking.totalPrice).toBe(751.5);
      expect(booking.status).toBe(BookingStatus.CONFIRMED);
      expect(mockManager.save).toHaveBeenCalledTimes(2);
    });

    it('rejects non-positive or non-integer ticket counts without changing seats', async () => {
      await expect(service.bookTickets('user-1', 'evt-1', 0)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.bookTickets('user-1', 'evt-1', 1.5)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('throws NotFoundException if event does not exist', async () => {
      mockManager.findOne.mockResolvedValue(null);

      await expect(
        service.bookTickets('user-1', 'missing-evt', 2),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects booking for an event that has already passed', async () => {
      mockManager.findOne.mockResolvedValue({
        id: 'evt-past',
        dateTime: pastDate,
        ticketPrice: 100,
        seatsAvailable: 20,
      });

      await expect(
        service.bookTickets('user-1', 'evt-past', 2),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects booking when requested tickets exceed seatsAvailable', async () => {
      const event = {
        id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 100,
        seatsAvailable: 2,
      };
      mockManager.findOne.mockResolvedValue(event);

      await expect(service.bookTickets('user-1', 'evt-1', 3)).rejects.toThrow(
        BadRequestException,
      );
      expect(event.seatsAvailable).toBe(2);
    });
  });

  describe('addSeats', () => {
    it('adds seats to an existing event atomically', async () => {
      const event = { id: 'evt-1', seatsAvailable: 10 };
      mockManager.findOne.mockResolvedValue(event);

      const updated = await service.addSeats('evt-1', 50);

      expect(updated.seatsAvailable).toBe(60);
      expect(mockManager.save).toHaveBeenCalledWith(Event, event);
    });

    it('rejects adding fewer than 1 seat', async () => {
      await expect(service.addSeats('evt-1', 0)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('cancelBooking', () => {
    it('cancels booking, returns tickets to event, and saves both', async () => {
      const event = { id: 'evt-1', dateTime: futureDate, seatsAvailable: 5 };
      const booking = {
        id: 'booking-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 3,
        status: BookingStatus.CONFIRMED,
      };
      mockManager.findOne
        .mockResolvedValueOnce(booking)
        .mockResolvedValueOnce(event);

      const result = await service.cancelBooking('user-1', 'booking-1');

      expect(result.status).toBe(BookingStatus.CANCELLED);
      expect(event.seatsAvailable).toBe(8);
    });

    it('throws ForbiddenException when another user tries to cancel', async () => {
      mockManager.findOne.mockResolvedValueOnce({
        id: 'booking-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        status: BookingStatus.CONFIRMED,
      });

      await expect(
        service.cancelBooking('other-user', 'booking-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects cancelling an already cancelled booking', async () => {
      mockManager.findOne.mockResolvedValueOnce({
        id: 'booking-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        status: BookingStatus.CANCELLED,
      });

      await expect(
        service.cancelBooking('user-1', 'booking-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects cancelling after the event has started', async () => {
      mockManager.findOne
        .mockResolvedValueOnce({
          id: 'booking-1',
          userId: 'user-1',
          eventId: 'evt-1',
          tickets: 2,
          status: BookingStatus.CONFIRMED,
        })
        .mockResolvedValueOnce({
          id: 'evt-1',
          dateTime: pastDate,
          seatsAvailable: 5,
        });

      await expect(
        service.cancelBooking('user-1', 'booking-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
