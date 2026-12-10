import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../auth/entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { BookingsService } from './bookings.service';
import { AddSeatsDto } from './dto/add-seats.dto';
import { BookTicketsDto } from './dto/book-tickets.dto';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:id/book')
  bookTickets(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() dto: BookTicketsDto,
  ) {
    return this.bookingsService.bookTickets(user.userId, eventId, dto.tickets);
  }

  @Post('events/:id/add-seats')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  addSeats(
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() dto: AddSeatsDto,
  ) {
    return this.bookingsService.addSeats(eventId, dto.seats);
  }

  @Get('bookings/me')
  findMyBookings(@CurrentUser() user: AuthenticatedUser) {
    return this.bookingsService.findMyBookings(user.userId);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancelBooking(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) bookingId: string,
  ) {
    return this.bookingsService.cancelBooking(user.userId, bookingId);
  }
}
