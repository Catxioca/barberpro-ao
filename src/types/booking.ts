export type StorageMode = 'supabase' | 'demo';

export type AppointmentStatus = 'pendente' | 'confirmada' | 'concluida' | 'cancelada';

export type PaymentMethod = 'dinheiro' | 'multicaixa_express' | 'tpa';

export type PaymentStatus = 'pendente' | 'pago' | 'pago_no_local';

export type PaymentChannel = 'online' | 'local';

export interface Barbershop {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  address: string;
  city: string;
  neighborhood: string;
  phone: string;
  whatsapp: string;
  logoUrl: string | null;
  openingHour: number;
  closingHour: number;
  workingDays: number[]; // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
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
  active?: boolean;
  tag?: string;
}

export interface Barber {
  id: string;
  barbershopId: string;
  name: string;
  specialty: string;
  experienceYears: number;
  avatarInitials: string;
  phone?: string;
  photoUrl?: string | null;
  email?: string | null;
  active?: boolean;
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
  paymentChoice?: 'local' | 'multicaixa_express';
  paymentReference?: string;
  paymentApprovedOnline?: boolean;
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
  status: AppointmentStatus;
  paymentMethod?: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  paymentChannel: PaymentChannel;
  paymentReference?: string | null;
  notes?: string;
  createdAt: string;
  completedAt?: string | null;
  mode: StorageMode;
}

export interface AvailabilityResponse {
  barbershopSlug: string;
  barberId: string;
  date: string;
  bookedSlots: string[];
  mode: StorageMode;
}
