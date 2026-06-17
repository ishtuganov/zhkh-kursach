export function getServiceById(services, id) {
  return services.find(s => s.id === id);
}

export function getAccountById(accounts, id) {
  return accounts.find(a => a.id === id);
}

export function formatMoney(val) {
  return (val || 0).toFixed(2);
}