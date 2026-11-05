import { SocialPlatform } from './detectBrowser';

export interface AnalyticsEventParams {
  platform?: SocialPlatform;
  product_id?: string;
  product_name?: string;
  product_url?: string;
  social_name?: string;
  source?: string;
  [key: string]: any;
}

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    fbq?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

/**
 * Sistema centralizado de Analytics e Rastreamento de Eventos.
 * Envia para Google Analytics, Meta Pixel e Console em ambiente de desenvolvimento.
 */
export function trackEvent(eventName: string, params: AnalyticsEventParams = {}): void {
  const payload = {
    timestamp: new Date().toISOString(),
    ...params
  };

  if (process.env.NODE_ENV === 'development') {
    console.log(`[Analytics Event] ${eventName}:`, payload);
  }

  if (typeof window === 'undefined') return;

  // Google Analytics 4 (GA4)
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, payload);
  }

  // Meta Pixel (fbq)
  if (typeof window.fbq === 'function') {
    window.fbq('trackCustom', eventName, payload);
  }
}

/**
 * Evento específico de clique em Produto
 */
export function trackProductClick(
  productId: string,
  productName: string,
  productUrl: string,
  platform: SocialPlatform
): void {
  trackEvent('product_click', {
    product_id: productId,
    product_name: productName,
    product_url: productUrl,
    social_platform: platform
  });
}

/**
 * Evento específico de clique em Rede Social
 */
export function trackSocialClick(socialName: string, platform: SocialPlatform): void {
  const eventName =
    socialName.toLowerCase() === 'instagram'
      ? 'instagram_click'
      : socialName.toLowerCase() === 'tiktok'
      ? 'tiktok_click'
      : 'social_link_click';

  trackEvent(eventName, {
    social_name: socialName,
    social_platform: platform
  });
}

/**
 * Evento de acesso à página
 */
export function trackPageView(pageType: 'official' | 'social', platform: SocialPlatform): void {
  const eventName = pageType === 'social' ? 'access_social_page' : 'access_official_page';
  trackEvent(eventName, {
    page_type: pageType,
    social_platform: platform
  });
}

/**
 * Funil de compra (eventos padrão do GA4, que ele já entende para funil e receita).
 * Nunca enviar nome, e-mail, CPF ou telefone: só origem, valor e meio de pagamento.
 */
const COLOR_MASTER_ITEM = [{ item_id: 'color-master', item_name: 'Color Master', quantity: 1 }];

/** Abriu o checkout. `source` diz qual botão levou até ele. */
export function trackBeginCheckout(source: string, value: number): void {
  trackEvent('begin_checkout', { source, currency: 'BRL', value, items: COLOR_MASTER_ITEM });
}

/** Passo do formulário de checkout concluído (dados, endereço). */
export function trackCheckoutStep(step: 'dados' | 'endereco' | 'pagamento'): void {
  trackEvent('checkout_step', { step });
}

/** Escolheu o meio de pagamento. */
export function trackPaymentMethod(method: 'PIX' | 'CREDIT_CARD', value: number): void {
  trackEvent('add_payment_info', { payment_type: method, currency: 'BRL', value, items: COLOR_MASTER_ITEM });
}

/** Pagamento confirmado. `transactionId` evita que o GA4 conte o mesmo pedido duas vezes. */
export function trackPurchase(transactionId: string, value: number, method: 'PIX' | 'CREDIT_CARD'): void {
  trackEvent('purchase', {
    transaction_id: transactionId,
    currency: 'BRL',
    value,
    payment_type: method,
    items: COLOR_MASTER_ITEM,
  });
}

/** Clique em botão ou elemento da página (login, desconto, FAQ, módulo, vídeo). */
export function trackUiClick(name: string, extra: AnalyticsEventParams = {}): void {
  trackEvent('ui_click', { element: name, ...extra });
}
