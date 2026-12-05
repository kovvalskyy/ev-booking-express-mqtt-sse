import { localDate, reservationStatusLabel, textElement } from '../shared.js';

function appendReservationDetails(row, reservation) {
  row.append(
    textElement('span', `Ładowarka: ${reservation.chargerId}`),
    textElement('span', `${localDate(reservation.startAt)} - ${localDate(reservation.endAt)}`),
    textElement('span', reservationStatusLabel(reservation.status), `badge ${reservation.status}`)
  );
}

export async function renderMyReservations(ctx) {
  const { elements, api, showMessage } = ctx;
  const rows = await api('/api/reservations/me');
  elements.myReservationsEl.replaceChildren();

  rows.forEach((r) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.append(textElement('span', `#${r.id}`));
    appendReservationDetails(row, r);

    if (r.status === 'active') {
      const cancelBtn = document.createElement('button');
      cancelBtn.textContent = 'Anuluj';
      cancelBtn.className = 'danger';
      cancelBtn.onclick = async () => {
        try {
          await api(`/api/reservations/${r.id}/cancel`, { method: 'PATCH' });
          showMessage('Rezerwacja anulowana');
          await ctx.refreshMyReservations();
          await ctx.refreshChargers();
        } catch (e) {
          showMessage(e.message, true);
        }
      };
      row.appendChild(cancelBtn);
    }

    elements.myReservationsEl.appendChild(row);
  });
}

export async function renderAdminReservations(ctx) {
  const { elements, api, showMessage } = ctx;
  const rows = await api('/api/admin/reservations');
  elements.adminReservationsEl.replaceChildren();

  rows.forEach((r) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.append(
      textElement('span', `#${r.id}`),
      textElement('span', `${r.firstName} ${r.lastName} (${r.email})`)
    );
    appendReservationDetails(row, r);

    if (r.status === 'active') {
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Anuluj (admin)';
      delBtn.className = 'danger';
      delBtn.onclick = async () => {
        try {
          await api(`/api/admin/reservations/${r.id}`, { method: 'DELETE' });
          showMessage('Rezerwacja anulowana przez administratora');
          await ctx.refreshAdminReservations();
          await ctx.refreshChargers();
        } catch (e) {
          showMessage(e.message, true);
        }
      };
      row.appendChild(delBtn);
    }

    elements.adminReservationsEl.appendChild(row);
  });
}
