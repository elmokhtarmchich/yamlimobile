/**
 * ============================================================================
 * YAMLI MOBILE PRO — CENTRALIZED STRIPE DONATION CONFIGURATION
 * ============================================================================
 * Edit ONLY this file to update every Donate / Support button across the app:
 * - index.html (header, sidebar, banner)
 * - dictionary.html, cheat-sheet.html, settings.html (header & sidebar)
 * - support.html (all tiers, monthly/one-time toggle, & Stripe Buy Button)
 *
 * SECURITY NOTE:
 * Only put PUBLIC Stripe values here (`https://buy.stripe.com/...`,
 * `https://donate.stripe.com/...`, `buy_btn_...`, `pk_live_...` / `pk_test_...`).
 * NEVER paste a Stripe Secret Key (`sk_live_...` or `sk_test_...`) in this file.
 *
 * HOW TO GET YOUR STRIPE URL / BUY BUTTON IN 1 MINUTE:
 * 1. Open Stripe Dashboard -> https://dashboard.stripe.com/payment-links
 * 2. Click "+ New" -> Choose "Customers choose what to pay" (or fixed amount).
 *    Tip: Enable "Suggest a preset amount" or create one Payment Link per tier.
 * 3. Copy the Payment Link URL (`https://donate.stripe.com/...` or
 *    `https://buy.stripe.com/...`) and paste it into `paymentLinkUrl` below.
 * 4. (Optional) To embed Stripe's native Buy Button on support.html:
 *    On your Payment Link page in Stripe Dashboard -> click "Buy button" ->
 *    copy `buy-button-id` (`buy_btn_...`) and `publishable-key` (`pk_live_...`)
 *    and paste them into `buyButton` below.
 * ============================================================================
 */
(function(window) {
  'use strict';

  var STRIPE_CONFIG = {
    // 1) Main Stripe Payment / Donation Link (used as default for all buttons)
    // Example: 'https://donate.stripe.com/xxxxxxxxxxxx'
    paymentLinkUrl: 'https://buy.stripe.com/3cIdR9fxCe4ycud4TY6c00e',

    // 2) Optional: send header/sidebar "Donate" buttons straight to Stripe
    //    false = open /support.html first (recommended, shows tiers & info)
    //    true  = open paymentLinkUrl directly in a new tab
    directNavbarCheckout: false,

    // 3) Optional: Per-tier & per-frequency Stripe Payment Links
    //    Leave empty ('') to fall back automatically to `paymentLinkUrl`.
    tiers: {
      'one-time': {
        '3': 'https://buy.stripe.com/7sY5kD4SYbWq1Pz86a6c00c',      // $3 Coffee supporter
        '10': 'https://buy.stripe.com/8x28wP1GMgcGdyh0DI6c005',     // $10 Active supporter
        '25': 'https://buy.stripe.com/5kQ28rclq9Oicud5Y26c009',     // $25 Engine sponsor
        '50': 'https://buy.stripe.com/dRmaEXadif8CfGpaei6c008',     // $50 Development partner
        custom: 'https://buy.stripe.com/3cIdR9fxCe4ycud4TY6c00e'   // Custom amount ($100 link for now)
      },
      monthly: {
        '3': 'https://buy.stripe.com/4gM8wP5X24tY2TDcmq6c00a',      // $3 / mo Coffee supporter
        '10': 'https://buy.stripe.com/4gMfZh2KQ7Gabq94TY6c007',     // $10 / mo Active supporter
        '25': 'https://buy.stripe.com/eVq3cvetybWq3XH4TY6c00b',     // $25 / mo Engine sponsor
        '50': 'https://buy.stripe.com/9B64gz4SY8Ke9i12LQ6c006',     // $50 / mo Development partner
        custom: 'https://buy.stripe.com/00w9ATdpu1hMbq9fyC6c00d'   // Monthly custom ($100 link for now)
      }
    },

    // 4) Optional: Embedded Stripe Buy Button on support.html
    //    Leave blank if you only want to use Payment Links above.
    buyButton: {
      publishableKey: '', // e.g. 'pk_live_...'
      buyButtonId: ''     // e.g. 'buy_btn_...'
    },

    // 5) Fallback support contact email if no Stripe URL is configured yet
    supportEmail: 'support@yamlimobile.com'
  };

  function isValidStripeUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
      var parsed = new URL(url.trim());
      if (parsed.protocol !== 'https:') return false;
      var host = parsed.hostname.toLowerCase();
      return (
        host === 'buy.stripe.com' ||
        host === 'donate.stripe.com' ||
        host === 'checkout.stripe.com'
      );
    } catch (e) {
      return false;
    }
  }

  function getCheckoutUrl(options) {
    var opts = options || {};
    var freq = opts.frequency === 'monthly' ? 'monthly' : 'one-time';
    var amountKey = opts.isCustom ? 'custom' : String(opts.amount || '');
    var tierMap = STRIPE_CONFIG.tiers && STRIPE_CONFIG.tiers[freq];

    if (tierMap && amountKey && isValidStripeUrl(tierMap[amountKey])) {
      return tierMap[amountKey].trim();
    }
    if (tierMap && isValidStripeUrl(tierMap.custom)) {
      return tierMap.custom.trim();
    }
    if (isValidStripeUrl(STRIPE_CONFIG.paymentLinkUrl)) {
      return STRIPE_CONFIG.paymentLinkUrl.trim();
    }
    return '';
  }

  function hasConfiguredBuyButton() {
    var bb = STRIPE_CONFIG.buyButton || {};
    return (
      typeof bb.publishableKey === 'string' &&
      /^pk_(live|test)_[A-Za-z0-9]+$/.test(bb.publishableKey.trim()) &&
      typeof bb.buyButtonId === 'string' &&
      /^buy_btn_[A-Za-z0-9]+$/.test(bb.buyButtonId.trim())
    );
  }

  function applyGlobalDonateButtons() {
    var defaultUrl = getCheckoutUrl();
    var useDirect = Boolean(STRIPE_CONFIG.directNavbarCheckout && defaultUrl);
    document.querySelectorAll('[data-donate-cta]').forEach(function(el) {
      if (el.tagName === 'A') {
        if (useDirect) {
          el.href = defaultUrl;
          el.target = '_blank';
          el.rel = 'noopener noreferrer';
        } else {
          el.href = '/support.html';
          el.removeAttribute('target');
          el.removeAttribute('rel');
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyGlobalDonateButtons);
  } else {
    applyGlobalDonateButtons();
  }

  window.YAMLI_STRIPE_CONFIG = STRIPE_CONFIG;
  window.YamliStripe = {
    config: STRIPE_CONFIG,
    isValidStripeUrl: isValidStripeUrl,
    getCheckoutUrl: getCheckoutUrl,
    hasConfiguredBuyButton: hasConfiguredBuyButton,
    applyGlobalDonateButtons: applyGlobalDonateButtons
  };
})(window);
