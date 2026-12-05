import { roleLabel, textElement } from '../shared.js';

export async function renderUsers(ctx, search = '') {
  const { elements, api, showMessage } = ctx;
  const data = await api(`/api/admin/users?search=${encodeURIComponent(search)}`);
  elements.adminUsersEl.replaceChildren();

  data.items.forEach((u) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.append(
      textElement('span', `#${u.id}`),
      textElement('span', `${u.firstName} ${u.lastName}`),
      textElement('span', u.email),
      textElement('span', roleLabel(u.role))
    );

    if (u.role !== 'admin') {
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Usuń użytkownika';
      delBtn.className = 'danger';
      delBtn.onclick = async () => {
        try {
          await api(`/api/admin/users/${u.id}`, { method: 'DELETE' });
          showMessage('Użytkownik usunięty');
          await ctx.searchUsers(search);
          await ctx.refreshAdminReservations();
        } catch (e) {
          showMessage(e.message, true);
        }
      };
      row.appendChild(delBtn);
    }

    elements.adminUsersEl.appendChild(row);
  });
}
