import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum EventCategory {
  CONCERT = 'concert',
  CONFERENCE = 'conference',
  SPORTS = 'sports',
  THEATRE = 'theatre',
  OTHER = 'other',
}

const numericTransformer = {
  to: (value: number) => value,
  from: (value: string | number) =>
    typeof value === 'string' ? parseFloat(value) : value,
};

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 64 })
  eventCode: string;

  @Column({ length: 180 })
  name: string;

  @Column({ length: 180 })
  venue: string;

  @Column({ type: 'enum', enum: EventCategory, default: EventCategory.OTHER })
  category: EventCategory;

  @Column({ type: 'timestamptz' })
  dateTime: Date;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: numericTransformer,
  })
  ticketPrice: number;

  @Column({ type: 'int' })
  seatsAvailable: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
