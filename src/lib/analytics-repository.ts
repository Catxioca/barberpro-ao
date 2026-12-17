import { readDemoSnapshot } from './demo-state';
import { formatDatePtAo, formatKz, getLuandaNow, isValidIsoDate } from './format';
import { getAuthenticatedSupabaseClient } from './supabase';
import type {
  AppointmentRecord,
  AppointmentStatus,
  PaymentChannel,
  PaymentMethod,
  PaymentStatus,
} from '@/types/booking';
import type {
  AuthSession,
  CashByBarber,
  CashByPaymentMethod,
  CashClosingData,
  CashEntry,
  ClientsListData,
  ClientSummary,
  DailyRevenuePoint,
  ReminderItem,
  RemindersData,
  ReportsData,
  TopBarberReport,
  TopServiceReport,
} from '@/types/management';

export const INACTIVE_DAYS_THRESHOLD = 21; // 3 semanas

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  multicaixa_express: 'Multicaixa Express',
  tpa: 'TPA',
};

export function normalizePaymentMethod(raw?: string | null): PaymentMethod {
  if (raw === 'multicaixa_express' || raw === 'tpa' || raw === 'dinheiro') {
    return raw;
  }
  return 'dinheiro';
}

function daysBetweenIso(earlierIso: string, laterIso: string): number {
  const [y1, m1, d1] = earlierIso.split('-').map(Number);
  const [y2, m2, d2] = laterIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.floor((t2 - t1) / (24 * 60 * 60 * 1000));
}

function shiftIsoDate(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1, d) + deltaDays * 24 * 60 * 60 * 1000);
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(
    target.getUTCDate()
  ).padStart(2, '0')}`;
}

function shortDateLabel(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${day}/${month}`;
}

export function buildClientsFromAppointments(
  appointments: AppointmentRecord[],
  todayIso: string
): ClientSummary[] {
  const grouped = new Map<string, AppointmentRecord[]>();

  for (const appt of appointments) {
    const phoneDigits = (appt.customerPhone ?? '').replace(/\D/g, '');
    const key = phoneDigits || appt.customerName.trim().toLowerCase();
    if (!key) continue;
    const list = grouped.get(key) ?? [];
    list.push(appt);
    grouped.set(key, list);
  }

  const summaries: ClientSummary[] = [];

  grouped.forEach((list, id) => {
    const sortedDesc = [...list].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.time.localeCompare(a.time);
    });

    const latest = sortedDesc[0];
    const completed = sortedDesc.filter((a) => a.status === 'concluida');
    const nonCancelled = sortedDesc.filter((a) => a.status !== 'cancelada');

    const hasUpcoming = nonCancelled.some((a) => a.date >= todayIso && a.status !== 'concluida');
    const lastCompletedDate = completed[0]?.date ?? nonCancelled[0]?.date ?? latest.date;
    const daysSinceLastVisit = Math.max(0, daysBetweenIso(lastCompletedDate, todayIso));
    const isInactive = !hasUpcoming && daysSinceLastVisit > INACTIVE_DAYS_THRESHOLD;

    summaries.push({
      id,
      name: latest.customerName,
      phone: latest.customerPhone,
      lastVisitDate: lastCompletedDate,
      daysSinceLastVisit,
      isInactive,
      totalCuts: completed.length,
      totalSpentKz: completed.reduce((sum, item) => sum + item.priceKz, 0),
      appointments: sortedDesc,
    });
  });

  return summaries.sort((a, b) => b.lastVisitDate.localeCompare(a.lastVisitDate));
}

