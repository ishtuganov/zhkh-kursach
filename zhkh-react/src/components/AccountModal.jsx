import { useState, useEffect } from 'react';

const HOUSES = ['Ленина, 1', 'Ленина, 2', 'Строителей, 5'];

export default function AccountModal({ isOpen, onClose, onSave, account }) {
    const [form, setForm] = useState({
        house: HOUSES[0], apartment: '', ownerName: '', area: '', residents: '', email: ''
    });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        if (account) {
            setForm({
                house: account.house || HOUSES[0],
                apartment: account.apartment || '',
                ownerName: account.ownerName || '',
                area: account.area || '',
                residents: account.residents || '',
                email: account.email || '',
            });
        } else {
            setForm({ house: HOUSES[0], apartment: '', ownerName: '', area: '', residents: '', email: '' });
        }
        setErrors({});
        setServerError('');
        setSaving(false);
    }, [account, isOpen]);

    if (!isOpen) return null;

    const handleChange = (fieldName, value) => {
        setForm(prev => ({ ...prev, [fieldName]: value }));
        setErrors(prev => { const next = { ...prev }; delete next[fieldName]; return next; });
        setServerError('');
    };

    const handleSubmit = async () => {
        setServerError('');
        const newErrors = {};

        if (!form.house) newErrors.house = 'Выберите дом';

        if (!form.apartment.trim()) {
            newErrors.apartment = 'Введите квартиру';
        } else if (!/^\d+$/.test(form.apartment.trim())) {
            newErrors.apartment = 'Квартира должна быть числом';
        } else {
            const apt = parseInt(form.apartment.trim());
            if (apt < 1 || apt > 999) newErrors.apartment = 'Квартира от 1 до 999';
        }

        if (!form.ownerName.trim()) {
            newErrors.ownerName = 'Введите имя владельца';
        } else if (form.ownerName.trim().length > 50) {
            newErrors.ownerName = 'Не более 50 символов';
        }

        if (form.email && !/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(form.email)) {
            newErrors.email = 'Неверный формат email';
        }

        if (!form.area || parseFloat(form.area) <= 0) {
            newErrors.area = 'Введите площадь';
        } else if (parseFloat(form.area) > 200) {
            newErrors.area = 'Не более 200 м²';
        }

        if (!form.residents || parseInt(form.residents) <= 0) {
            newErrors.residents = 'Введите количество жильцов';
        } else if (parseInt(form.residents) > 30) {
            newErrors.residents = 'Не более 30 человек';
        }

        setErrors(newErrors);
        if (Object.keys(newErrors).length > 0) return;

        setSaving(true);
        try {
            await onSave({
                id: account?.id || null,
                address: form.house + ', кв.' + form.apartment.trim(),
                ownerName: form.ownerName.trim(),
                area: parseFloat(form.area),
                residents: parseInt(form.residents),
                email: form.email.trim() || null,
                house: form.house,
                apartment: form.apartment.trim(),
            });
        } catch (err) {
            setServerError(err.message || 'Ошибка сохранения');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal fade show" style={{ display: 'block', background: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">
                            <i className={`bi ${account ? 'bi-pencil' : 'bi-plus-circle'}`}></i>
                            {' '}{account ? 'Редактировать лицевой счет' : 'Добавить лицевой счет'}
                        </h5>
                        <button type="button" className="btn-close" onClick={onClose} disabled={saving}></button>
                    </div>
                    <div className="modal-body">
                        {serverError && (
                            <div className="alert alert-danger py-2">
                                <i className="bi bi-exclamation-triangle"></i> {serverError}
                            </div>
                        )}

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Дом <span className="text-danger">*</span></label>
                                <select
                                    className={`form-select ${errors.house ? 'is-invalid' : ''}`}
                                    value={form.house}
                                    onChange={e => handleChange('house', e.target.value)}
                                    disabled={saving}
                                >
                                    {HOUSES.map(h => <option key={h} value={h}>{h}</option>)}
                                </select>
                                {errors.house && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.house}</div>}
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Квартира <span className="text-danger">*</span></label>
                                <input
                                    type="number"
                                    className={`form-control ${errors.apartment ? 'is-invalid' : ''}`}
                                    value={form.apartment}
                                    onChange={e => handleChange('apartment', e.target.value)}
                                    placeholder="32"
                                    min="1"
                                    max="999"
                                    disabled={saving}
                                />
                                {errors.apartment && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.apartment}</div>}
                                <small className="text-muted">1 — 999</small>
                            </div>
                        </div>

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Владелец <span className="text-danger">*</span></label>
                                <input
                                    type="text"
                                    className={`form-control ${errors.ownerName ? 'is-invalid' : ''}`}
                                    value={form.ownerName}
                                    onChange={e => handleChange('ownerName', e.target.value)}
                                    placeholder="Петров П.П."
                                    maxLength={50}
                                    disabled={saving}
                                />
                                {errors.ownerName && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.ownerName}</div>}
                                <small className="text-muted">{form.ownerName.length}/50</small>
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Email</label>
                                <input
                                    type="text"
                                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                    value={form.email}
                                    onChange={e => handleChange('email', e.target.value)}
                                    placeholder="example@mail.ru"
                                    maxLength={100}
                                    disabled={saving}
                                />
                                {errors.email && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.email}</div>}
                            </div>
                        </div>

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Площадь (м²) <span className="text-danger">*</span></label>
                                <input
                                    type="number"
                                    step="0.1"
                                    className={`form-control ${errors.area ? 'is-invalid' : ''}`}
                                    value={form.area}
                                    onChange={e => handleChange('area', e.target.value)}
                                    placeholder="45.5"
                                    min="1"
                                    max="200"
                                    disabled={saving}
                                />
                                {errors.area && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.area}</div>}
                                <small className="text-muted">1 — 200 м²</small>
                            </div>
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Жильцов <span className="text-danger">*</span></label>
                                <input
                                    type="number"
                                    className={`form-control ${errors.residents ? 'is-invalid' : ''}`}
                                    value={form.residents}
                                    onChange={e => handleChange('residents', e.target.value)}
                                    placeholder="3"
                                    min="1"
                                    max="30"
                                    disabled={saving}
                                />
                                {errors.residents && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.residents}</div>}
                                <small className="text-muted">1 — 30 человек</small>
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Отмена</button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                            {saving ? (
                                <><span className="spinner-border spinner-border-sm me-2"></span>Сохранение...</>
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