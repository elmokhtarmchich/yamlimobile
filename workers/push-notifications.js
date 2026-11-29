// Cloudflare Worker for Push Notifications & DeepL Translation
// Uses Cloudflare's native Web Crypto for VAPID authentication

const ALLOWED_ADMIN_ORIGINS = new Set([
  'https://yamlimobile.com',
  'https://www.yamlimobile.com',
  'https://elmokhtarmchich.github.io'
]);

const ALLOWED_PUSH_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com'
];

const ALLOWED_PUSH_SUFFIXES = [
  '.push.apple.com',
  '.notify.windows.com',
  '.push.samsungosp.com',
  '.push.opera.com'
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASE64URL_REGEX = /^[A-Za-z0-9_-]+$/;
const ADMIN_PATHS = new Set(['/admin/auth', '/broadcast', '/subscribers']);

function isAllowedAdminOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ADMIN_ORIGINS.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.run.app')) {
      return true;
    }
  } catch (e) {
    return false;
  }
  return false;
}

function buildCorsHeaders(request, path) {
  const origin = request.headers.get('Origin');
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  };

  if (ADMIN_PATHS.has(path)) {
    headers['Vary'] = 'Origin';
    if (origin && isAllowedAdminOrigin(origin)) {
      headers['Access-Control-Allow-Origin'] = origin;
    }
  } else {
    headers['Access-Control-Allow-Origin'] = '*';
  }

  return headers;
}

async function timingSafeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a.length || !b.length) {
    return false;
  }
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b))
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function isAllowedPushEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length === 0 || endpoint.length > 2048) {
    return false;
  }
  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch (e) {
    return false;
  }

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    host.includes(':')
  ) {
    return false;
  }

  if (ALLOWED_PUSH_HOSTS.includes(host)) {
    return true;
  }
  return ALLOWED_PUSH_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}

function sanitizeSubscription(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return null;
  }
  const endpoint = typeof input.endpoint === 'string' ? input.endpoint.trim() : '';
  if (!isAllowedPushEndpoint(endpoint)) {
    return null;
  }

  const keys = input.keys;
  if (!keys || typeof keys !== 'object') {
    return null;
  }
  const p256dh = typeof keys.p256dh === 'string' ? keys.p256dh.trim() : '';
  const auth = typeof keys.auth === 'string' ? keys.auth.trim() : '';

  if (
    p256dh.length < 20 || p256dh.length > 200 || !BASE64URL_REGEX.test(p256dh) ||
    auth.length < 12 || auth.length > 100 || !BASE64URL_REGEX.test(auth)
  ) {
    return null;
  }

  const expirationTime =
    typeof input.expirationTime === 'number' && Number.isFinite(input.expirationTime)
      ? input.expirationTime
      : null;

  return {
    endpoint,
    expirationTime,
    keys: { p256dh, auth }
  };
}

