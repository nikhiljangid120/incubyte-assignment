import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class BookTicketsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tickets: number;
}
