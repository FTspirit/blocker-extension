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

function refresh() {
  chrome.runtime.sendMessage({ type: 'getState' }, (resp) => {
    if (!resp) return;
    renderList(resp.domains || []);
    setEnabledUI(resp.enabled);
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

// init
refresh();
