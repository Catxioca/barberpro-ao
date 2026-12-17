export type StorageMode = 'supabase' | 'demo';

export interface Barbershop {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  address: string;
  phone: string;
  openingHour: number;
  closingHour: number;
  slotIntervalMinutes: number;
}

export interface BarberService {
  id: string;
  barbershopId: string;
  name: string;
  description: string;
  priceKz: number;
  durationMinutes: number;
  sortOrder: number;
  tag?: string;
}

export interface Barber {
  id: string;
  barbershopId: string;
  name: string;
  specialty: string;
  experienceYears: number;
  avatarInitials: string;
}

export interface BarbershopProfile {
  barbershop: Barbershop;
  services: BarberService[];
  barbers: Barber[];
  mode: StorageMode;
}

export interface CreateAppointmentInput {
  barbershopSlug: string;
  serviceId: string;
  barberId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  customerName: string;
  customerPhone: string;
  notes?: string;
}

export interface AppointmentRecord {
  id: string;
  referenceCode: string;
  barbershopSlug: string;
  barbershopName: string;
  serviceId: string;
  serviceName: string;
  priceKz: number;
  barberId: string;
  barberName: string;
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  status: 'confirmada' | 'concluida' | 'cancelada';
  notes?: string;
  createdAt: string;
  mode: StorageMode;
}

export interface AvailabilityResponse {
  barbershopSlug: string;
  barberId: string;
  date: string;
  bookedSlots: string[];
  mode: StorageMode;
}
