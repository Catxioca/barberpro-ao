import type { AppointmentRecord, Barber, StorageMode } from './booking';

export type UserRole = 'dono' | 'barbeiro';

export type BlockReason = 'almoco' | 'folga';

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  barbershopId: string;
  barbershopSlug: string;
  barbershopName: string;
  barberId: string | null;
  barberName: string | null;
  mode: StorageMode;
  accessToken?: string;
}

export interface DashboardMetrics {
  revenueTodayKz: number;
  cutsToday: number;
  totalAppointmentsToday: number;
  pendingCount: number;
  totalClients: number;
}

export interface DashboardData {
  date: string;
  metrics: DashboardMetrics;
  appointments: AppointmentRecord[];
  barbers: Barber[];
  mode: StorageMode;
}

export interface BarberWithRevenue extends Barber {
  phone: string;
  photoUrl: string | null;
  active: boolean;
  revenueTodayKz: number;
  revenueMonthKz: number;
  cutsToday: number;
  cutsMonth: number;
}

export interface BarberBlock {
  id: string;
  barbershopId: string;
  barberId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  reason: BlockReason;
  notes?: string;
  createdAt: string;
}

export interface CashEntry {
  id: string;
  barbershopId: string;
  appointmentId: string | null;
  barberId: string | null;
  description: string;
  amountKz: number;
  entryDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface BarberAgendaData {
  date: string;
  barber: {
    id: string;
    name: string;
    specialty: string;
  };
  appointments: AppointmentRecord[];
  blocks: BarberBlock[];
  revenueTodayKz: number;
  completedToday: number;
  pendingToday: number;
  mode: StorageMode;
}
