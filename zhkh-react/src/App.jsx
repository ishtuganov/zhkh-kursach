import { useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AccountsPage from './components/AccountsPage';
import ServicesPage from './components/ServicesPage';
import ReadingsPage from './components/ReadingsPage';
import CalculationPage from './components/CalculationPage';
import RecalculationsPage from './components/RecalculationsPage';
import EPDReportsPage from './components/EPDReportsPage';
import AuditPage from './components/AuditPage';
import Login from './components/Login';
import Register from './components/Register';
import { AppContext, AppProvider } from './context/AppContext';

function AppContent() {
    const { currentUser, logout } = useContext(AppContext);

    // Неавторизованный пользователь — только страницы входа и регистрации
    if (!currentUser) {
        return (
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        );
    }

    // Авторизованный пользователь — основное приложение
    return (
        <div className="app-container">
            <Sidebar />
            <div className="main-content">
                <div className="top-bar no-print">
                    <h4>Главная</h4>
                    <div className="d-flex align-items-center gap-3">
                        <span className="text-muted">{currentUser?.fullName}</span>
                        <button className="btn btn-outline-secondary btn-sm" onClick={logout}>
                            <i className="bi bi-box-arrow-right"></i> Выход
                        </button>
                    </div>
                </div>
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/accounts" element={<AccountsPage />} />
                    <Route path="/services" element={<ServicesPage />} />
                    <Route path="/readings" element={<ReadingsPage />} />
                    <Route path="/calculation" element={<CalculationPage />} />
                    <Route path="/recalculations" element={<RecalculationsPage />} />
                    <Route path="/epd" element={<EPDReportsPage />} />
                    <Route path="/audit" element={<AuditPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </div>
        </div>
    );
}

export default function App() {
    return (
        <AppProvider>
            <AppContent />
        </AppProvider>
    );
}