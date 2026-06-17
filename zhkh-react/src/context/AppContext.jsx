import { createContext, useState, useCallback, useEffect } from 'react';
import { api, setCredentials, clearCredentials } from '../api/client';

export const AppContext = createContext();

export function AppProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [accounts, setAccounts] = useState([]);
    const [services, setServices] = useState([]);
    const [readingsIPU, setReadingsIPU] = useState({});
    const [readingsODPU, setReadingsODPU] = useState({});
    const [charges, setCharges] = useState([]);
    const [recalculations, setRecalculations] = useState([]);
    const [auditLog, setAuditLog] = useState([]);
    const [initialized, setInitialized] = useState(false);

    const loadInitialData = useCallback(async () => {
        const [accs, svcs, recs, audit] = await Promise.all([
            api.getAccounts(),
            api.getServices(),
            api.getRecalculations(),
            api.getAudit(),
        ]);
        setAccounts(accs);
        setServices(svcs);
        setRecalculations(recs);
        setAuditLog(audit);
    }, []);

    useEffect(() => {
        const creds = sessionStorage.getItem('credentials');
        const savedUser = sessionStorage.getItem('currentUser');
        if (creds && savedUser) {
            const { username, password } = JSON.parse(creds);
            setCredentials(username, password);
            setCurrentUser(JSON.parse(savedUser));
            setTimeout(() => {
                loadInitialData().then(() => setInitialized(true));
            }, 0);
        } else {
            setInitialized(true);
        }
    }, []);

    const login = useCallback(async (username, password) => {
        const user = await api.login(username, password);
        setCurrentUser(user);
        sessionStorage.setItem('currentUser', JSON.stringify(user));
        sessionStorage.setItem('credentials', JSON.stringify({ username, password }));
        await loadInitialData();
        setInitialized(true);
        return true;
    }, []);

    const logout = useCallback(() => {
        clearCredentials();
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('credentials');
        setCurrentUser(null);
        setAccounts([]);
        setServices([]);
        setCharges([]);
        setRecalculations([]);
        setAuditLog([]);
        setReadingsIPU({});
        setReadingsODPU({});
        setInitialized(false);
    }, []);

    if (!initialized && sessionStorage.getItem('currentUser')) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary"></div>
                <p className="mt-2 text-muted">Восстановление сессии...</p>
            </div>
        );
    }

    return (
        <AppContext.Provider value={{
            currentUser, login, logout,
            accounts, setAccounts,
            services, setServices,
            readingsIPU, setReadingsIPU,
            readingsODPU, setReadingsODPU,
            charges, setCharges,
            recalculations, setRecalculations,
            auditLog, setAuditLog,
        }}>
            {children}
        </AppContext.Provider>
    );
}