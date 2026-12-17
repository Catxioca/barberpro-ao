import type { Barber, BarberService } from '@/types/booking';

export const BUSINESS_HOURS = {
  openingHour: 8,
  closingHour: 20,
  slotIntervalMinutes: 30,
  timezone: 'Africa/Luanda',
} as const;

export const DEFAULT_SERVICES: Omit<BarberService, 'barbershopId'>[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    name: 'Corte Simples',
    description: 'Degradê, máquina ou tesoura com acabamento limpo à navalha.',
    priceKz: 3000,
    durationMinutes: 30,
    sortOrder: 1,
    tag: 'Clássico',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    name: 'Corte + Barba',
    description: 'Corte personalizado, alinhamento de barba e acabamento com toalha quente.',
    priceKz: 5000,
    durationMinutes: 30,
    sortOrder: 2,
    tag: 'Mais pedido',
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    name: 'Barba',
    description: 'Modelagem completa, contornos precisos à navalha e óleo hidratante.',
    priceKz: 2500,
    durationMinutes: 30,
    sortOrder: 3,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    name: 'Pintura',
    description: 'Pigmentação natural, cobertura de fios brancos ou coloração estilizada.',
    priceKz: 7000,
    durationMinutes: 30,
    sortOrder: 4,
    tag: 'Premium',
  },
];

export const DEFAULT_BARBERS: Omit<Barber, 'barbershopId'>[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    name: 'Mestre Mateus',
    specialty: 'Degradê Navalhado & Corte Clássico',
    experienceYears: 8,
    avatarInitials: 'MM',
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    name: 'Hélio Kiala',
    specialty: 'Barba Esculpida & Pigmentação',
    experienceYears: 6,
    avatarInitials: 'HK',
  },
  {
    id: '33333333-3333-4333-8333-333333333303',
    name: 'Edson Domingos',
    specialty: 'Fade Moderno & Freestyle',
    experienceYears: 5,
    avatarInitials: 'ED',
  },
];

export const DEMO_BARBERSHOPS_SUGGESTIONS = [
  { slug: 'elite-luanda', label: 'Barbearia Elite Luanda', location: 'Talatona, Luanda' },
  { slug: 'rei-da-navalha', label: 'Rei da Navalha', location: 'Miramar, Luanda' },
  { slug: 'clube-benguela', label: 'Clube Benguela', location: 'Centro, Benguela' },
];
