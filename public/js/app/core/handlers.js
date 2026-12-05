import { buildReservationRange } from '../shared.js';

export function bindHandlers(ctx) {
  const {
    elements,
    api,
    setCurrentUser,
    getCurrentUser,
    applyRoleView,
    connectSse,
    showMessage,
    refreshChargers,
    refreshMyReservations,
    refreshAdminReservations,
    searchUsers,
    closeSse
  } = ctx;

  elements.registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          firstName: fd.get('firstName'),
          lastName: fd.get('lastName'),
          email: fd.get('email'),
          password: fd.get('password')
        })
      });
      showMessage('Konto utworzone, teraz się zaloguj');
      e.target.reset();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  elements.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const user = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: fd.get('email'),
          password: fd.get('password')
        })
      });

      setCurrentUser(user);
      applyRoleView();
      connectSse();
      await refreshChargers();
      if (getCurrentUser().role === 'user') await refreshMyReservations();
      if (getCurrentUser().role === 'admin') {
        await refreshAdminReservations();
        await searchUsers('');
      }
      showMessage('Zalogowano');
      e.target.reset();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  elements.logoutBtn.addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
      closeSse();
      setCurrentUser(null);
      applyRoleView();
      showMessage('Wylogowano');
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  elements.updateEmailForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const user = await api('/api/users/me/email', {
        method: 'PATCH',
        body: JSON.stringify({
          email: fd.get('email')
        })
      });
      setCurrentUser(user);
      applyRoleView();
      showMessage('Adres e-mail został zaktualizowany');
      e.target.reset();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  elements.reservationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const { startAt, endAt } = buildReservationRange(fd.get('day'), fd.get('startTime'), fd.get('durationMinutes'));

      await api('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          chargerId: Number(fd.get('chargerId')),
          startAt,
          endAt
        })
      });
      showMessage('Rezerwacja utworzona');
      await refreshMyReservations();
      await refreshChargers();
      e.target.reset();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  elements.searchUsersForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await searchUsers(fd.get('search') || '');
    } catch (err) {
      showMessage(err.message, true);
    }
  });
}