function sanitizeNotificationIcon(icon) {
  const defaultIcon = './images/favicon/web-app-manifest-192x192.png';
  if (typeof icon !== 'string') return defaultIcon;
  const trimmed = icon.trim();
  if (!trimmed || trimmed.length > 512) return defaultIcon;
  if (trimmed.startsWith('/') || trimmed.startsWith('./')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'yamlimobile.com' || parsed.hostname === 'www.yamlimobile.com')
    ) {
      return trimmed;
    }
  } catch (e) {
    return defaultIcon;
  }
  return defaultIcon;
}

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch (e) {
    return null;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const corsHeaders = buildCorsHeaders(request, path);
    const origin = request.headers.get('Origin');

    if (ADMIN_PATHS.has(path) && origin && !isAllowedAdminOrigin(origin)) {
      return new Response(JSON.stringify({ success: false, error: 'Origin not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const rateLimitBinding = path === '/admin/auth' || path === '/broadcast'
      ? 'ADMIN_RATE_LIMITER'
      : ['/subscribe', '/unsubscribe', '/translate', '/subscribers'].includes(path)
        ? 'API_RATE_LIMITER'
        : null;

    if (rateLimitBinding) {
      const rateLimitResponse = await enforceRateLimit(env, request, path, rateLimitBinding, corsHeaders);
      if (rateLimitResponse) return rateLimitResponse;
    }

    try {
      if (path === '/admin/auth' && request.method === 'POST') {
        if (!env.ADMIN_PASSWORD) {
          return jsonResponse({
            success: false,
            error: 'Admin authentication is not configured'
          }, 503, corsHeaders);
        }

        const payload = await parseJsonBody(request);
        if (!payload) {
          return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400, corsHeaders);
        }

        const isValid = await timingSafeEqualStrings(payload.adminPassword, env.ADMIN_PASSWORD);
        if (!isValid) {
          return jsonResponse({ success: false, error: 'Invalid admin password' }, 401, corsHeaders);
        }

        return jsonResponse({ success: true }, 200, corsHeaders);
      }

      // Subscribe endpoint - Store validated device subscription
      if (path === '/subscribe' && request.method === 'POST') {
        const rawBody = await parseJsonBody(request);
        const subscription = sanitizeSubscription(rawBody);
        if (!subscription) {
          return jsonResponse({
            success: false,
            error: 'Invalid push subscription payload'
          }, 400, corsHeaders);
        }

        const subId = crypto.randomUUID();
        await env.PUSH_SUBSCRIPTIONS.put(subId, JSON.stringify({
          ...subscription,
          createdAt: Date.now()
        }));

        return jsonResponse({
          success: true,
          id: subId,
          message: 'Subscribed successfully'
        }, 200, corsHeaders);
      }

      // Unsubscribe endpoint - Remove device subscription
      if (path === '/unsubscribe' && request.method === 'POST') {
        const body = await parseJsonBody(request);
        const id = body && typeof body.id === 'string' ? body.id.trim() : '';
        if (!UUID_REGEX.test(id)) {
          return jsonResponse({
            success: false,
            error: 'Invalid subscription identifier'
          }, 400, corsHeaders);
        }

        await env.PUSH_SUBSCRIPTIONS.delete(id);

        return jsonResponse({
          success: true,
          message: 'Unsubscribed successfully'
        }, 200, corsHeaders);
      }

      // Translate text without exposing the DeepL API key to the browser.
      if (path === '/translate' && request.method === 'POST') {
        if (!env.DEEPL_API_KEY) {
          return jsonResponse({
            success: false,
            error: 'Translation service is not configured'
          }, 503, corsHeaders);
        }

        const body = await parseJsonBody(request);
        if (!body) {
          return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400, corsHeaders);
        }

        const text = typeof body.text === 'string' ? body.text.trim() : '';
        const target = typeof body.target === 'string' ? body.target.trim() : '';
        const targetLanguages = {
          en: 'EN',
          de: 'DE',
          fr: 'FR',
          es: 'ES',
          'zh-CN': 'ZH',
          it: 'IT',
          ar: 'AR'
        };

        if (!text || text.length > 5000) {
          return jsonResponse({
            success: false,
            error: 'Text must contain between 1 and 5000 characters'
          }, 400, corsHeaders);
        }

        if (!Object.prototype.hasOwnProperty.call(targetLanguages, target)) {
          return jsonResponse({
            success: false,
            error: 'Unsupported target language'
          }, 400, corsHeaders);
        }

        const translationResponse = await fetch(
          'https://api-free.deepl.com/v2/translate',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `DeepL-Auth-Key ${env.DEEPL_API_KEY}`
            },
            body: JSON.stringify({
              text: [text],
              target_lang: targetLanguages[target]
            })
          }
        );

        if (!translationResponse.ok) {
          console.error('DeepL Translation API failed:', translationResponse.status);
          return jsonResponse({
            success: false,
            error: 'Translation provider unavailable'
          }, 502, corsHeaders);
        }

        const translation = await translationResponse.json();
        const result = translation.translations?.[0];

        if (!result?.text) {
          return jsonResponse({
            success: false,
            error: 'Translation provider returned no result'
          }, 502, corsHeaders);
        }

        return jsonResponse({
          success: true,
          translatedText: result.text,
          detectedLanguage: result.detected_source_language || null,
          target
        }, 200, corsHeaders);
      }

      // Broadcast endpoint - Send to all subscribers
      if (path === '/broadcast' && request.method === 'POST') {
        if (!env.ADMIN_PASSWORD) {
          return jsonResponse({
            success: false,
            error: 'Admin authentication is not configured'
          }, 503, corsHeaders);
        }

        const payload = await parseJsonBody(request);
        if (!payload) {
          return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400, corsHeaders);
        }

        const isValid = await timingSafeEqualStrings(payload.adminPassword, env.ADMIN_PASSWORD);
        if (!isValid) {
          return jsonResponse({ success: false, error: 'Invalid admin password' }, 401, corsHeaders);
        }

        const safeTitle = typeof payload.title === 'string' && payload.title.trim()
          ? payload.title.trim().slice(0, 120)
          : 'YamliMobile';
        const safeBody = typeof payload.body === 'string' && payload.body.trim()
          ? payload.body.trim().slice(0, 1000)
          : 'New notification';
        const safeIcon = sanitizeNotificationIcon(payload.icon);

        if (!env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) {
          return jsonResponse({
            success: false,
            error: 'Push notification keys are not configured'
          }, 503, corsHeaders);
        }

        // Get all subscriptions from KV
        const subscriptions = await env.PUSH_SUBSCRIPTIONS.list();
        const results = [];

        // Send to each subscriber
        for (const key of subscriptions.keys) {
          const subData = await env.PUSH_SUBSCRIPTIONS.get(key.name);
          if (!subData) continue;

          let subscription;
          try {
            subscription = sanitizeSubscription(JSON.parse(subData));
          } catch (e) {
            subscription = null;
          }

          if (!subscription) {
            await env.PUSH_SUBSCRIPTIONS.delete(key.name);
            results.push({ id: key.name, status: 'failed', error: 'Invalid stored subscription removed' });
            continue;
          }

          try {
            await sendPushNotification(subscription, {
              title: safeTitle,
              body: safeBody,
              icon: safeIcon
            }, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

            results.push({ id: key.name, status: 'sent' });
          } catch (err) {
            console.error(`Failed to send to ${key.name}:`, err.message);
            results.push({ id: key.name, status: 'failed', error: 'Delivery failed' });
            if (err.message.includes('410') || err.message.includes('404') ||
                err.message.includes('NotRegistered') || err.message.includes('InvalidRegistration')) {
              await env.PUSH_SUBSCRIPTIONS.delete(key.name);
            }
          }
        }

        return jsonResponse({
          success: true,
          sent: results.filter(r => r.status === 'sent').length,
          failed: results.filter(r => r.status === 'failed').length,
          results
        }, 200, corsHeaders);
      }

      // Get subscription count
      if (path === '/subscribers' && request.method === 'GET') {
        const subscriptions = await env.PUSH_SUBSCRIPTIONS.list();

        return jsonResponse({
          count: subscriptions.keys.length
        }, 200, corsHeaders);
      }

      // Default response
      return new Response('YamliMobile Push Notification API', {
        status: 200,
        headers: corsHeaders
      });

    } catch (error) {
      console.error('Worker internal error:', error);
      return jsonResponse({
        success: false,
        error: 'Internal server error'
      }, 500, corsHeaders);
    }
  }
};

