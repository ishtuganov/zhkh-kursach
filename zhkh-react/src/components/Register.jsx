import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';

export default function Register() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [step, setStep] = useState('register'); // register | sent | confirmed

    const [form, setForm] = useState({
        username: '', password: '', confirmPassword: '', fullName: '', email: ''
    });
    const [emailDomain, setEmailDomain] = useState('mail.ru');
    const [emailDomains, setEmailDomains] = useState(['mail.ru', 'gmail.com', 'yandex.ru', 'inbox.ru']);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState('');

    useEffect(() => {
        // Загрузка доменов с сервера
        api.getEmailDomains()
            .then(setEmailDomains)
            .catch(() => {}); // Используем значения по умолчанию

        // Проверка токена подтверждения
        const token = searchParams.get('token');
        if (token) {
            confirmEmail(token);
        }
    }, []);

    const confirmEmail = async (token) => {
        setLoading(true);
        try {
            const response = await fetch(`http://localhost:8080/api/auth/confirm?token=${token}`);
            const text = await response.text();
            if (response.ok) {
                setConfirmMessage('Email успешно подтверждён! Теперь вы можете войти.');
                setStep('confirmed');
            } else {
                setConfirmMessage(text || 'Ошибка подтверждения');
                setStep('confirmed');
            }
        } catch (err) {
            setConfirmMessage('Ошибка соединения с сервером');
            setStep('confirmed');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
        setErrors(prev => { const next = { ...prev }; delete next[field]; return next; });
        setServerError('');
    };

    const validate = () => {
        const newErrors = {};
        if (!form.username.trim()) newErrors.username = 'Введите логин';
        else if (form.username.trim().length < 3) newErrors.username = 'Логин должен содержать минимум 3 символа';
        else if (form.username.trim().length > 50) newErrors.username = 'Логин не должен превышать 50 символов';

        if (!form.password) newErrors.password = 'Введите пароль';
        else if (form.password.length < 4) newErrors.password = 'Пароль должен содержать минимум 4 символа';
        else if (form.password.length > 50) newErrors.password = 'Пароль не должен превышать 50 символов';

        if (!form.confirmPassword) newErrors.confirmPassword = 'Подтвердите пароль';
        else if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Пароли не совпадают';

        if (!form.fullName.trim()) newErrors.fullName = 'Введите ФИО';
        else if (form.fullName.trim().length < 2) newErrors.fullName = 'ФИО должно содержать минимум 2 символа';
        else if (form.fullName.trim().length > 100) newErrors.fullName = 'ФИО не должно превышать 100 символов';

        if (!form.email.trim()) newErrors.email = 'Введите email';
        else if (form.email.trim().length > 50) newErrors.email = 'Email не должен превышать 50 символов';
        else if (!/^[a-zA-Z0-9._%+\-]+$/.test(form.email.trim())) {
            newErrors.email = 'Email содержит недопустимые символы';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setServerError('');

        if (!validate()) return;

        setLoading(true);
        try {
            const response = await fetch('http://localhost:8080/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: form.username.trim(),
                    password: form.password,
                    confirmPassword: form.confirmPassword,
                    fullName: form.fullName.trim(),
                    email: form.email.trim(),
                    emailDomain: '@' + emailDomain,
                }),
            });
            const text = await response.text();
            if (response.ok) {
                setStep('sent');
            } else {
                setServerError(text || 'Ошибка регистрации');
            }
        } catch (err) {
            setServerError('Ошибка соединения с сервером');
        } finally {
            setLoading(false);
        }
    };

    // Шаг: подтверждение email
    if (step === 'confirmed') {
        return (
            <div className="login-container">
                <div className="login-card">
                    <div className="login-header">
                        <i className="bi bi-envelope-check" style={{ fontSize: '40px' }}></i>
                        <h4 className="mt-2">Подтверждение email</h4>
                    </div>
                    <div className="login-body text-center">
                        {loading ? (
                            <div className="spinner-border text-primary"></div>
                        ) : (
                            <>
                                <p className={confirmMessage.includes('успешно') ? 'text-success' : 'text-danger'}>
                                    {confirmMessage}
                                </p>
                                <button className="btn btn-primary" onClick={() => navigate('/login')}>
                                    <i className="bi bi-box-arrow-in-right"></i> Перейти ко входу
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // Шаг: письмо отправлено
    if (step === 'sent') {
        const fullEmail = form.email.trim() + '@' + emailDomain;
        return (
            <div className="login-container">
                <div className="login-card">
                    <div className="login-header">
                        <i className="bi bi-envelope-paper" style={{ fontSize: '40px' }}></i>
                        <h4 className="mt-2">Проверьте почту</h4>
                    </div>
                    <div className="login-body text-center">
                        <i className="bi bi-check-circle text-success" style={{ fontSize: '48px' }}></i>
                        <p className="mt-3">
                            На email <strong>{fullEmail}</strong> отправлено письмо для подтверждения.
                        </p>
                        <p className="text-muted small">
                            Перейдите по ссылке в письме, чтобы завершить регистрацию.
                            Если письмо не пришло — проверьте папку «Спам».
                        </p>
                        <button className="btn btn-primary mt-2" onClick={() => navigate('/login')}>
                            <i className="bi bi-box-arrow-in-right"></i> Перейти ко входу
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Шаг: форма регистрации
    return (
        <div className="login-container">
            <div className="login-card" style={{ width: '480px' }}>
                <div className="login-header">
                    <i className="bi bi-person-plus" style={{ fontSize: '40px' }}></i>
                    <h4 className="mt-2">Регистрация</h4>
                    <small>ЖКХ: Начисление коммунальных платежей</small>
                </div>
                <div className="login-body">
                    <form onSubmit={handleSubmit}>
                        {serverError && (
                            <div className="alert alert-danger py-2">
                                <i className="bi bi-exclamation-triangle"></i> {serverError}
                            </div>
                        )}

                        {/* Логин */}
                        <div className="mb-3">
                            <label className="form-label">Логин <span className="text-danger">*</span></label>
                            <input
                                type="text"
                                className={`form-control ${errors.username ? 'is-invalid' : ''}`}
                                value={form.username}
                                onChange={e => handleChange('username', e.target.value)}
                                placeholder="Придумайте логин"
                                maxLength={50}
                                disabled={loading}
                            />
                            {errors.username && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    {errors.username}
                                </div>
                            )}
                            <small className="text-muted">{form.username.length}/50 символов, минимум 3</small>
                        </div>

                        {/* ФИО */}
                        <div className="mb-3">
                            <label className="form-label">ФИО <span className="text-danger">*</span></label>
                            <input
                                type="text"
                                className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
                                value={form.fullName}
                                onChange={e => handleChange('fullName', e.target.value)}
                                placeholder="Иванова Мария Петровна"
                                maxLength={100}
                                disabled={loading}
                            />
                            {errors.fullName && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    {errors.fullName}
                                </div>
                            )}
                            <small className="text-muted">{form.fullName.length}/100 символов</small>
                        </div>

                        {/* Email с выбором домена */}
                        <div className="mb-3">
                            <label className="form-label">Email <span className="text-danger">*</span></label>
                            <div className="input-group">
                                <input
                                    type="text"
                                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                    value={form.email}
                                    onChange={e => handleChange('email', e.target.value)}
                                    placeholder="example"
                                    maxLength={50}
                                    disabled={loading}
                                />
                                <span className="input-group-text" style={{ padding: '0' }}>
                                    <select
                                        className="form-select border-0"
                                        value={emailDomain}
                                        onChange={e => setEmailDomain(e.target.value)}
                                        disabled={loading}
                                        style={{ borderRadius: '0 6px 6px 0' }}
                                    >
                                        {emailDomains.map(d => (
                                            <option key={d} value={d}>@{d}</option>
                                        ))}
                                    </select>
                                </span>
                            </div>
                            {errors.email && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    {errors.email}
                                </div>
                            )}
                            <small className="text-muted">
                                Итоговый адрес: <strong>{form.email || '...'}@{emailDomain}</strong>
                            </small>
                        </div>

                        {/* Пароль */}
                        <div className="mb-3">
                            <label className="form-label">Пароль <span className="text-danger">*</span></label>
                            <input
                                type="password"
                                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                                value={form.password}
                                onChange={e => handleChange('password', e.target.value)}
                                placeholder="Минимум 4 символа"
                                maxLength={50}
                                disabled={loading}
                            />
                            {errors.password && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    {errors.password}
                                </div>
                            )}
                        </div>

                        {/* Подтверждение пароля */}
                        <div className="mb-3">
                            <label className="form-label">Подтвердите пароль <span className="text-danger">*</span></label>
                            <input
                                type="password"
                                className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                                value={form.confirmPassword}
                                onChange={e => handleChange('confirmPassword', e.target.value)}
                                placeholder="Введите пароль ещё раз"
                                maxLength={50}
                                disabled={loading}
                            />
                            {errors.confirmPassword && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    {errors.confirmPassword}
                                </div>
                            )}
                        </div>

                        <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                            {loading ? (
                                <><span className="spinner-border spinner-border-sm me-2"></span>Регистрация...</>
                            ) : (
                                <><i className="bi bi-person-plus"></i> Зарегистрироваться</>
                            )}
                        </button>
                    </form>

                    <p className="text-center mt-3 mb-0">
                        <small>
                            Уже есть аккаунт?{' '}
                            <a href="#" onClick={e => { e.preventDefault(); navigate('/login'); }}>
                                Войти
                            </a>
                        </small>
                    </p>
                </div>
            </div>
        </div>
    );
}