export function getElements() {
  return {
    msg: document.getElementById('msg'),
    authInfo: document.getElementById('authInfo'),
    authSection: document.getElementById('authSection'),
    chargersSection: document.getElementById('chargersSection'),
    userSection: document.getElementById('userSection'),
    adminSection: document.getElementById('adminSection'),
    actionsSection: document.getElementById('actionsSection'),
    chargersEl: document.getElementById('chargers'),
    myReservationsEl: document.getElementById('myReservations'),
    adminReservationsEl: document.getElementById('adminReservations'),
    adminUsersEl: document.getElementById('adminUsers'),
    registerForm: document.getElementById('registerForm'),
    loginForm: document.getElementById('loginForm'),
    logoutBtn: document.getElementById('logoutBtn'),
    updateEmailForm: document.getElementById('updateEmailForm'),
    reservationForm: document.getElementById('reservationForm'),
    searchUsersForm: document.getElementById('searchUsersForm')
  };
}
