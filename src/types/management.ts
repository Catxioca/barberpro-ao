import type {
  AppointmentRecord,
  Barber,
  PaymentChannel,
  PaymentMethod,
  StorageMode,
} from './booking';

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
  inactiveClientsCount: number;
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
  barberName?: string;
  customerName?: string;
  serviceName?: string;
  description: string;
  amountKz: number;
  paymentMethod: PaymentMethod;
  paymentChannel: PaymentChannel;
  entryDate: string; // YYYY-MM-DD
  entryTime?: string;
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

// Fase 3: Clientes, Caixa e Relatórios
export interface ClientSummary {
  id: string; // telefone normalizado só dígitos
  name: string;
  phone: string;
  lastVisitDate: string; // YYYY-MM-DD
  daysSinceLastVisit: number;
  isInactive: boolean; // > 21 dias (3 semanas) sem cortar
  totalCuts: number;
  totalSpentKz: number;
  appointments: AppointmentRecord[];
}

export interface ClientsListData {
  clients: ClientSummary[];
  totalClients: number;
  inactiveClientsCount: number;
  mode: StorageMode;
}

export interface CashByPaymentMethod {
  method: PaymentMethod;
  label: string;
  totalKz: number;
  count: number;
}

export interface CashByBarber {
  barberId: string;
  barberName: string;
  totalKz: number;
  count: number;
  dinheiroKz: number;
  multicaixaExpressKz: number;
  tpaKz: number;
}

export interface CashClosingData {
  date: string;
  totalRevenueKz: number;
  totalPayments: number;
  onlineRevenueKz: number;
  onlinePaymentsCount: number;
  localRevenueKz: number;
  localPaymentsCount: number;
  byPaymentMethod: CashByPaymentMethod[];
  byBarber: CashByBarber[];
  payments: CashEntry[];
  mode: StorageMode;
}

export interface DailyRevenuePoint {
  date: string; // YYYY-MM-DD
  shortLabel: string; // ex: "12/12"
  totalKz: number;
  count: number;
}

export interface TopBarberReport {
  barberId: string;
  barberName: string;
  specialty: string;
  totalKz: number;
  cutsCount: number;
}

export interface TopServiceReport {
  serviceId: string;
  serviceName: string;
  count: number;
  totalKz: number;
}

export interface ReportsData {
  generatedDate: string;
  barbershopName: string;
  revenueLast7DaysKz: number;
  revenueLast30DaysKz: number;
  last7Days: DailyRevenuePoint[];
  last30Days: DailyRevenuePoint[];
  topBarbersMonth: TopBarberReport[];
  topServices: TopServiceReport[];
  todaySummary: {
    totalRevenueKz: number;
    totalPayments: number;
    dinheiroKz: number;
    multicaixaExpressKz: number;
    tpaKz: number;
    byBarber: CashByBarber[];
  };
  whatsappReportText: string;
  mode: StorageMode;
}

// Fase 4: Lembretes WhatsApp
export interface ReminderItem {
  appointmentId: string;
  referenceCode: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  barberName: string;
  barbershopName: string;
  priceKz: number;
  date: string;
  time: string;
  status: AppointmentRecord['status'];
  paymentStatus: AppointmentRecord['paymentStatus'];
  paymentChannel: PaymentChannel;
  whatsappMessage: string;
  whatsappUrl: string;
}

export interface RemindersData {
  date: string;
  barbershopName: string;
  reminders: ReminderItem[];
  mode: StorageMode;
}
