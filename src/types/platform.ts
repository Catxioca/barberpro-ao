import type { PlanCode } from '@/lib/plans';
import type { StorageMode } from './booking';

export type BarbershopStatus = 'ativa' | 'bloqueada';

export interface PlatformBarbershop {
  id: string;
  slug: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  city: string;
  planCode: PlanCode;
  status: BarbershopStatus;
  createdAt: string;
  appointmentsToday?: number;
  revenueTotalKz?: number;
}

export interface SuperAdminSession {
  userId: string;
  email: string;
  fullName: string;
  role: 'super_admin';
  mode: StorageMode;
  accessToken?: string;
}

export interface SuperAdminDashboardData {
  metrics: {
    totalBarbershops: number;
    appointmentsTodayAll: number;
    platformRevenueTotalKz: number;
    activeBarbershops: number;
    blockedBarbershops: number;
  };
  barbershops: PlatformBarbershop[];
  mode: StorageMode;
}

export interface RegisterBarbershopInput {
  barbershopName: string;
  ownerName: string;
  phone: string;
  email: string;
  city: string;
  password: string;
  planCode?: PlanCode;
}

export interface RegisterBarbershopResult {
  barbershop: PlatformBarbershop;
  publicUrl: string;
  publicPath: string;
  message: string;
  servicesCreated: number;
  mode: StorageMode;
}
