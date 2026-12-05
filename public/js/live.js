import { textElement } from './app/shared.js';

const authInfo = document.getElementById('authInfo');
const connStatus = document.getElementById('connStatus');
const sseLog = document.getElementById('sseLog');
const mqttLog = document.getElementById('mqttLog');
const clearBtn = document.getElementById('clearBtn');

let eventSource = null;

function addLog(container, title, payload) {
  const row = document.createElement('div');
  row.className = 'row';

  const time = new Date().toLocaleTimeString();
  const pretty = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);

  const details = textElement('pre', pretty);
  details.style.margin = '0';
  details.style.whiteSpace = 'pre-wrap';
  row.append(textElement('strong', `[${time}] ${title}`), details);

  container.prepend(row);
  while (container.children.length > 100) {
    container.removeChild(container.lastChild);
  }
}

async function api(path) {
  const res = await fetch(path, { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Brak autoryzacji');
  return data;
}

async function loadUser() {
  try {
    const user = await api('/api/auth/me');
    authInfo.textContent = `Zalogowany: ${user.firstName} ${user.lastName} (${user.role})`;
  } catch {
    authInfo.textContent = 'Tryb gościa (bez logowania)';
  }
}

function connect() {
  if (eventSource) eventSource.close();

  eventSource = new EventSource('/api/events', { withCredentials: true });

  eventSource.onopen = () => {
    connStatus.textContent = 'Połączono z SSE';
  };

  eventSource.onerror = () => {
    connStatus.textContent = 'Błąd połączenia SSE (sprawdź logowanie i serwer)';
  };

  eventSource.addEventListener('hello', (e) => {
    addLog(sseLog, 'hello', JSON.parse(e.data));
  });

  eventSource.addEventListener('charger_status', (e) => {
    addLog(sseLog, 'charger_status', JSON.parse(e.data));
  });

  eventSource.addEventListener('reservation', (e) => {
    addLog(sseLog, 'reservation', JSON.parse(e.data));
  });

  eventSource.addEventListener('admin_action', (e) => {
    addLog(sseLog, 'admin_action', JSON.parse(e.data));
  });

  eventSource.addEventListener('mqtt_message', (e) => {
    addLog(mqttLog, 'mqtt_message', JSON.parse(e.data));
  });
}

clearBtn.addEventListener('click', () => {
  sseLog.replaceChildren();
  mqttLog.replaceChildren();
});

(async () => {
  await loadUser();
  connect();
})();
