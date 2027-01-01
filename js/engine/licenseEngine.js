// License & Screen-Protection Engine
// Set DEMO_MODE_ENABLED = false for production release builds after connecting Firebase/Supabase.
export const LICENSE_CONFIG = {
  DEMO_MODE_ENABLED: true,
  DEMO_KEY: 'HSSC-2026-DEMO',
  KEY_REGEX: /^HSSC-[A-Z0-9]{4}-[A-Z0-9]{4}$/,
};

export function normalizeLicenseKey(input = '') {
  return String(input || '').trim().toUpperCase();
}

export function isValidKeyFormat(key = '') {
  return LICENSE_CONFIG.KEY_REGEX.test(normalizeLicenseKey(key));
}

export async function getDeviceId() {
  try {
    const capDevice = window?.Capacitor?.Plugins?.Device;
    if (capDevice && typeof capDevice.getId === 'function') {
      const res = await capDevice.getId();
      if (res?.identifier) return `AND-${String(res.identifier).slice(0, 12).toUpperCase()}`;
    }
  } catch {
    // Fallback to persistent web device fingerprint for browser PWA testing
  }
  const storageKey = 'hssc_device_id_v1';
  let id = '';
  try {
    id = localStorage.getItem(storageKey) || '';
    if (!id) {
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      const rand2 = Math.random().toString(36).slice(2, 6).toUpperCase();
      id = `WEB-${rand}-${rand2}`;
      localStorage.setItem(storageKey, id);
    }
  } catch {
    id = 'OFFLINE-DEV-0001';
  }
  return id;
}

export async function verifyAndBindKey(rawKey, deviceId) {
  const key = normalizeLicenseKey(rawKey);
  if (!isValidKeyFormat(key)) {
    return {
      ok: false,
      reason: 'Invalid format. Use HSSC-XXXX-XXXX (12 characters).',
    };
  }

  if (LICENSE_CONFIG.DEMO_MODE_ENABLED && key === LICENSE_CONFIG.DEMO_KEY) {
    return {
      ok: true,
      mode: 'demo',
      license: {
        key,
        deviceId,
        mode: 'demo',
        activatedAt: new Date().toISOString(),
        signature: btoa(`${key}|${deviceId}|DEMO`).slice(0, 24),
      },
    };
  }

  // Hook for live Firebase/Supabase verification when backend URL is connected.
  return {
    ok: false,
    reason: LICENSE_CONFIG.DEMO_MODE_ENABLED
      ? `Live verification server not connected yet. Use demo key ${LICENSE_CONFIG.DEMO_KEY} for testing.`
      : 'Unable to verify license key with server. Please check your connection.',
  };
}

export async function setScreenProtection(enabled) {
  try {
    const ps = window?.Capacitor?.Plugins?.PrivacyScreen;
    if (ps) {
      if (enabled && typeof ps.enable === 'function') await ps.enable();
      if (!enabled && typeof ps.disable === 'function') await ps.disable();
      return true;
    }
  } catch {
    // Non-native browser environment — graceful no-op
  }
  return false;
}
