import { roleLabel } from '../shared.js';

export function applyRoleView(elements, currentUser) {
  const loggedIn = !!currentUser;
  elements.authSection.classList.toggle('hidden', loggedIn);
  elements.chargersSection.classList.toggle('hidden', !loggedIn);
  elements.actionsSection.classList.toggle('hidden', !loggedIn);

  const isUser = currentUser?.role === 'user';
  const isAdmin = currentUser?.role === 'admin';

  elements.userSection.classList.toggle('hidden', !isUser);
  elements.adminSection.classList.toggle('hidden', !isAdmin);

  elements.authInfo.textContent = loggedIn
    ? `Zalogowany: ${currentUser.firstName} ${currentUser.lastName} (${roleLabel(currentUser.role)})`
    : 'Niezalogowany';
}
