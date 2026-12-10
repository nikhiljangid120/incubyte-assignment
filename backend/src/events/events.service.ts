import { Injectable } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { SearchEventsDto } from './dto/search-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { Event } from './entities/event.entity';

@Injectable()
export class EventsService {
  async create(_dto: CreateEventDto): Promise<Event> {
    throw new Error('Not implemented');
  }

  async findUpcoming(): Promise<Event[]> {
    throw new Error('Not implemented');
  }

  async search(_query: SearchEventsDto): Promise<Event[]> {
    throw new Error('Not implemented');
  }

  async update(_id: string, _dto: UpdateEventDto): Promise<Event> {
    throw new Error('Not implemented');
  }

  async remove(_id: string): Promise<void> {
    throw new Error('Not implemented');
  }
}
