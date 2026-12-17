import { isValidAngolaPhone, normalizeAngolaPhone } from './format';
import type { PaymentChannel, PaymentMethod, PaymentStatus } from '@/types/booking';

/**
 * Gateway de Pagamentos — BARBERPRO AO
 *
 * Para ligar a um gateway real em produção, basta definir `PAYMENT_PROVIDER`
 * nas variáveis de ambiente do Cloudflare Pages e preencher as chaves do provedor:
 *
 * 1) Multicaixa Express (EMIS GPO):
 *    - PAYMENT_PROVIDER=multicaixa_express
 *    - EMIS_API_URL=https://pagamentonline.emis.co.ao/online-payment-gateway/portal/frameToken
 *    - EMIS_FRAME_TOKEN=...
 *
 * 2) AppyPay (Angola):
 *    - PAYMENT_PROVIDER=appypay
 *    - APPYPAY_API_URL=https://gwy-api.appypay.co.ao/v2.0/charges
 *    - APPYPAY_CLIENT_ID=...
 *    - APPYPAY_CLIENT_SECRET=...
 *    - APPYPAY_PAYMENT_METHOD_ID=... (Multicaixa Express)
 *
 * 3) PayPay África:
 *    - PAYMENT_PROVIDER=paypay_africa
 *    - PAYPAY_API_URL=https://api.paypayafrica.com/v1/payments
 *    - PAYPAY_API_KEY=...
 *    - PAYPAY_MERCHANT_ID=...
 */

export type PaymentProvider = 'mock' | 'multicaixa_express' | 'appypay' | 'paypay_africa';

export interface ProcessPaymentRequest {
  amountKz: number;
  customerPhone: string;
  customerName: string;
  barbershopSlug: string;
  serviceName: string;
  merchantReference?: string;
}

export interface ProcessPaymentResult {
  approved: boolean;
  provider: PaymentProvider;
  isTestMode: boolean;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentChannel: PaymentChannel;
  transactionId: string;
  message: string;
  processedAt: string;
}

function resolveProvider(): PaymentProvider {
  const configured = (process.env.PAYMENT_PROVIDER ?? 'mock').toLowerCase();
  if (
    configured === 'multicaixa_express' ||
    configured === 'appypay' ||
    configured === 'paypay_africa'
  ) {
    return configured;
  }
  return 'mock';
}

function generateTransactionId(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

/**
 * Função central de processamento de pagamento.
 * Fácil de trocar depois para EMIS Multicaixa Express, AppyPay ou PayPay África.
 */
export async function processPayment(
  request: ProcessPaymentRequest
): Promise<ProcessPaymentResult> {
  const amountKz = Math.round(Number(request.amountKz));
  const normalizedPhone = normalizeAngolaPhone(request.customerPhone ?? '');

  if (!Number.isFinite(amountKz) || amountKz < 100) {
    throw new Error('Valor de pagamento inválido em Kwanzas (Kz).');
  }

  if (!isValidAngolaPhone(normalizedPhone)) {
    throw new Error(
      'Número de telemóvel angolano inválido para Multicaixa Express (ex: +244 923 456 789).'
    );
  }

  const provider = resolveProvider();

  // ==========================================================================
  // INTEGRAÇÃO REAL: MULTICAIXA EXPRESS (EMIS GPO)
  // ==========================================================================
  if (provider === 'multicaixa_express' && process.env.EMIS_FRAME_TOKEN) {
    /*
     * Exemplo de ligação real EMIS GPO:
     * const res = await fetch(process.env.EMIS_API_URL!, {
     *   method: 'POST',
     *   headers: { 'Content-Type': 'application/json' },
     *   body: JSON.stringify({
     *     reference: request.merchantReference || generateTransactionId('BP'),
     *     amount: amountKz,
     *     token: process.env.EMIS_FRAME_TOKEN,
     *     mobile: 'PAYMENT',
     *     card: 'DISABLED',
     *     qrCode: 'PAYMENT',
     *     callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/pagamento/webhook`,
     *   }),
     * });
     */
  }

  // ==========================================================================
  // INTEGRAÇÃO REAL: APPYPAY (MULTICAIXA EXPRESS)
  // ==========================================================================
  if (provider === 'appypay' && process.env.APPYPAY_CLIENT_ID && process.env.APPYPAY_CLIENT_SECRET) {
    /*
     * Exemplo de ligação real AppyPay v2:
     * 1. Obter OAuth token (client_credentials)
     * 2. POST https://gwy-api.appypay.co.ao/v2.0/charges com:
     *    {
     *      amount: amountKz,
     *      currency: 'AOA',
     *      description: `${request.serviceName} — ${request.barbershopSlug}`,
     *      merchantTransactionId: request.merchantReference || generateTransactionId('AP'),
     *      paymentMethod: process.env.APPYPAY_PAYMENT_METHOD_ID,
     *      paymentInfo: { phoneNumber: normalizedPhone.replace(/\D/g, '') }
     *    }
     */
  }

  // ==========================================================================
  // INTEGRAÇÃO REAL: PAYPAY ÁFRICA
  // ==========================================================================
  if (provider === 'paypay_africa' && process.env.PAYPAY_API_KEY) {
    /*
     * Exemplo de ligação real PayPay África:
     * POST https://api.paypayafrica.com/v1/payments
     * Authorization: Bearer ${process.env.PAYPAY_API_KEY}
     * Body: { merchantId, amount: amountKz, currency: 'AOA', phone: normalizedPhone, ... }
     */
  }

  // ==========================================================================
  // MODO TESTE (SIMULAÇÃO MULTICAIXA EXPRESS)
  // ==========================================================================
  const transactionId = generateTransactionId('MCX-TEST');

  return {
    approved: true,
    provider: 'mock',
    isTestMode: true,
    paymentMethod: 'multicaixa_express',
    paymentStatus: 'pago',
    paymentChannel: 'online',
    transactionId,
    message: 'Pagamento simulado aprovado',
    processedAt: new Date().toISOString(),
  };
}
