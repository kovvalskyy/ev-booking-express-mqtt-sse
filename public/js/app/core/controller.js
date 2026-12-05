import { api, showMessage as baseShowMessage } from '../shared.js';
import { createRenderer } from '../render/index.js';
import { getElements } from './elements.js';
import { applyRoleView as applyRoleViewImpl } from './ui.js';
import { bindHandlers } from './handlers.js';

export function initApp() {
  const elements = getElements();

  let currentUser = null;
  let eventSource = null;

  const showMessage = (text, isError = false) => baseShowMessage(elements.msg, text, isError);
  const getCurrentUser = () => currentUser;
  const setCurrentUser = (user) => {
    currentUser = user;
  };

  let renderer;
  const refreshChargers = async () => renderer.renderChargers();
  const refreshMyReservations = async () => renderer.renderMyReservations();
  const refreshAdminReservations = async () => renderer.renderAdminReservations();
  const searchUsers = async (query) => renderer.renderUsers(query);

  const context = {
    elements,
    api,
    getCurrentUser,
    showMessage,
    refreshChargers,
    refreshMyReservations,
    refreshAdminReservations,
    searchUsers
  };

  renderer = createRenderer(context);

  const applyRoleView = () => applyRoleViewImpl(elements, currentUser);

  const closeSse = () => {
    if (eventSource) eventSource.close();
    eventSource = null;
  };

  const connectSse = () => {
    closeSse();
    eventSource = new EventSource('/api/events', { withCredentials: true });
    eventSource.addEventListener('charger_status', refreshChargers);
    eventSource.addEventListener('reservation', async () => {
      await refreshChargers();
      if (currentUser?.role === 'user') await refreshMyReservations();
      if (currentUser?.role === 'admin') await refreshAdminReservations();
    });
  };

  const loadSession = async () => {
    try {
      currentUser = await api('/api/auth/me');
      applyRoleView();
      connectSse();
      await refreshChargers();

      if (currentUser.role === 'user') {
        await refreshMyReservations();
      }
      if (currentUser.role === 'admin') {
        await refreshAdminReservations();
        await searchUsers('');
      }
    } catch {
      currentUser = null;
      applyRoleView();
    }
  };

  bindHandlers({
    elements,
    api,
    setCurrentUser,
    getCurrentUser,
    applyRoleView,
    connectSse,
    closeSse,
    showMessage,
    refreshChargers,
    refreshMyReservations,
    refreshAdminReservations,
    searchUsers
  });

  loadSession();
}

