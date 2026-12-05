import { chargerStatusLabel, textElement } from '../shared.js';

export async function renderChargers(ctx) {
  const { elements, api, getCurrentUser, showMessage } = ctx;
  const chargers = await api('/api/chargers');
  elements.chargersEl.replaceChildren();

  chargers.forEach((c) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.append(
      textElement('strong', `Ładowarka #${c.id}`),
      textElement('span', chargerStatusLabel(c.status), `badge ${c.status}`)
    );

    if (getCurrentUser()?.role === 'admin') {
      const onBtn = document.createElement('button');
      onBtn.textContent = 'Włącz';
      onBtn.className = 'secondary';
      onBtn.disabled = c.status === 'on' || c.status === 'occupied';
      if (onBtn.disabled) onBtn.title = 'Ładowarka jest już włączona lub zajęta';
      onBtn.onclick = async () => {
        try {
          await api(`/api/admin/chargers/${c.id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'on' })
          });
          showMessage(`Ładowarka #${c.id} została włączona`);
          await ctx.refreshChargers();
        } catch (e) {
          showMessage(e.message, true);
        }
      };

      const offBtn = document.createElement('button');
      offBtn.textContent = 'Wyłącz';
      offBtn.className = 'danger';
      offBtn.disabled = c.status === 'off';
      if (offBtn.disabled) offBtn.title = 'Ładowarka jest już wyłączona';
      offBtn.onclick = async () => {
        try {
          await api(`/api/admin/chargers/${c.id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'off' })
          });
          showMessage(`Ładowarka #${c.id} została wyłączona`);
          await ctx.refreshChargers();
        } catch (e) {
          showMessage(e.message, true);
        }
      };

      row.appendChild(onBtn);
      row.appendChild(offBtn);
    }

    elements.chargersEl.appendChild(row);
  });
}