async function enforceRateLimit(env, request, path, bindingName, corsHeaders) {
  const rateLimiter = env[bindingName];
  if (!rateLimiter) {
    return jsonResponse({
      success: false,
      error: 'Rate limiting is not configured'
    }, 503, corsHeaders);
  }

  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  const { success } = await rateLimiter.limit({ key: `${path}:${clientIp}` });
  if (success) return null;

  return jsonResponse({ success: false, error: 'Rate limit exceeded' }, 429, corsHeaders);
}

function jsonResponse(payload, status = 200, corsHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Send Web Push notification using Web Crypto API
async function sendPushNotification(subscription, payload, vapidPublicKey, vapidPrivateKey) {
  const endpoint = subscription.endpoint;
  if (!isAllowedPushEndpoint(endpoint)) {
    throw new Error('Blocked invalid push endpoint');
  }

  const p256dh = subscription.keys?.p256dh;
  const auth = subscription.keys?.auth;

  if (!p256dh || !auth) {
    throw new Error('Invalid subscription keys');
  }

  const vapidHeaders = await createVapidAuth(
    'mailto:admin@yamlimobile.com',
    vapidPublicKey,
    vapidPrivateKey,
    endpoint
  );

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'TTL': '60',
      'Urgency': 'normal',
      ...vapidHeaders
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Push failed: ${response.status}`);
  }

  return response;
}

// Create VAPID Authorization header
async function createVapidAuth(subject, publicKey, privateKey, endpoint) {
  const origin = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 43200; // 12 hours

  const header = { typ: 'JWT', alg: 'ES256' };
  const payload = {
    sub: subject,
    aud: origin,
    exp: exp
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const signature = await signES256(signingInput, privateKey, publicKey);
  const jwt = `${signingInput}.${signature}`;

  return {
    'Authorization': `WebPush ${jwt}`,
    'Crypto-Key': `p256ecdsa=${publicKey}`
  };
}

// Sign data with ES256 (ECDSA using P-256 and SHA-256)
async function signES256(data, privateKeyBase64, publicKeyBase64) {
  try {
    const jwk = await createJWKFromPrivateKey(privateKeyBase64, publicKeyBase64);

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign']
    );

    const encoder = new TextEncoder();
    const signature = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      cryptoKey,
      encoder.encode(data)
    );

    return arrayBufferToBase64Url(signature);
  } catch (err) {
    console.error('Signing failed:', err);
    throw new Error('Failed to sign VAPID JWT');
  }
}

// Create JWK from VAPID keypair
async function createJWKFromPrivateKey(privateKeyBase64, publicKeyBase64) {
  const pubKey = publicKeyBase64 || 'BL6iSz-YuFdNzbBS7rVLzmJDw0mNiNX-uKXDuPTuPoDXI6qAZiErTQ04FmuD_zoZRXGCaFKrj74OIqcclUgs6Vk';
  const publicKeyBytes = base64UrlToUint8Array(pubKey);

  // Uncompressed format: 0x04 || x (32 bytes) || y (32 bytes)
  if (publicKeyBytes[0] !== 0x04) {
    throw new Error('Unexpected public key format');
  }

  const x = arrayBufferToBase64Url(publicKeyBytes.slice(1, 33));
  const y = arrayBufferToBase64Url(publicKeyBytes.slice(33, 65));

  return {
    kty: 'EC',
    crv: 'P-256',
    d: privateKeyBase64,
    x: x,
    y: y,
    ext: true
  };
}

// Utility functions
function base64UrlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64UrlToUint8Array(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - base64.length % 4) % 4);
  const base64Padded = base64 + padding;
  const binary = atob(base64Padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
