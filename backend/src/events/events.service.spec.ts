import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { vi, type Mock } from 'vitest';
import { Event, EventCategory } from './entities/event.entity';
import { EventsService } from './events.service';

describe('EventsService', () => {
  let service: EventsService;
  let mockQueryBuilder: {
    where: Mock;
    andWhere: Mock;
    orderBy: Mock;
    getMany: Mock;
  };
  let mockEventRepo: {
    findOne: Mock;
    create: Mock;
    save: Mock;
    delete: Mock;
    createQueryBuilder: Mock;
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue([]),
    };

    mockEventRepo = {
      findOne: vi.fn(),
      create: vi.fn((data) => ({ id: 'evt-1', ...data })),
      save: vi.fn(async (event) => event),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: vi.fn(() => mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useValue: mockEventRepo },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  describe('create', () => {
    it('creates an event when eventCode is unique', async () => {
      mockEventRepo.findOne.mockResolvedValue(null);

      const created = await service.create({
        eventCode: 'CONF-2027',
        name: 'Craft Conf',
        venue: 'Ahmedabad',
        category: EventCategory.CONFERENCE,
        dateTime: '2027-01-15T10:00:00.000Z',
        ticketPrice: 499,
        seatsAvailable: 120,
      });

      expect(created.eventCode).toBe('CONF-2027');
      expect(mockEventRepo.save).toHaveBeenCalled();
    });

    it('rejects duplicate eventCode with ConflictException', async () => {
      mockEventRepo.findOne.mockResolvedValue({
        id: 'existing-evt',
        eventCode: 'CONF-2027',
      });

      await expect(
        service.create({
          eventCode: 'CONF-2027',
          name: 'Duplicate Conf',
          venue: 'Pune',
          category: EventCategory.CONFERENCE,
          dateTime: '2027-02-10T10:00:00.000Z',
          ticketPrice: 299,
          seatsAvailable: 50,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findUpcoming', () => {
    it('queries upcoming events ordered by dateTime ASC', async () => {
      const sample = [{ id: 'evt-1', name: 'Rock Night' }];
      mockQueryBuilder.getMany.mockResolvedValue(sample);

      const result = await service.findUpcoming();

      expect(mockQueryBuilder.where).toHaveBeenCalled();
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'event.dateTime',
        'ASC',
      );
      expect(result).toEqual(sample);
    });
  });

  describe('search', () => {
    it('applies name, venue, category, date range, and price range filters', async () => {
      await service.search({
        name: 'Craft',
        venue: 'Ahmedabad',
        category: EventCategory.CONFERENCE,
        startDate: '2027-01-01T00:00:00.000Z',
        endDate: '2027-01-31T23:59:59.000Z',
        minPrice: 100,
        maxPrice: 1000,
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(7);
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('throws NotFoundException when event does not exist', async () => {
      mockEventRepo.findOne.mockResolvedValue(null);

      await expect(
        service.update('missing-id', { name: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects updating eventCode to a code already used by another event', async () => {
      mockEventRepo.findOne
        .mockResolvedValueOnce({ id: 'evt-1', eventCode: 'OLD-1' })
        .mockResolvedValueOnce({ id: 'evt-2', eventCode: 'TAKEN-2' });

      await expect(
        service.update('evt-1', { eventCode: 'TAKEN-2' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when nothing is deleted', async () => {
      mockEventRepo.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