async function fetchAllAppointmentsAndLookups(session: AuthSession): Promise<{
  appointments: AppointmentRecord[];
  cashEntries: CashEntry[];
  barbers: { id: string; name: string; specialty: string }[];
  services: { id: string; name: string }[];
}> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const [
      { data: apptsRows },
      { data: cashRows },
      { data: barbersRows },
      { data: servicesRows },
    ] = await Promise.all([
      supabase
        .from('appointments')
        .select('*')
        .eq('barbershop_id', session.barbershopId)
        .order('appointment_date', { ascending: false }),
      supabase
        .from('cash_entries')
        .select('*')
        .eq('barbershop_id', session.barbershopId)
        .order('created_at', { ascending: false }),
      supabase
        .from('barbers')
        .select('id, name, specialty')
        .eq('barbershop_id', session.barbershopId),
      supabase
        .from('services')
        .select('id, name')
        .eq('barbershop_id', session.barbershopId),
    ]);

    const barbers = (barbersRows ?? []).map((b) => ({
      id: b.id,
      name: b.name,
      specialty: b.specialty ?? 'Barbeiro Profissional',
    }));
    const barberMap = new Map(barbers.map((b) => [b.id, b.name]));

    const services = (servicesRows ?? []).map((s) => ({ id: s.id, name: s.name }));
    const serviceMap = new Map(services.map((s) => [s.id, s.name]));

    const appointments: AppointmentRecord[] = (apptsRows ?? []).map((row) => ({
      id: row.id,
      referenceCode: row.reference_code,
      barbershopSlug: session.barbershopSlug,
      barbershopName: session.barbershopName,
      serviceId: row.service_id,
      serviceName: serviceMap.get(row.service_id) ?? 'Serviço',
      priceKz: row.price_kz,
      barberId: row.barber_id,
      barberName: barberMap.get(row.barber_id) ?? 'Barbeiro',
      date: row.appointment_date,
      time: row.appointment_time,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      status: row.status as AppointmentStatus,
      paymentMethod: row.payment_method ? normalizePaymentMethod(row.payment_method) : null,
      paymentStatus: (row.payment_status === 'pago' || row.payment_status === 'pendente'
        ? row.payment_status
        : 'pago_no_local') as PaymentStatus,
      paymentChannel: (row.payment_channel === 'online' ? 'online' : 'local') as PaymentChannel,
      paymentReference: row.payment_reference ?? null,
      notes: row.notes ?? undefined,
      createdAt: row.created_at,
      completedAt: row.completed_at ?? null,
      mode: 'supabase',
    }));

    const apptById = new Map(appointments.map((a) => [a.id, a]));

    const cashEntries: CashEntry[] = (cashRows ?? []).map((row) => {
      const linked = row.appointment_id ? apptById.get(row.appointment_id) : undefined;
      return {
        id: row.id,
        barbershopId: row.barbershop_id,
        appointmentId: row.appointment_id ?? null,
        barberId: row.barber_id ?? null,
        barberName:
          (row.barber_id ? barberMap.get(row.barber_id) : undefined) ??
          linked?.barberName ??
          'Barbeiro',
        customerName: linked?.customerName,
        serviceName: linked?.serviceName,
        description: row.description,
        amountKz: row.amount_kz ?? 0,
        paymentMethod: normalizePaymentMethod(row.payment_method ?? linked?.paymentMethod),
        paymentChannel:
          row.payment_channel === 'online' || linked?.paymentChannel === 'online'
            ? 'online'
            : 'local',
        entryDate: row.entry_date,
        entryTime: linked?.time,
        createdAt: row.created_at,
      };
    });

    return { appointments, cashEntries, barbers, services };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  return {
    appointments: snapshot.appointments,
    cashEntries: snapshot.cashEntries,
    barbers: snapshot.barbers.map((b) => ({
      id: b.id,
      name: b.name,
      specialty: b.specialty,
    })),
    services: snapshot.services.map((s) => ({ id: s.id, name: s.name })),
  };
}

