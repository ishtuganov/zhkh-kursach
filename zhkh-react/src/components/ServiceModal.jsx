import { useState, useEffect } from 'react';

export default function ServiceModal({ isOpen, onClose, onSave, service, existingServices }) {
    const [form, setForm] = useState({
        name: '', unit: '', type: 'Коммунальная', price: '', dateFrom: '', dateTo: '', tariffId: null,
    });
    const [normatives, setNormatives] = useState([]);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        if (service) {
            setForm({
                name: service.name || '',
                unit: service.unit || '',
                type: service.type || 'Коммунальная',
                price: service.currentTariff?.price || '',
                dateFrom: service.currentTariff?.dateFrom || '',
                dateTo: service.currentTariff?.dateTo || '',
                tariffId: service.currentTariff?.id || null,
            });
            setNormatives(service.normatives || []);
        } else {
            setForm({
                name: '', unit: '', type: 'Коммунальная',
                price: '', dateFrom: new Date().toISOString().split('T')[0], dateTo: '', tariffId: null,
            });
            setNormatives([]);
        }
        setErrors({});
        setServerError('');
        setSaving(false);
    }, [service, isOpen]);

    if (!isOpen) return null;

    const handleChange = (field, value) => {
        // Ограничение длины для name и unit
        if (field === 'name' && value.length > 50) return;
        if (field === 'unit' && value.length > 15) return;
        setForm(prev => ({ ...prev, [field]: value }));
        setErrors(prev => { const next = { ...prev }; delete next[field]; return next; });
        setServerError('');
    };

    const addNormative = () => {
        setNormatives(prev => [...prev, { type: '', value: '' }]);
    };

    const removeNormative = (idx) => {
        setNormatives(prev => prev.filter((_, i) => i !== idx));
    };

    const updateNormative = (idx, field, value) => {
        // Ограничения для нормативов
        if (field === 'type' && value.length > 50) return;
        if (field === 'value' && parseFloat(value) > 1000) return;
        setNormatives(prev => prev.map((n, i) =>
            i === idx ? { ...n, [field]: field === 'value' ? (value === '' ? '' : parseFloat(value)) : value } : n
        ));
    };

    const handleSubmit = async () => {
        setServerError('');
        const newErrors = {};

        if (!form.name.trim()) {
            newErrors.name = 'Введите наименование';
        } else if (form.name.trim().length > 50) {
            newErrors.name = 'Наименование не должно превышать 50 символов';
        } else if (existingServices && existingServices.some(
            s => s.name.toLowerCase() === form.name.trim().toLowerCase() && s.id !== service?.id
        )) {
            newErrors.name = 'Услуга с таким наименованием уже существует';
        }

        if (!form.unit.trim()) {
            newErrors.unit = 'Введите единицу измерения';
        } else if (form.unit.trim().length > 15) {
            newErrors.unit = 'Не более 15 символов';
        }

        if (!service && !form.price) {
            newErrors.price = 'Введите тариф';
        } else if (form.price && parseFloat(form.price) < 0) {
            newErrors.price = 'Тариф не может быть отрицательным';
        } else if (form.price && parseFloat(form.price) > 10000) {
            newErrors.price = 'Тариф не может превышать 10 000 руб';
        }

        if (!service && !form.dateFrom) {
            newErrors.dateFrom = 'Выберите дату начала';
        } else if (form.dateFrom && form.dateFrom < '2015-01-01') {
            newErrors.dateFrom = 'Год не может быть раньше 2015';
        }

        if (form.dateFrom && form.dateTo && form.dateTo < form.dateFrom) {
            newErrors.dateTo = 'Дата окончания не может быть раньше даты начала';
        }

        setErrors(newErrors);
        if (Object.keys(newErrors).length > 0) return;

        setSaving(true);
        try {
            await onSave({
                id: service?.id || null,
                name: form.name.trim(),
                unit: form.unit.trim(),
                type: form.type,
                price: form.price || null,
                dateFrom: form.dateFrom || null,
                dateTo: form.dateTo || null,
                tariffId: form.tariffId || null,
                normatives: normatives.filter(n => n.type?.trim() && (n.value || n.value === 0)),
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
                            {service ? 'Редактировать услугу' : 'Добавить услугу'}
                        </h5>
                        <button className="btn-close" onClick={onClose} disabled={saving}></button>
                    </div>
                    <div className="modal-body">
                        {serverError && (
                            <div className="alert alert-danger py-2">{serverError}</div>
                        )}

                        <div className="row">
                            <div className="col-md-6 mb-3">
                                <label className="form-label">Наименование *</label>
                                <input
                                    type="text"
                                    className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                                    value={form.name}
                                    onChange={e => handleChange('name', e.target.value)}
                                    maxLength={50}
                                    disabled={saving}
                                />
                                {errors.name && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.name}</div>}
                                <small className="text-muted">{form.name.length}/50</small>
                            </div>
                            <div className="col-md-3 mb-3">
                                <label className="form-label">Ед. изм. *</label>
                                <input
                                    type="text"
                                    className={`form-control ${errors.unit ? 'is-invalid' : ''}`}
                                    value={form.unit}
                                    onChange={e => handleChange('unit', e.target.value)}
                                    maxLength={15}
                                    disabled={saving}
                                />
                                {errors.unit && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.unit}</div>}
                                <small className="text-muted">{form.unit.length}/15</small>
                            </div>
                            <div className="col-md-3 mb-3">
                                <label className="form-label">Тип</label>
                                <select className="form-select" value={form.type} onChange={e => handleChange('type', e.target.value)} disabled={saving}>
                                    <option value="Коммунальная">Коммунальная</option>
                                    <option value="Жилищная">Жилищная</option>
                                    <option value="Взнос на капремонт">Взнос на капремонт</option>
                                </select>
                            </div>
                        </div>

                        <div className="row">
                            <div className="col-md-4 mb-3">
                                <label className="form-label">Тариф (руб) {!service && '*'}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="10000"
                                    className={`form-control ${errors.price ? 'is-invalid' : ''}`}
                                    value={form.price}
                                    onChange={e => handleChange('price', e.target.value)}
                                    disabled={saving}
                                />
                                {errors.price && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.price}</div>}
                                <small className="text-muted">0 — 10 000 руб</small>
                            </div>
                            <div className="col-md-4 mb-3">
                                <label className="form-label">Действует с {!service && '*'}</label>
                                <input
                                    type="date"
                                    className={`form-control ${errors.dateFrom ? 'is-invalid' : ''}`}
                                    value={form.dateFrom}
                                    onChange={e => handleChange('dateFrom', e.target.value)}
                                    min="2015-01-01"
                                    disabled={saving}
                                />
                                {errors.dateFrom && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.dateFrom}</div>}
                            </div>
                            <div className="col-md-4 mb-3">
                                <label className="form-label">Действует по</label>
                                <input
                                    type="date"
                                    className={`form-control ${errors.dateTo ? 'is-invalid' : ''}`}
                                    value={form.dateTo}
                                    onChange={e => handleChange('dateTo', e.target.value)}
                                    disabled={saving}
                                />
                                {errors.dateTo && <div className="invalid-feedback" style={{ display: 'block' }}>{errors.dateTo}</div>}
                                <small className="text-muted">Оставьте пустым, если бессрочно</small>
                            </div>
                        </div>

                        <hr />
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <h6 className="mb-0">Нормативы потребления</h6>
                            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={addNormative} disabled={saving}>
                                <i className="bi bi-plus"></i> Добавить
                            </button>
                        </div>

                        {normatives.map((n, idx) => (
                            <div className="row mb-2" key={idx}>
                                <div className="col-md-5">
                                    <input type="text" className="form-control form-control-sm" placeholder="Тип помещения"
                                           value={n.type} onChange={e => updateNormative(idx, 'type', e.target.value)}
                                           maxLength={50} disabled={saving} />
                                    <small className="text-muted">{n.type?.length || 0}/50</small>
                                </div>
                                <div className="col-md-4">
                                    <input type="number" step="0.01" min="0" max="1000" className="form-control form-control-sm" placeholder="Норматив"
                                           value={n.value} onChange={e => updateNormative(idx, 'value', e.target.value)} disabled={saving} />
                                    <small className="text-muted">0 — 1000</small>
                                </div>
                                <div className="col-md-3">
                                    <button className="btn btn-outline-danger btn-sm w-100" onClick={() => removeNormative(idx)} disabled={saving}>
                                        <i className="bi bi-trash"></i>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Отмена</button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                            {saving ? 'Сохранение...' : 'Сохранить'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}