import axios from 'axios';
import type {
  AuthResponse,
  BookingItem,
  EventCategory,
  EventItem,
  SearchFilters,
  UserRole,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
  }) => apiClient.post<AuthResponse>('/auth/register', payload),

  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload),
};

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export const eventsApi = {
  getUpcoming: () => apiClient.get<EventItem[]>('/events'),

  search: (filters: SearchFilters) => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined),
    );
    return apiClient.get<EventItem[]>('/events/search', { params });
  },

  create: (payload: EventPayload) => apiClient.post<EventItem>('/events', payload),

  update: (id: string, payload: Partial<EventPayload>) =>
    apiClient.put<EventItem>(`/events/${id}`, payload),

  remove: (id: string) => apiClient.delete(`/events/${id}`),

  addSeats: (id: string, seats: number) =>
    apiClient.post<EventItem>(`/events/${id}/add-seats`, { seats }),
};

export const bookingsApi = {
  book: (eventId: string, tickets: number) =>
    apiClient.post<BookingItem>(`/events/${eventId}/book`, { tickets }),

  getMyBookings: () => apiClient.get<BookingItem[]>('/bookings/me'),

  cancel: (bookingId: string) =>
    apiClient.post<BookingItem>(`/bookings/${bookingId}/cancel`),
};
