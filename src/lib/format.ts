import { BUSINESS_HOURS } from './constants';

/**
 * Formata valores inteiros em Kwanza Angolano: 3000 -> "3.000 Kz"
 */
export function formatKz(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formatted} Kz`;
}

/**
 * Normaliza slug da URL para pesquisa consistente
 */
export function normalizeSlug(raw: string): string {
  return (
    decodeURIComponent(raw)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'elite-luanda'
  );
}

/**
 * Converte um slug como "elite-luanda" em "Barbearia Elite Luanda"
 */
export function formatSlugToBarbershopName(slug: string): string {
  const normalized = normalizeSlug(slug);
  const words = normalized
    .split('-')
    .filter(Boolean)
    .map((word) => {
      if (['de', 'da', 'do', 'dos', 'das', 'e'].includes(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    });

  if (words.length === 0) return 'Barbearia Elite Luanda';
  const joined = words.join(' ');
  const firstWord = words[0].toLowerCase();
  if (firstWord === 'barbearia' || firstWord === 'barber' || firstWord === 'clube') {
    return joined;
  }
  return `Barbearia ${joined}`;
}

/**
 * Gera todos os horários disponíveis de acordo com hora de abertura/fecho
 * da barbearia em intervalos de 30 minutos.
 */
export function generateTimeSlots(
  openingHour: number = BUSINESS_HOURS.openingHour,
  closingHour: number = BUSINESS_HOURS.closingHour,
  intervalMinutes: number = BUSINESS_HOURS.slotIntervalMinutes
): string[] {
  const slots: string[] = [];
  const safeOpen = Math.max(0, Math.min(23, Math.floor(openingHour)));
  const safeClose = Math.max(safeOpen + 1, Math.min(24, Math.floor(closingHour)));
  const startMinutes = safeOpen * 60;
  const endMinutes = safeClose * 60;

  for (let current = startMinutes; current < endMinutes; current += intervalMinutes) {
    const hours = Math.floor(current / 60);
    const minutes = current % 60;
    slots.push(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`);
  }

  return slots;
}

