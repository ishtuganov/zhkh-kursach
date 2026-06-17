const BASE_URL = 'http://localhost:8080/api';

let authHeader = null;

export function setCredentials(username, password) {
    authHeader = 'Basic ' + btoa(username + ':' + password);
}

export function clearCredentials() {
    authHeader = null;
}

export async function request(path, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(authHeader ? { 'Authorization': authHeader } : {}),
        ...options.headers,
    };

    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers,
    });

    if (response.status === 401) {
        clearCredentials();
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('credentials');
        throw new Error('Сессия истекла. Пожалуйста, войдите заново.');
    }

    if (!response.ok) {
        const text = await response.text();
        throw new Error(text || `Ошибка ${response.status}`);
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

export const api = {
    login: async (username, password) => {
        const response = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });

        if (!response.ok) {
            const text = await response.text();
            throw new Error(text || 'Ошибка входа');
        }

        const user = await response.json();
        setCredentials(username, password);
        return user;
    },

    getEmailDomains: () => request('/auth/email-domains'),

    getAccounts: () => request('/accounts'),
    getAccount: (id) => request(`/accounts/${id}`),
    searchAccounts: (query) => request(`/accounts/search?query=${encodeURIComponent(query)}`),
    createAccount: (account) => request('/accounts', { method: 'POST', body: JSON.stringify(account) }),
    updateAccount: (id, account) => request(`/accounts/${id}`, { method: 'PUT', body: JSON.stringify(account) }),
    deleteAccount: (id) => request(`/accounts/${id}`, { method: 'DELETE' }),

    getServices: () => request('/services'),
    getService: (id) => request(`/services/${id}`),
    createService: (service) => request('/services', { method: 'POST', body: JSON.stringify(service) }),
    updateService: (id, service) => request(`/services/${id}`, { method: 'PUT', body: JSON.stringify(service) }),
    deleteService: (id) => request(`/services/${id}`, { method: 'DELETE' }),

    getTariffs: (serviceId) => request(`/services/${serviceId}/tariffs`),
    createTariff: (serviceId, tariff) => request(`/services/${serviceId}/tariffs`, { method: 'POST', body: JSON.stringify(tariff) }),
    updateTariff: (serviceId, tariffId, tariff) => request(`/services/${serviceId}/tariffs/${tariffId}`, { method: 'PUT', body: JSON.stringify(tariff) }),
    deleteTariff: (serviceId, tariffId) => request(`/services/${serviceId}/tariffs/${tariffId}`, { method: 'DELETE' }),
    getAllReadings: () => request('/readings/all'),
    getReadings: (accountId, serviceId, type) =>
        request(`/readings?accountId=${accountId}&serviceId=${serviceId}&type=${type || 'ИПУ'}`),
    saveReading: (reading) => request('/readings', { method: 'POST', body: JSON.stringify(reading) }),
    saveReadingsBatch: (readings) => request('/readings/batch', { method: 'POST', body: JSON.stringify(readings) }),
    validateODPU: (accountId, serviceId, value, month) =>
        request(`/readings/validate-odpu?accountId=${accountId}&serviceId=${serviceId}&value=${value}&month=${month}`),

    sendEPDEmail: (data) => request('/epd/send-email', { method: 'POST', body: JSON.stringify(data) }),
    updateEpdFile: (accountId, epdFile) => request(`/accounts/${accountId}/epd-file`, { method: 'PUT', body: JSON.stringify({ epdFile }) }),

    runCalculation: (period, house) =>
        request('/calculations', { method: 'POST', body: JSON.stringify({ period, house }) }),
    canEditReading: (accountId, serviceId, type, month) =>
        request(`/readings/can-edit?accountId=${accountId}&serviceId=${serviceId}&type=${type}&month=${month}`),
    getRecalculations: () => request('/recalculations'),
    getRecalculationsByAccount: (accountId) => request(`/recalculations/account/${accountId}`),
    createRecalculation: (data) => request('/recalculations', { method: 'POST', body: JSON.stringify(data) }),
    approveRecalculation: (id) => request(`/recalculations/${id}/approve`, { method: 'PUT' }),

    getAudit: () => request('/audit'),
    searchAudit: (query) => request(`/audit/search?query=${encodeURIComponent(query)}`),
};