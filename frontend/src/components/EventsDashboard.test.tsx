import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '../types';
import { EventsDashboard } from './EventsDashboard';

describe('EventsDashboard', () => {
  const futureIso = new Date(Date.now() + 86400000).toISOString();
  const pastIso = new Date(Date.now() - 86400000).toISOString();

  const sampleEvents: EventItem[] = [
    {
      id: 'evt-open',
      eventCode: 'CONF-1',
      name: 'Open Conference',
      venue: 'Ahmedabad',
      category: 'conference',
      dateTime: futureIso,
      ticketPrice: 500,
      seatsAvailable: 25,
    },
    {
      id: 'evt-soldout',
      eventCode: 'CONC-2',
      name: 'Sold Out Concert',
      venue: 'Mumbai',
      category: 'concert',
      dateTime: futureIso,
      ticketPrice: 900,
      seatsAvailable: 0,
    },
    {
      id: 'evt-past',
      eventCode: 'SPRT-3',
      name: 'Past Match',
      venue: 'Pune',
      category: 'sports',
      dateTime: pastIso,
      ticketPrice: 300,
      seatsAvailable: 10,
    },
  ];

  it('disables Book button for sold out and past events and allows booking available ones', async () => {
    const onBook = vi.fn().mockResolvedValue(undefined);

    render(
      <EventsDashboard
        events={sampleEvents}
        role="user"
        onSearch={vi.fn().mockResolvedValue(undefined)}
        onBook={onBook}
        onCreateClick={vi.fn()}
        onEditClick={vi.fn()}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onAddSeats={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    const bookBtn = screen.getByRole('button', { name: 'Book' });
    const soldOutBtn = screen.getByRole('button', { name: 'Sold Out' });
    const pastBtn = screen.getByRole('button', { name: 'Event Started' });

    expect(bookBtn).toBeEnabled();
    expect(soldOutBtn).toBeDisabled();
    expect(pastBtn).toBeDisabled();

    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith('evt-open', 1);
  });
});
