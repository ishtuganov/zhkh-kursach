import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';

export default function Login() {
    const { login } = useContext(AppContext);
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [logging, setLogging] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!username.trim() || !password.trim()) {
            setError('Введите логин и пароль');
            return;
        }

        setLogging(true);
        try {
            const success = await login(username.trim(), password);
            if (!success) {
                setError('Неверный логин или пароль');
            }
        } catch (err) {
            setError('Ошибка соединения с сервером');
        } finally {
            setLogging(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <div className="login-header">
                    <i className="bi bi-building" style={{ fontSize: '40px' }}></i>
                    <h4 className="mt-2">ЖКХ: Начисление</h4>
                    <small>коммунальных платежей</small>
                </div>
                <div className="login-body">
                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label">Логин</label>
                            <input
                                type="text"
                                className={`form-control ${error && !username.trim() ? 'is-invalid' : ''}`}
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                placeholder="Введите логин"
                                disabled={logging}
                                maxLength={50}
                            />
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Пароль</label>
                            <input
                                type="password"
                                className={`form-control ${error && !password.trim() ? 'is-invalid' : ''}`}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Введите пароль"
                                disabled={logging}
                                maxLength={50}
                            />
                        </div>
                        {error && (
                            <div className="alert alert-danger py-2">
                                <i className="bi bi-exclamation-triangle"></i> {error}
                            </div>
                        )}
                        <button type="submit" className="btn btn-primary w-100" disabled={logging}>
                            {logging ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Вход...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-box-arrow-in-right"></i> Войти
                                </>
                            )}
                        </button>

                        <p className="text-center mt-3 mb-0">
                            <small>
                                Нет аккаунта?{' '}
                                <a href="#" onClick={e => { e.preventDefault(); navigate('/register'); }}>
                                    Зарегистрироваться
                                </a>
                            </small>
                        </p>
                    </form>

                    <p className="text-muted text-center mt-3 mb-0" style={{ fontSize: '12px' }}>
                        Демо: логин <strong>admin</strong>, пароль <strong>admin</strong>
                    </p>
                </div>
            </div>
        </div>
    );
}