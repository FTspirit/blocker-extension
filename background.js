const DEFAULT_DOMAINS = ["facebook.com", "fb.com"];
const KEY_DOMAINS = 'blocked_domains';
const KEY_ENABLED = 'enabled';
const KEY_MODE = 'mode'; // 'block' | 'redirect' | 'page'
const KEY_REDIRECT_URL = 'redirect_url'; // used when mode === 'redirect'

function normalizeDomain(input) {
  return input.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
}

function buildRules(domains, mode = 'redirect', redirectUrl = 'https://leetcode.com') {
  const rules = [];
  domains.forEach((d, i) => {
    const id = i + 1;
    let action = { type: 'block' };
    if (mode === 'redirect') {
      action = { type: 'redirect', redirect: { url: redirectUrl } };
    } else if (mode === 'page') {
      action = { type: 'redirect', redirect: { extensionPath: '/blocked.html' } };
    }

    rules.push({
      id,
      priority: 1,
      action,
      condition: {
        requestDomains: [d, `www.${d}`],
        resourceTypes: ['main_frame']
      }
    });
  });
  return rules;
}

function applyRulesFromStorage() {
  chrome.storage.local.get([KEY_DOMAINS, KEY_ENABLED, KEY_MODE, KEY_REDIRECT_URL], (res) => {
    const domains = res[KEY_DOMAINS] || [];
    const enabled = (typeof res[KEY_ENABLED] === 'undefined') ? true : !!res[KEY_ENABLED];
    const mode = res[KEY_MODE] || 'redirect';
    const redirectUrl = res[KEY_REDIRECT_URL] || 'https://leetcode.com';

    chrome.declarativeNetRequest.getDynamicRules((existing) => {
      const existingIds = (existing || []).map(r => r.id);
      const newRules = enabled ? buildRules(domains, mode, redirectUrl) : [];

      chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: existingIds, addRules: newRules }, () => {
        if (chrome.runtime.lastError) {
          console.error('updateDynamicRules error:', chrome.runtime.lastError);
        } else {
          console.log('Dynamic rules updated. Enabled=', enabled, 'mode=', mode, 'rules=', newRules);
        }
      });
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get([KEY_DOMAINS, KEY_ENABLED, KEY_MODE, KEY_REDIRECT_URL], (res) => {
    if (!res[KEY_DOMAINS]) {
      chrome.storage.local.set({ [KEY_DOMAINS]: DEFAULT_DOMAINS });
    }
    if (typeof res[KEY_ENABLED] === 'undefined') {
      chrome.storage.local.set({ [KEY_ENABLED]: true });
    }
    if (!res[KEY_MODE]) {
      chrome.storage.local.set({ [KEY_MODE]: 'redirect' });
    }
    if (!res[KEY_REDIRECT_URL]) {
      chrome.storage.local.set({ [KEY_REDIRECT_URL]: 'https://leetcode.com' });
    }
    applyRulesFromStorage();
  });
});

chrome.runtime.onStartup.addListener(() => {
  applyRulesFromStorage();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'getState') {
    chrome.storage.local.get([KEY_DOMAINS, KEY_ENABLED, KEY_MODE, KEY_REDIRECT_URL], (res) => {
      sendResponse({
        domains: res[KEY_DOMAINS] || [],
        enabled: (typeof res[KEY_ENABLED] === 'undefined') ? true : !!res[KEY_ENABLED],
        mode: res[KEY_MODE] || 'redirect',
        redirectUrl: res[KEY_REDIRECT_URL] || 'https://leetcode.com'
      });
    });
    return true;
  }

  if (msg && msg.type === 'addDomain') {
    const domain = normalizeDomain(msg.domain || '');
    if (!domain) {
      sendResponse({ ok: false, error: 'empty' });
      return;
    }
    chrome.storage.local.get([KEY_DOMAINS], (res) => {
      const domains = res[KEY_DOMAINS] || [];
      if (!domains.includes(domain)) {
        domains.push(domain);
        chrome.storage.local.set({ [KEY_DOMAINS]: domains }, () => {
          applyRulesFromStorage();
          sendResponse({ ok: true, domains });
        });
      } else {
        sendResponse({ ok: true, domains });
      }
    });
    return true;
  }

  if (msg && msg.type === 'removeDomain') {
    const domain = normalizeDomain(msg.domain || '');
    chrome.storage.local.get([KEY_DOMAINS], (res) => {
      let domains = res[KEY_DOMAINS] || [];
      domains = domains.filter(d => d !== domain);
      chrome.storage.local.set({ [KEY_DOMAINS]: domains }, () => {
        applyRulesFromStorage();
        sendResponse({ ok: true, domains });
      });
    });
    return true;
  }

  if (msg && msg.type === 'setEnabled') {
    chrome.storage.local.set({ [KEY_ENABLED]: !!msg.enabled }, () => {
      applyRulesFromStorage();
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg && msg.type === 'setMode') {
    const mode = msg.mode || 'redirect';
    chrome.storage.local.set({ [KEY_MODE]: mode }, () => {
      applyRulesFromStorage();
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg && msg.type === 'setRedirectUrl') {
    const url = msg.url || 'https://leetcode.com';
    chrome.storage.local.set({ [KEY_REDIRECT_URL]: url }, () => {
      applyRulesFromStorage();
      sendResponse({ ok: true });
    });
    return true;
  }
});