export async function getClientsListData(
  session: AuthSession,
  search?: string,
  onlyInactive?: boolean
): Promise<ClientsListData> {
  const today = getLuandaNow().date;
  const { appointments } = await fetchAllAppointmentsAndLookups(session);

  const allClients = buildClientsFromAppointments(appointments, today);
  const inactiveClientsCount = allClients.filter((c) => c.isInactive).length;

  const query = (search ?? '').trim().toLowerCase();
  const queryDigits = query.replace(/\D/g, '');

  const filtered = allClients.filter((client) => {
    if (onlyInactive && !client.isInactive) return false;
    if (!query) return true;
    const matchesName = client.name.toLowerCase().includes(query);
    const matchesPhone =
      client.phone.toLowerCase().includes(query) ||
      (queryDigits.length > 0 && client.id.includes(queryDigits));
    return matchesName || matchesPhone;
  });

  return {
    clients: filtered,
    totalClients: allClients.length,
    inactiveClientsCount,
    mode: session.mode,
  };
}

export async function getInactiveClientsCount(session: AuthSession): Promise<number> {
  const today = getLuandaNow().date;
  const { appointments } = await fetchAllAppointmentsAndLookups(session);
  const allClients = buildClientsFromAppointments(appointments, today);
  return allClients.filter((c) => c.isInactive).length;
}

export async function getCashClosingData(
  session: AuthSession,
  dateInput?: string
): Promise<CashClosingData> {
  const today = getLuandaNow().date;
  const targetDate = dateInput && isValidIsoDate(dateInput) ? dateInput : today;

  const { cashEntries, barbers } = await fetchAllAppointmentsAndLookups(session);
  const dayPayments = cashEntries
    .filter((entry) => entry.entryDate === targetDate)
    .sort((a, b) => (b.entryTime ?? b.createdAt).localeCompare(a.entryTime ?? a.createdAt));

  const totalRevenueKz = dayPayments.reduce((sum, p) => sum + p.amountKz, 0);
  const onlinePayments = dayPayments.filter((p) => p.paymentChannel === 'online');
  const localPayments = dayPayments.filter((p) => p.paymentChannel !== 'online');
  const onlineRevenueKz = onlinePayments.reduce((sum, p) => sum + p.amountKz, 0);
  const localRevenueKz = localPayments.reduce((sum, p) => sum + p.amountKz, 0);

  const methods: PaymentMethod[] = ['dinheiro', 'multicaixa_express', 'tpa'];
  const byPaymentMethod: CashByPaymentMethod[] = methods.map((method) => {
    const items = dayPayments.filter((p) => p.paymentMethod === method);
    return {
      method,
      label: PAYMENT_METHOD_LABELS[method],
      totalKz: items.reduce((sum, i) => sum + i.amountKz, 0),
      count: items.length,
    };
  });

  const barberTotalsMap = new Map<string, CashByBarber>();
  for (const b of barbers) {
    barberTotalsMap.set(b.id, {
      barberId: b.id,
      barberName: b.name,
      totalKz: 0,
      count: 0,
      dinheiroKz: 0,
      multicaixaExpressKz: 0,
      tpaKz: 0,
    });
  }

  for (const payment of dayPayments) {
    const key = payment.barberId ?? 'sem-barbeiro';
    const current = barberTotalsMap.get(key) ?? {
      barberId: key,
      barberName: payment.barberName ?? 'Barbeiro',
      totalKz: 0,
      count: 0,
      dinheiroKz: 0,
      multicaixaExpressKz: 0,
      tpaKz: 0,
    };

    current.totalKz += payment.amountKz;
    current.count += 1;
    if (payment.paymentMethod === 'dinheiro') current.dinheiroKz += payment.amountKz;
    if (payment.paymentMethod === 'multicaixa_express') {
      current.multicaixaExpressKz += payment.amountKz;
    }
    if (payment.paymentMethod === 'tpa') current.tpaKz += payment.amountKz;
    barberTotalsMap.set(key, current);
  }

  const byBarber = Array.from(barberTotalsMap.values()).sort((a, b) => b.totalKz - a.totalKz);

  return {
    date: targetDate,
    totalRevenueKz,
    totalPayments: dayPayments.length,
    onlineRevenueKz,
    onlinePaymentsCount: onlinePayments.length,
    localRevenueKz,
    localPaymentsCount: localPayments.length,
    byPaymentMethod,
    byBarber,
    payments: dayPayments,
    mode: session.mode,
  };
}

