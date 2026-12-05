import { renderChargers as renderChargersImpl } from './chargers.js';
import { renderMyReservations as renderMyReservationsImpl, renderAdminReservations as renderAdminReservationsImpl } from './reservations.js';
import { renderUsers as renderUsersImpl } from './users.js';

export function createRenderer(ctx) {
  return {
    renderChargers: () => renderChargersImpl(ctx),
    renderMyReservations: () => renderMyReservationsImpl(ctx),
    renderAdminReservations: () => renderAdminReservationsImpl(ctx),
    renderUsers: (search = '') => renderUsersImpl(ctx, search)
  };
}
