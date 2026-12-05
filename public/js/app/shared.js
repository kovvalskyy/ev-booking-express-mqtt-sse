export function showMessage(msgEl, text, isError = false) {
  msgEl.textContent = text;
  msgEl.style.color = isError ? '#b00020' : '#154406';
}

export function textElement(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

export async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Błąd żądania');
  return data;
}

export function buildReservationRange(day, startTime, durationMinutes) {
  const startLocal = new Date(`${day}T${startTime}`);
  if (Number.isNaN(startLocal.getTime())) {
    throw new Error('Niepoprawna data lub godzina');
  }

  if (startLocal.getTime() <= Date.now()) {
    throw new Error('Początek rezerwacji musi być w przyszłości');
  }

  const duration = Number(durationMinutes);
  if (!Number.isInteger(duration) || duration < 30 || duration > 180) {
    throw new Error('Czas trwania musi być w zakresie 30-180 minut');
  }

  const startAt = startLocal.toISOString();
  const endAt = new Date(startLocal.getTime() + duration * 60000).toISOString();
  if (startAt.slice(0, 10) !== endAt.slice(0, 10)) {
    throw new Error('Rezerwacja musi mieścić się w jednym dniu UTC');
  }

  return { startAt, endAt };
}

export function localDate(iso) {
  return new Date(iso).toLocaleString();
}

export function chargerStatusLabel(status) {
  if (status === 'on') return 'włączona';
  if (status === 'off') return 'wyłączona';
  if (status === 'occupied') return 'zajęta';
  return status;
}

export function reservationStatusLabel(status) {
  if (status === 'active') return 'aktywna';
  if (status === 'canceled') return 'anulowana';
  if (status === 'finished') return 'zakończona';
  return status;
}

export function roleLabel(role) {
  if (role === 'admin') return 'administrator';
  if (role === 'user') return 'użytkownik';
  return role;
}