export async function getReportsData(session: AuthSession): Promise<ReportsData> {
  const today = getLuandaNow().date;
  const monthPrefix = today.slice(0, 7);

  const [{ appointments, cashEntries, barbers }, cashToday] = await Promise.all([
    fetchAllAppointmentsAndLookups(session),
    getCashClosingData(session, today),
  ]);

  const cashByDate = new Map<string, { totalKz: number; count: number }>();
  for (const entry of cashEntries) {
    const existing = cashByDate.get(entry.entryDate) ?? { totalKz: 0, count: 0 };
    existing.totalKz += entry.amountKz;
    existing.count += 1;
    cashByDate.set(entry.entryDate, existing);
  }

  const buildDailySeries = (days: number): DailyRevenuePoint[] => {
    const points: DailyRevenuePoint[] = [];
    for (let offset = -(days - 1); offset <= 0; offset++) {
      const iso = shiftIsoDate(today, offset);
      const bucket = cashByDate.get(iso) ?? { totalKz: 0, count: 0 };
      points.push({
        date: iso,
        shortLabel: shortDateLabel(iso),
        totalKz: bucket.totalKz,
        count: bucket.count,
      });
    }
    return points;
  };

  const last7Days = buildDailySeries(7);
  const last30Days = buildDailySeries(30);

  const revenueLast7DaysKz = last7Days.reduce((sum, d) => sum + d.totalKz, 0);
  const revenueLast30DaysKz = last30Days.reduce((sum, d) => sum + d.totalKz, 0);

  // Top 3 Barbeiros do Mês
  const barberSpecialtyMap = new Map(barbers.map((b) => [b.id, b.specialty]));
  const barberMonthMap = new Map<string, TopBarberReport>();

  for (const b of barbers) {
    barberMonthMap.set(b.id, {
      barberId: b.id,
      barberName: b.name,
      specialty: b.specialty,
      totalKz: 0,
      cutsCount: 0,
    });
  }

  for (const entry of cashEntries) {
    if (!entry.entryDate.startsWith(monthPrefix) || !entry.barberId) continue;
    const current = barberMonthMap.get(entry.barberId) ?? {
      barberId: entry.barberId,
      barberName: entry.barberName ?? 'Barbeiro',
      specialty: barberSpecialtyMap.get(entry.barberId) ?? 'Barbeiro Profissional',
      totalKz: 0,
      cutsCount: 0,
    };
    current.totalKz += entry.amountKz;
    current.cutsCount += 1;
    barberMonthMap.set(entry.barberId, current);
  }

  const topBarbersMonth = Array.from(barberMonthMap.values())
    .sort((a, b) => b.totalKz - a.totalKz)
    .slice(0, 3);

  // Top 3 Serviços mais pedidos (excluindo canceladas)
  const serviceStatsMap = new Map<string, TopServiceReport>();
  for (const appt of appointments) {
    if (appt.status === 'cancelada') continue;
    const current = serviceStatsMap.get(appt.serviceId) ?? {
      serviceId: appt.serviceId,
      serviceName: appt.serviceName,
      count: 0,
      totalKz: 0,
    };
    current.count += 1;
    current.totalKz += appt.priceKz;
    serviceStatsMap.set(appt.serviceId, current);
  }

  const topServices = Array.from(serviceStatsMap.values())
    .sort((a, b) => b.count - a.count || b.totalKz - a.totalKz)
    .slice(0, 3);

  const dinheiroKz =
    cashToday.byPaymentMethod.find((m) => m.method === 'dinheiro')?.totalKz ?? 0;
  const multicaixaExpressKz =
    cashToday.byPaymentMethod.find((m) => m.method === 'multicaixa_express')?.totalKz ?? 0;
  const tpaKz = cashToday.byPaymentMethod.find((m) => m.method === 'tpa')?.totalKz ?? 0;

  const barberLines = cashToday.byBarber
    .map((b) => `• ${b.barberName}: ${formatKz(b.totalKz)} (${b.count} atend.)`)
    .join('\n');

  const topServicesLines = topServices
    .map((s, idx) => `${idx + 1}. ${s.serviceName} (${s.count} pedidos)`)
    .join('\n');

  const whatsappReportText = [
    `💈 *FECHO DO DIA — ${session.barbershopName.toUpperCase()}*`,
    `📅 ${formatDatePtAo(today)}`,
    ``,
    `💰 *Total Faturado Hoje:* ${formatKz(cashToday.totalRevenueKz)} (${cashToday.totalPayments} pagamentos)`,
    ``,
    `💳 *Formas de Pagamento:*`,
    `• Dinheiro: ${formatKz(dinheiroKz)}`,
    `• Multicaixa Express: ${formatKz(multicaixaExpressKz)}`,
    `• TPA: ${formatKz(tpaKz)}`,
    ``,
    `✂️ *Faturação por Barbeiro (Hoje):*`,
    barberLines || '• Sem movimentos hoje',
    ``,
    `🏆 *Top Serviços:*`,
    topServicesLines || '• Sem registos',
    ``,
    `📈 Últimos 7 dias: ${formatKz(revenueLast7DaysKz)} | Últimos 30 dias: ${formatKz(revenueLast30DaysKz)}`,
    `_Gerado via BARBERPRO AO_`,
  ].join('\n');

  return {
    generatedDate: today,
    barbershopName: session.barbershopName,
    revenueLast7DaysKz,
    revenueLast30DaysKz,
    last7Days,
    last30Days,
    topBarbersMonth,
    topServices,
    todaySummary: {
      totalRevenueKz: cashToday.totalRevenueKz,
      totalPayments: cashToday.totalPayments,
      dinheiroKz,
      multicaixaExpressKz,
      tpaKz,
      byBarber: cashToday.byBarber,
    },
    whatsappReportText,
    mode: session.mode,
  };
}

