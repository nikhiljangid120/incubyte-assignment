import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { Event } from './entities/event.entity';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
  ) {}

  async create(dto: CreateEventDto): Promise<Event> {
    const normalizedCode = dto.eventCode.trim().toUpperCase();
    const existing = await this.eventRepository.findOne({
      where: { eventCode: normalizedCode },
    });

    if (existing) {
      throw new ConflictException(
        `Event with code "${normalizedCode}" already exists`,
      );
    }

    const event = this.eventRepository.create({
      ...dto,
      eventCode: normalizedCode,
      name: dto.name.trim(),
      venue: dto.venue.trim(),
      dateTime: new Date(dto.dateTime),
    });

    return this.eventRepository.save(event);
  }

  async findUpcoming(): Promise<Event[]> {
    return this.eventRepository
      .createQueryBuilder('event')
      .where('event.dateTime > :now', { now: new Date() })
      .orderBy('event.dateTime', 'ASC')
      .getMany();
  }

  async search(query: SearchEventsDto): Promise<Event[]> {
    const qb = this.eventRepository
      .createQueryBuilder('event')
      .where('event.dateTime > :now', { now: new Date() });

    if (query.name) {
      qb.andWhere('LOWER(event.name) LIKE :name', {
        name: `%${query.name.trim().toLowerCase()}%`,
      });
    }

    if (query.venue) {
      qb.andWhere('LOWER(event.venue) LIKE :venue', {
        venue: `%${query.venue.trim().toLowerCase()}%`,
      });
    }

    if (query.category) {
      qb.andWhere('event.category = :category', { category: query.category });
    }

    if (query.startDate) {
      qb.andWhere('event.dateTime >= :startDate', {
        startDate: new Date(query.startDate),
      });
    }

    if (query.endDate) {
      qb.andWhere('event.dateTime <= :endDate', {
        endDate: new Date(query.endDate),
      });
    }

    if (query.minPrice !== undefined) {
      qb.andWhere('event.ticketPrice >= :minPrice', {
        minPrice: query.minPrice,
      });
    }

    if (query.maxPrice !== undefined) {
      qb.andWhere('event.ticketPrice <= :maxPrice', {
        maxPrice: query.maxPrice,
      });
    }

    return qb.orderBy('event.dateTime', 'ASC').getMany();
  }

  async update(id: string, dto: UpdateEventDto): Promise<Event> {
    const event = await this.eventRepository.findOne({ where: { id } });
    if (!event) {
      throw new NotFoundException(`Event "${id}" not found`);
    }

    if (dto.eventCode) {
      const normalizedCode = dto.eventCode.trim().toUpperCase();
      if (normalizedCode !== event.eventCode) {
        const duplicate = await this.eventRepository.findOne({
          where: { eventCode: normalizedCode },
        });
        if (duplicate) {
          throw new ConflictException(
            `Event with code "${normalizedCode}" already exists`,
          );
        }
      }
      event.eventCode = normalizedCode;
    }

    if (dto.name !== undefined) event.name = dto.name.trim();
    if (dto.venue !== undefined) event.venue = dto.venue.trim();
    if (dto.category !== undefined) event.category = dto.category;
    if (dto.dateTime !== undefined) event.dateTime = new Date(dto.dateTime);
    if (dto.ticketPrice !== undefined) event.ticketPrice = dto.ticketPrice;
    if (dto.seatsAvailable !== undefined) {
      event.seatsAvailable = dto.seatsAvailable;
    }

    return this.eventRepository.save(event);
  }

  async remove(id: string): Promise<void> {
    const result = await this.eventRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`Event "${id}" not found`);
    }
  }
}