export function isValidTimeSlot(
  time: string,
  openingHour: number = BUSINESS_HOURS.openingHour,
  closingHour: number = BUSINESS_HOURS.closingHour,
  intervalMinutes: number = BUSINESS_HOURS.slotIntervalMinutes
): boolean {
  const validSlots = generateTimeSlots(openingHour, closingHour, intervalMinutes);
  return validSlots.includes(time);
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function getIsoWeekday(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Devolve data, dia da semana e hora actuais no fuso horário de Luanda (UTC+1)
 */
export function getLuandaNow(): {
  date: string;
  weekday: number;
  hour: number;
  minute: number;
  minutesSinceMidnight: number;
} {
  const now = new Date();
  const luandaMillis = now.getTime() + 60 * 60 * 1000;
  const luandaDate = new Date(luandaMillis);
  const year = luandaDate.getUTCFullYear();
  const month = String(luandaDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(luandaDate.getUTCDate()).padStart(2, '0');
  const hour = luandaDate.getUTCHours();
  const minute = luandaDate.getUTCMinutes();
  const minutesSinceMidnight = hour * 60 + minute;

  return {
    date: `${year}-${month}-${day}`,
    weekday: luandaDate.getUTCDay(),
    hour,
    minute,
    minutesSinceMidnight,
  };
}

export function isSlotInPastForLuanda(dateStr: string, timeStr: string): boolean {
  const now = getLuandaNow();
  if (dateStr < now.date) return true;
  if (dateStr > now.date) return false;

  const [hours, minutes] = timeStr.split(':').map(Number);
  const slotMinutes = hours * 60 + minutes;
  return slotMinutes <= now.minutesSinceMidnight;
}

const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];
const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTHS_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const ALL_WEEKDAYS = [
  { value: 1, short: 'Seg', full: 'Segunda-feira' },
  { value: 2, short: 'Ter', full: 'Terça-feira' },
  { value: 3, short: 'Qua', full: 'Quarta-feira' },
  { value: 4, short: 'Qui', full: 'Quinta-feira' },
  { value: 5, short: 'Sex', full: 'Sexta-feira' },
  { value: 6, short: 'Sáb', full: 'Sábado' },
  { value: 0, short: 'Dom', full: 'Domingo' },
] as const;

export function normalizeWorkingDays(days?: number[] | null): number[] {
  if (!Array.isArray(days) || days.length === 0) {
    return [0, 1, 2, 3, 4, 5, 6];
  }
  const clean = Array.from(
    new Set(days.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  );
  return clean.length > 0 ? clean : [1, 2, 3, 4, 5, 6];
}

export function formatWorkingDaysLabel(workingDays: number[]): string {
  const days = normalizeWorkingDays(workingDays);
  if (days.length === 7) return 'Todos os dias';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join(',') === '1,2,3,4,5,6') return 'Segunda a Sábado';
  if (sorted.join(',') === '1,2,3,4,5') return 'Segunda a Sexta';
  if (sorted.join(',') === '2,3,4,5,6') return 'Terça a Sábado';
  return ALL_WEEKDAYS.filter((w) => days.includes(w.value))
    .map((w) => w.short)
    .join(', ');
}

export function getBarbershopOpenStatus(
  openingHour: number,
  closingHour: number,
  workingDays: number[]
): { isOpen: boolean; message: string } {
  const now = getLuandaNow();
  const validDays = normalizeWorkingDays(workingDays);
  const openStr = `${String(openingHour).padStart(2, '0')}h`;
  const closeStr = `${String(closingHour).padStart(2, '0')}h`;

  const isWorkingDayToday = validDays.includes(now.weekday);
  const openMinutes = openingHour * 60;
  const closeMinutes = closingHour * 60;

  if (
    isWorkingDayToday &&
    now.minutesSinceMidnight >= openMinutes &&
    now.minutesSinceMidnight < closeMinutes
  ) {
    return {
      isOpen: true,
      message: `Aberto agora · Fecha às ${closeStr}`,
    };
  }

  return {
    isOpen: false,
    message: `Fechado agora, abre às ${openStr}`,
  };
}

export interface SelectableDay {
  iso: string;
  weekday: number;
  weekdayShort: string;
  dayNumber: string;
  monthShort: string;
  isToday: boolean;
  isTomorrow: boolean;
}

export function getNextDays(count: number = 14): SelectableDay[] {
  const todayIso = getLuandaNow().date;
  const [y, m, d] = todayIso.split('-').map(Number);
  const baseUtc = Date.UTC(y, m - 1, d);
  const days: SelectableDay[] = [];

  for (let i = 0; i < count; i++) {
    const current = new Date(baseUtc + i * 24 * 60 * 60 * 1000);
    const year = current.getUTCFullYear();
    const monthIndex = current.getUTCMonth();
    const day = current.getUTCDate();
    const weekday = current.getUTCDay();
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    days.push({
      iso,
      weekday,
      weekdayShort: WEEKDAYS_SHORT[weekday],
      dayNumber: String(day).padStart(2, '0'),
      monthShort: MONTHS_SHORT[monthIndex],
      isToday: i === 0,
      isTomorrow: i === 1,
    });
  }

  return days;
}

export function formatDatePtAo(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAYS_FULL[date.getUTCDay()];
  const monthName = MONTHS_FULL[month - 1];
  return `${weekday}, ${day} de ${monthName} de ${year}`;
}

/**
 * Normaliza telefone angolano para formato "+244 9XX XXX XXX"
 */
export function normalizeAngolaPhone(input: string): string {
  const digitsOnly = input.replace(/\D/g, '');
  let local = digitsOnly;

  if (local.startsWith('244') && local.length >= 12) {
    local = local.slice(3);
  } else if (local.startsWith('00244') && local.length >= 14) {
    local = local.slice(5);
  }

  if (local.length === 9) {
    return `+244 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6, 9)}`;
  }

  return input.trim();
}

export function isValidAngolaPhone(input: string): boolean {
  const digitsOnly = input.replace(/\D/g, '');
  let local = digitsOnly;
  if (local.startsWith('00244')) {
    local = local.slice(5);
  } else if (local.startsWith('244') && local.length >= 12) {
    local = local.slice(3);
  }
  return /^9\d{8}$/.test(local);
}

export function generateReferenceCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BP-${suffix}`;
}
