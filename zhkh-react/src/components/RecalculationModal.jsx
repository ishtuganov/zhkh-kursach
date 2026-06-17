import { useState, useEffect } from 'react';
import { validateField, validateForm } from '../utils/validators';

const REASONS = [
    'Переустановка ИПУ',
    'Временное отсутствие',
    'Некачественные услуги',
    'Корректировка по решению суда',
    'Иное',
];

export default function RecalculationModal({ isOpen, onClose, onSave, accounts, services }) {
    const [form, setForm] = useState({
        accountId: '', serviceId: '', dateFrom: '', dateTo: '',
        amount: '', reason: 'Временное отсутствие', comment: '',
    });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setForm({
                accountId: '', serviceId: '',
                dateFrom: '', dateTo: '',
                amount: '', reason: 'Временное отсутствие', comment: '',
            });
            setErrors({});
            setServerError('');
            setSaving(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
        setErrors(prev => { const next = { ...prev }; delete next[field]; return next; });
        setServerError('');

        // Особая проверка дат
        if (field === 'dateTo' || field === 'dateFrom') {
            const from = field === 'dateFrom' ? value : form.dateFrom;
            const to = field === 'dateTo' ? value : form.dateTo;
            if (from && to && from > to) {
                setErrors(prev => ({
                    ...prev,
                    dateFrom: 'Дата начала не может быть позже даты окончания',
                    dateTo: 'Дата окончания не может быть раньше даты начала',
                }));
            }
        }
    };

    const handleBlur = (field, value) => {
        if (field === 'amount') {
            const error = validateField('recalcAmount', value);
            setErrors(prev => {
                const next = { ...prev };
                if (error) next[field] = error;
                else delete next[field];
                return next;
            });
        }
    };

    const handleSubmit = async () => {
        setServerError('');

        // Полная валидация
        const newErrors = {};

        if (!form.accountId) {
            newErrors.accountId = 'Выберите лицевой счёт';
        }
        if (!form.serviceId) {
            newErrors.serviceId = 'Выберите услугу';
        }
        if (!form.dateFrom) {
            newErrors.dateFrom = 'Выберите дату начала периода';
        }
        if (!form.dateTo) {
            newErrors.dateTo = 'Выберите дату окончания периода';
        }
        if (form.dateFrom && form.dateTo && form.dateFrom > form.dateTo) {
            newErrors.dateFrom = 'Дата начала не может быть позже даты окончания';
            newErrors.dateTo = 'Дата окончания не может быть раньше даты начала';
        }

        const amountError = validateField('recalcAmount', form.amount);
        if (amountError) newErrors.amount = amountError;
        else if (form.amount && (parseFloat(form.amount) < -30000 || parseFloat(form.amount) > 30000)) {
            newErrors.amount = 'Сумма должна быть от -30 000 до 30 000 руб';
        }

        if (!form.reason) {
            newErrors.reason = 'Выберите причину перерасчёта';
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) return;

        setSaving(true);
        try {
            await onSave({
                accountId: parseInt(form.accountId),
                serviceId: parseInt(form.serviceId),
                dateFrom: form.dateFrom,
                dateTo: form.dateTo,
                amount: parseFloat(form.amount),
                reason: form.reason,
                comment: form.comment.trim(),
            });
        } catch (err) {
            setServerError(err.message || 'Ошибка сохранения');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal fade show" style={{ display: 'block', background: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">
                            <i className="bi bi-plus-circle"></i> Добавить перерасчёт
                        </h5>
                        <button className="btn-close" onClick={onClose} disabled={saving}></button>
                    </div>

                    <div className="modal-body">
                        {serverError && (
                            <div className="alert alert-danger py-2">
                                <i className="bi bi-exclamation-triangle"></i> {serverError}
                            </div>
                        )}

                        {/* Лицевой счёт */}
                        <div className="mb-3">
                            <label className="form-label">
                                Лицевой счёт <span className="text-danger">*</span>
                            </label>
                            <select
                                className={`form-select ${errors.accountId ? 'is-invalid' : ''}`}
                                value={form.accountId}
                                onChange={e => handleChange('accountId', e.target.value)}
                                disabled={saving}
                            >
                                <option value="">Выберите счёт...</option>
                                {accounts.map(a => (
                                    <option key={a.id} value={a.id}>
                                        №{a.id} — {a.address} ({a.ownerName})
                                    </option>
                                ))}
                            </select>
                            {errors.accountId && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    <i className="bi bi-x-circle"></i> {errors.accountId}
                                </div>
                            )}
                        </div>

                        {/* Услуга */}
                        <div className="mb-3">
                            <label className="form-label">
                                Услуга <span className="text-danger">*</span>
                            </label>
                            <select
                                className={`form-select ${errors.serviceId ? 'is-invalid' : ''}`}
                                value={form.serviceId}
                                onChange={e => handleChange('serviceId', e.target.value)}
                                disabled={saving}
                            >
                                <option value="">Выберите услугу...</option>
                                {services.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                            {errors.serviceId && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    <i className="bi bi-x-circle"></i> {errors.serviceId}
                                </div>
                            )}
                        </div>

                        {/* Даты */}
                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label">
                                    Период с <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="date"
                                    className={`form-control ${errors.dateFrom ? 'is-invalid' : ''}`}
                                    value={form.dateFrom}
                                    onChange={e => handleChange('dateFrom', e.target.value)}
                                    disabled={saving}
                                />
                                {errors.dateFrom && (
                                    <div className="invalid-feedback" style={{ display: 'block' }}>
                                        <i className="bi bi-x-circle"></i> {errors.dateFrom}
                                    </div>
                                )}
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label">
                                    Период по <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="date"
                                    className={`form-control ${errors.dateTo ? 'is-invalid' : ''}`}
                                    value={form.dateTo}
                                    onChange={e => handleChange('dateTo', e.target.value)}
                                    disabled={saving}
                                />
                                {errors.dateTo && (
                                    <div className="invalid-feedback" style={{ display: 'block' }}>
                                        <i className="bi bi-x-circle"></i> {errors.dateTo}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Причина */}
                        <div className="mb-3">
                            <label className="form-label">
                                Причина <span className="text-danger">*</span>
                            </label>
                            <select
                                className={`form-select ${errors.reason ? 'is-invalid' : ''}`}
                                value={form.reason}
                                onChange={e => handleChange('reason', e.target.value)}
                                disabled={saving}
                            >
                                {REASONS.map(r => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </select>
                            {errors.reason && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    <i className="bi bi-x-circle"></i> {errors.reason}
                                </div>
                            )}
                        </div>

                        {/* Сумма */}
                        <div className="mb-3">
                            <label className="form-label">
                                Сумма (руб) <span className="text-danger">*</span>
                            </label>
                            <div className="input-group">
                                <input
                                    type="number"
                                    step="0.01"
                                    className={`form-control ${errors.amount ? 'is-invalid' : ''}`}
                                    value={form.amount}
                                    onChange={e => handleChange('amount', e.target.value)}
                                    onBlur={e => handleBlur('amount', e.target.value)}
                                    placeholder="0.00"
                                    min="-30000"
                                    max="30000"
                                    disabled={saving}
                                />
                                <span className="input-group-text">₽</span>
                            </div>
                            {errors.amount && (
                                <div className="invalid-feedback" style={{ display: 'block' }}>
                                    <i className="bi bi-x-circle"></i> {errors.amount}
                                </div>
                            )}
                            <small className="text-muted">
                                <span className="text-danger">Отрицательная</span> сумма — вычет из начисления,
                                <span className="text-success"> положительная</span> — доначисление.
                                Не может быть нулевой.
                            </small>
                        </div>

                        {/* Комментарий */}
                        <div className="mb-3">
                            <label className="form-label">Обоснование</label>
                            <input
                                type="text"
                                className="form-control"
                                value={form.comment}
                                onChange={e => handleChange('comment', e.target.value)}
                                placeholder="Например: Заявление №45 от 10.04.2026"
                                maxLength={255}
                                disabled={saving}
                            />
                            <small className="text-muted">{form.comment.length}/255 символов</small>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
                            Отмена
                        </button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                            {saving ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Сохранение...
                                </>
                            ) : (
                                <><i className="bi bi-check-lg"></i> Сохранить</>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}