export async function getTomorrowRemindersData(
  session: AuthSession,
  dateInput?: string
): Promise<RemindersData> {
  const today = getLuandaNow().date;
  const tomorrow = shiftIsoDate(today, 1);
  const targetDate = dateInput && isValidIsoDate(dateInput) ? dateInput : tomorrow;

  const { appointments } = await fetchAllAppointmentsAndLookups(session);

  const matching = appointments
    .filter((appt) => appt.date === targetDate && appt.status !== 'cancelada')
    .sort((a, b) => a.time.localeCompare(b.time));

  const reminders: ReminderItem[] = matching.map((appt) => {
    const cleanDigits = appt.customerPhone.replace(/\D/g, '');
    const waPhone = cleanDigits.startsWith('244') ? cleanDigits : `244${cleanDigits}`;
    const firstName = appt.customerName.trim().split(/\s+/)[0] || appt.customerName;
    const whatsappMessage = `Olá ${firstName}, lembra que tens marcação amanhã às ${appt.time} na ${session.barbershopName} para ${appt.serviceName} com ${appt.barberName}. Responde SIM para confirmar.`;
    const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(whatsappMessage)}`;

    return {
      appointmentId: appt.id,
      referenceCode: appt.referenceCode,
      customerName: appt.customerName,
      customerPhone: appt.customerPhone,
      serviceName: appt.serviceName,
      barberName: appt.barberName,
      barbershopName: session.barbershopName,
      priceKz: appt.priceKz,
      date: appt.date,
      time: appt.time,
      status: appt.status,
      paymentStatus: appt.paymentStatus ?? 'pago_no_local',
      paymentChannel: appt.paymentChannel ?? 'local',
      whatsappMessage,
      whatsappUrl,
    };
  });

  return {
    date: targetDate,
    barbershopName: session.barbershopName,
    reminders,
    mode: session.mode,
  };
}
