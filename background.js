const DEFAULT_DOMAINS = ["facebook.com", "fb.com"];
const KEY_DOMAINS = 'blocked_domains';
const KEY_ENABLED = 'enabled';

function normalizeDomain(input) {
  return input.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
}

function buildRules(domains) {
  const rules = [];
  domains.forEach((d, i) => {
    const id = i + 1;
    rules.push({
      id,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: `||${d}^`,
        resourceTypes: ['main_frame']
      }
    });
  });
  return rules;
}

function applyRulesFromStorage() {
  chrome.storage.local.get([KEY_DOMAINS, KEY_ENABLED], (res) => {
    const domains = res[KEY_DOMAINS] || [];
    const enabled = (typeof res[KEY_ENABLED] === 'undefined') ? true : !!res[KEY_ENABLED];

    chrome.declarativeNetRequest.getDynamicRules((existing) => {
      const existingIds = (existing || []).map(r => r.id);
      const newRules = enabled ? buildRules(domains) : [];

      chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: existingIds, addRules: newRules }, () => {
        if (chrome.runtime.lastError) {
          console.error('updateDynamicRules error:', chrome.runtime.lastError);
        } else {
          console.log('Dynamic rules updated. Enabled=', enabled, 'rules=', newRules);
        }
      });
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get([KEY_DOMAINS, KEY_ENABLED], (res) => {
    if (!res[KEY_DOMAINS]) {
      chrome.storage.local.set({ [KEY_DOMAINS]: DEFAULT_DOMAINS });
    }
    if (typeof res[KEY_ENABLED] === 'undefined') {
      chrome.storage.local.set({ [KEY_ENABLED]: true });
    }
    applyRulesFromStorage();
  });
});

chrome.runtime.onStartup.addListener(() => {
  applyRulesFromStorage();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'getState') {
    chrome.storage.local.get([KEY_DOMAINS, KEY_ENABLED], (res) => {
      sendResponse({ domains: res[KEY_DOMAINS] || [], enabled: (typeof res[KEY_ENABLED] === 'undefined') ? true : !!res[KEY_ENABLED] });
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
});
