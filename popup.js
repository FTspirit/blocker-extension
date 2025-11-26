function qs(sel) { return document.querySelector(sel); }

function renderList(domains) {
  const ul = qs('#domainsList');
  ul.innerHTML = '';
  if (!domains || domains.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No domains blocked yet.';
    ul.appendChild(li);
    return;
  }
  domains.forEach(d => {
    const li = document.createElement('li');
    li.textContent = d;
    const btn = document.createElement('button');
    btn.textContent = 'Remove';
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'removeDomain', domain: d }, (resp) => {
        refresh();
      });
    });
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

function setEnabledUI(enabled) {
  qs('#toggleEnabled').checked = !!enabled;
  qs('#status').textContent = enabled ? 'Blocking enabled' : 'Blocking disabled';
}

function setModeUI(mode, redirectUrl) {
  qs('#modeSelect').value = mode || 'redirect';
  qs('#redirectInput').value = redirectUrl || '';
  // show/hide redirect input depending on mode
  qs('.redirect').style.display = (mode === 'redirect') ? 'flex' : 'none';
}

function refresh() {
  chrome.runtime.sendMessage({ type: 'getState' }, (resp) => {
    if (!resp) return;
    renderList(resp.domains || []);
    setEnabledUI(resp.enabled);
    setModeUI(resp.mode, resp.redirectUrl);
  });
}

qs('#addBtn').addEventListener('click', () => {
  const v = qs('#domainInput').value;
  if (!v) return;
  chrome.runtime.sendMessage({ type: 'addDomain', domain: v }, (resp) => {
    qs('#domainInput').value = '';
    refresh();
  });
});

qs('#toggleEnabled').addEventListener('change', (e) => {
  chrome.runtime.sendMessage({ type: 'setEnabled', enabled: e.target.checked }, (resp) => {
    refresh();
  });
});

qs('#modeSelect').addEventListener('change', (e) => {
  const mode = e.target.value;
  chrome.runtime.sendMessage({ type: 'setMode', mode }, (resp) => {
    refresh();
  });
});

qs('#saveRedirect').addEventListener('click', () => {
  const url = qs('#redirectInput').value || 'https://leetcode.com';
  chrome.runtime.sendMessage({ type: 'setRedirectUrl', url }, (resp) => {
    refresh();
  });
});

// init
refresh();
