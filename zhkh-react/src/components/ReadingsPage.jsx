import { useState, useContext, useEffect, useMemo, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import { api } from '../api/client';

const PAGE_SIZE = 10;

export default function ReadingsPage() {
    const { accounts, services } = useContext(AppContext);
    const [activeTab, setActiveTab] = useState('ipu');
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const [month, setMonth] = useState(defaultMonth);
    const [odpuMonth, setOdpuMonth] = useState(defaultMonth);
    const [serviceFilter, setServiceFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [page, setPage] = useState(0);

    const [allReadings, setAllReadings] = useState([]);
    const [ipuInputs, setIpuInputs] = useState({});
    const [odpuInputs, setOdpuInputs] = useState({});
    const [validationErrors, setValidationErrors] = useState({});
    const [odpuWarnings, setOdpuWarnings] = useState({});

    const meteredServices = useMemo(() => services.filter(s => s.hasMeter), [services]);
    const houses = useMemo(() => [...new Set(accounts.map(a => a.house))], [accounts]);

    const loadAllReadings = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await api.getAllReadings();
            setAllReadings(data || []);
        } catch (err) {
            setError('Ошибка загрузки показаний: ' + err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAllReadings();
        setIpuInputs({});
        setOdpuInputs({});
        setValidationErrors({});
        setOdpuWarnings({});
        setSuccessMsg('');
        setPage(0);
    }, [activeTab, month, odpuMonth]);

    const getReadingForMonth = (accountId, serviceId, type, targetMonth) => {
        const prefix = targetMonth + '-';
        return allReadings.filter(r =>
            r.accountId === accountId &&
            r.serviceId === serviceId &&
            r.type === type &&
            r.readingDate?.startsWith(prefix)
        );
    };

    const getPrevReading = (accountId, serviceId, type, targetMonth) => {
        const targetDate = targetMonth + '-01';
        const prevReadings = allReadings.filter(r =>
            r.accountId === accountId &&
            r.serviceId === serviceId &&
            r.type === type &&
            r.readingDate < targetDate
        ).sort((a, b) => new Date(b.readingDate) - new Date(a.readingDate));
        return prevReadings.length > 0 ? prevReadings[0].value : 0;
    };

    const hasLaterReadings = (accountId, serviceId, type, targetMonth) => {
        const targetDate = targetMonth + '-31';
        return allReadings.some(r =>
            r.accountId === accountId &&
            r.serviceId === serviceId &&
            r.type === type &&
            r.readingDate > targetDate
        );
    };

    const filteredAccounts = useMemo(() => {
        if (!searchQuery.trim()) return accounts;
        const lower = searchQuery.toLowerCase();
        return accounts.filter(a =>
            a.address?.toLowerCase().includes(lower) ||
            a.ownerName?.toLowerCase().includes(lower) ||
            String(a.id).includes(lower)
        );
    }, [accounts, searchQuery]);

    const flatRows = useMemo(() => {
        const rows = [];
        for (const a of filteredAccounts) {
            for (const s of meteredServices) {
                if (serviceFilter !== 'all' && s.id !== parseInt(serviceFilter)) continue;
                const prev = getPrevReading(a.id, s.id, 'ИПУ', month);
                const currentReadings = getReadingForMonth(a.id, s.id, 'ИПУ', month);
                const currentVal = currentReadings.length > 0 ? currentReadings[0].value : '';
                const key = `${a.id}_${s.id}_${month}`;
                const locked = hasLaterReadings(a.id, s.id, 'ИПУ', month) && !!currentVal;
                rows.push({ account: a, service: s, key, prev, current: currentVal, locked });
            }
        }
        return rows;
    }, [filteredAccounts, meteredServices, serviceFilter, month, allReadings]);

    const totalPages = Math.ceil(flatRows.length / PAGE_SIZE);
    const paginatedRows = flatRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    const validateSixDigits = async (key, value, prevValue, isODPU) => {
        const setInputs = isODPU ? setOdpuInputs : setIpuInputs;
        setInputs(prev => ({ ...prev, [key]: value }));

        const strValue = String(value).trim();
        if (strValue === '') {
            setValidationErrors(prev => { const next = { ...prev }; delete next[key]; return next; });
            setOdpuWarnings(prev => { const next = { ...prev }; delete next[key]; return next; });
            return;
        }
        if (!/^\d+$/.test(strValue)) {
            setValidationErrors(prev => ({ ...prev, [key]: 'Введите целое число' }));
            return;
        }
        if (strValue.length !== 6) {
            setValidationErrors(prev => ({ ...prev, [key]: 'Должно быть ровно 6 цифр' }));
            return;
        }
        const numValue = parseInt(strValue);
        if (prevValue !== undefined && numValue < prevValue) {
            setValidationErrors(prev => ({ ...prev, [key]: `Меньше предыдущего (${prevValue})` }));
            return;
        }
        setValidationErrors(prev => { const next = { ...prev }; delete next[key]; return next; });

        if (isODPU && numValue) {
            const [house, serviceId] = key.split('_');
            const acc = accounts.find(a => a.house === house);
            if (acc) {
                try {
                    const result = await api.validateODPU(acc.id, parseInt(serviceId), numValue, odpuMonth);
                    if (result?.warning) {
                        setOdpuWarnings(prev => ({ ...prev, [key]: result.warning }));
                    } else {
                        setOdpuWarnings(prev => { const next = { ...prev }; delete next[key]; return next; });
                    }
                } catch {}
            }
        }
    };

    const saveIPU = async () => {
        let hasErrors = false;
        const errors = {};
        const batch = [];
        for (const [key, val] of Object.entries(ipuInputs)) {
            if (val === '' || val === undefined) continue;
            const strValue = String(val).trim();
            if (strValue.length !== 6 || !/^\d+$/.test(strValue)) {
                errors[key] = 'Должно быть ровно 6 цифр';
                hasErrors = true;
                continue;
            }
            const num = parseInt(strValue);
            const [accountId, serviceId] = key.split('_');
            batch.push({ accountId: parseInt(accountId), serviceId: parseInt(serviceId), value: num, type: 'ИПУ', readingDate: `${month}-01` });
        }
        if (hasErrors) { setValidationErrors(errors); setError('Исправьте ошибки перед сохранением'); return; }
        if (batch.length === 0) { setError('Нет данных для сохранения'); return; }

        setSaving(true); setError(''); setSuccessMsg('');
        try {
            const result = await api.saveReadingsBatch(batch);
            const saved = result?.saved || 0;
            const serverErrors = result?.errors || [];
            if (saved > 0) setSuccessMsg(`Сохранено ${saved} показаний за ${month}`);
            if (serverErrors.length > 0) setError('Некоторые показания не сохранены:\n' + serverErrors.join('\n'));
            else if (saved === 0) setError('Ни одно показание не сохранено');
            setIpuInputs({}); setValidationErrors({});
            await loadAllReadings();
        } catch (err) { setError('Ошибка сохранения: ' + err.message); }
        finally { setSaving(false); }
    };

    const saveODPU = async () => {
        let hasErrors = false;
        const errors = {};
        const batch = [];
        for (const [key, val] of Object.entries(odpuInputs)) {
            if (val === '' || val === undefined) continue;
            const strValue = String(val).trim();
            if (strValue.length !== 6 || !/^\d+$/.test(strValue)) {
                errors[key] = 'Должно быть ровно 6 цифр';
                hasErrors = true;
                continue;
            }
            const num = parseInt(strValue);
            const [house, serviceId] = key.split('_');
            const acc = accounts.find(a => a.house === house);
            if (!acc) continue;
            batch.push({ accountId: acc.id, serviceId: parseInt(serviceId), value: num, type: 'ОДПУ', readingDate: `${odpuMonth}-01` });
        }
        if (hasErrors) { setValidationErrors(errors); setError('Исправьте ошибки перед сохранением'); return; }
        if (batch.length === 0) { setError('Нет данных для сохранения'); return; }

        setSaving(true); setError(''); setSuccessMsg('');
        try {
            const result = await api.saveReadingsBatch(batch);
            const saved = result?.saved || 0;
            const serverErrors = result?.errors || [];
            if (saved > 0) setSuccessMsg(`Сохранено ${saved} показаний ОДПУ за ${odpuMonth}`);
            if (serverErrors.length > 0) setError('Некоторые показания не сохранены:\n' + serverErrors.join('\n'));
            else if (saved === 0) setError('Ни одно показание не сохранено');
            setOdpuInputs({}); setValidationErrors({}); setOdpuWarnings({});
            await loadAllReadings();
        } catch (err) { setError('Ошибка сохранения: ' + err.message); }
        finally { setSaving(false); }
    };

    const filledCount = Object.values(ipuInputs).filter(v => v !== '' && v !== undefined).length;

    const odpuRows = useMemo(() => {
        const rows = [];
        for (const house of houses) {
            for (const s of meteredServices) {
                const key = `${house}_${s.id}_${odpuMonth}`;
                const accountForHouse = accounts.find(a => a.house === house);
                const prev = accountForHouse ? getPrevReading(accountForHouse.id, s.id, 'ОДПУ', odpuMonth) : 0;
                const currentReadings = accountForHouse ? getReadingForMonth(accountForHouse.id, s.id, 'ОДПУ', odpuMonth) : [];
                const currentVal = currentReadings.length > 0 ? currentReadings[0].value : '';
                const locked = accountForHouse ? hasLaterReadings(accountForHouse.id, s.id, 'ОДПУ', odpuMonth) && !!currentVal : false;
                rows.push({ house, service: s, key, prev, current: currentVal, locked });
            }
        }
        return rows;
    }, [houses, meteredServices, odpuMonth, allReadings, accounts]);

    return (
        <div className="card">
            <div className="card-header-custom">Показания приборов учета (Пункт 2 ТЗ)</div>
            <div className="card-body-custom">
                <ul className="nav nav-tabs mb-3">
                    <li className="nav-item"><button className={`nav-link ${activeTab === 'ipu' ? 'active' : ''}`} onClick={() => setActiveTab('ipu')}><i className="bi bi-house-door"></i> ИПУ</button></li>
                    <li className="nav-item"><button className={`nav-link ${activeTab === 'odpu' ? 'active' : ''}`} onClick={() => setActiveTab('odpu')}><i className="bi bi-building"></i> ОДПУ</button></li>
                </ul>

                {error && <div className="alert alert-danger alert-dismissible fade show"><i className="bi bi-exclamation-triangle"></i> {error}<button className="btn-close" onClick={() => setError('')}></button></div>}
                {successMsg && <div className="alert alert-success alert-dismissible fade show"><i className="bi bi-check-circle"></i> {successMsg}<button className="btn-close" onClick={() => setSuccessMsg('')}></button></div>}

                {activeTab === 'ipu' && (
                    <>
                        <div className="row mb-3">
                            <div className="col-md-3"><label className="form-label">Месяц</label><input type="month" className="form-control" value={month} onChange={e => { setMonth(e.target.value); setIpuInputs({}); setValidationErrors({}); }} /></div>
                            <div className="col-md-3"><label className="form-label">Услуга</label><select className="form-select" value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}><option value="all">Все</option>{meteredServices.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                            <div className="col-md-4"><label className="form-label">Поиск</label><input type="text" className="form-control" placeholder="Адрес, фамилия или номер..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} maxLength={200} /></div>
                        </div>
                        {loading ? <div className="text-center py-5"><div className="spinner-border text-primary"></div></div> : (
                            <>
                                <div className="mb-2"><small className="text-muted">Строк: {flatRows.length} | Заполнено: {filledCount}</small></div>
                                <div className="table-responsive">
                                    <table className="table table-hover table-sm">
                                        <thead className="table-light"><tr><th>Счет</th><th>Адрес</th><th>Владелец</th><th>Услуга</th><th>Пред.</th><th>Текущее</th><th>Статус</th></tr></thead>
                                        <tbody>
                                        {paginatedRows.map(({ account, service, key, prev, current, locked }) => {
                                            const val = ipuInputs[key] !== undefined ? ipuInputs[key] : current;
                                            const error = validationErrors[key];
                                            let status = '', statusClass = '', rowClass = '';
                                            if (locked) { status = '🔒 Закрыт'; statusClass = 'text-secondary'; rowClass = 'table-secondary'; }
                                            else if (error) { status = '✗ Ошибка'; statusClass = 'text-danger fw-bold'; rowClass = 'table-danger'; }
                                            else if (val === '' || val === undefined) { status = '○ Не введено'; statusClass = 'text-warning'; }
                                            else { status = '✓ Ок'; statusClass = 'text-success'; }
                                            return (
                                                <tr key={key} className={rowClass}>
                                                    <td><strong>{account.id}</strong></td>
                                                    <td><div style={{ maxWidth: '180px', wordWrap: 'break-word', whiteSpace: 'normal', fontSize: '13px' }}>{account.address}</div></td>
                                                    <td><div style={{ maxWidth: '130px', wordWrap: 'break-word', whiteSpace: 'normal', fontSize: '13px' }}>{account.ownerName}</div></td>
                                                    <td style={{ fontSize: '13px' }}>{service.name}</td>
                                                    <td className="text-center">{prev}</td>
                                                    <td>
                                                        {locked ? <span className="text-muted small">{current || '—'}</span> :
                                                            <input type="number" className={`form-control form-control-sm ${error ? 'is-invalid' : ''}`} style={{ width: '110px' }} value={val}
                                                                   onChange={e => validateSixDigits(key, e.target.value, prev, false)} placeholder="000000" min="0" max="999999" />}
                                                        {error && <div className="invalid-feedback" style={{ display: 'block', fontSize: '10px' }}>{error}</div>}
                                                    </td>
                                                    <td><span className={statusClass} style={{ fontSize: '13px' }}>{status}</span></td>
                                                </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                </div>
                                {totalPages > 1 && (
                                    <div className="d-flex justify-content-between mt-2">
                                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}><i className="bi bi-chevron-left"></i> Назад</button>
                                        <small className="text-muted">Стр. {page + 1} из {totalPages}</small>
                                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Вперёд</button>
                                    </div>
                                )}
                                <div className="d-flex gap-3 mt-3">
                                    <button className="btn btn-success" onClick={saveIPU} disabled={saving || filledCount === 0}>{saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Сохранение...</> : <><i className="bi bi-check-lg"></i> Сохранить</>}</button>
                                    <button className="btn btn-outline-secondary" onClick={loadAllReadings} disabled={saving}><i className="bi bi-arrow-clockwise"></i> Обновить</button>
                                </div>
                            </>
                        )}
                    </>
                )}

                {activeTab === 'odpu' && (
                    <>
                        <div className="row mb-3">
                            <div className="col-md-3"><label className="form-label">Месяц</label><input type="month" className="form-control" value={odpuMonth} onChange={e => { setOdpuMonth(e.target.value); setOdpuInputs({}); setOdpuWarnings({}); }} /></div>
                            <div className="col-md-3"><label className="form-label">Услуга</label><select className="form-select" value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}><option value="all">Все</option>{meteredServices.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                            <div className="col-md-4"><label className="form-label">Поиск по дому</label><input type="text" className="form-control" placeholder="Название дома..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} maxLength={200} /></div>
                        </div>
                        {loading ? <div className="text-center py-5"><div className="spinner-border text-primary"></div></div> : (
                            <div className="table-responsive">
                                <table className="table table-hover table-sm">
                                    <thead className="table-light"><tr><th>Дом</th><th>Услуга</th><th>Пред.</th><th>Текущее</th><th>Статус</th></tr></thead>
                                    <tbody>
                                    {odpuRows
                                        .filter(row => {
                                            if (serviceFilter !== 'all' && row.service.id !== parseInt(serviceFilter)) return false;
                                            if (searchQuery && !row.house.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                                            return true;
                                        })
                                        .map(({ house, service, key, prev, current, locked }) => {
                                            const val = odpuInputs[key] !== undefined ? odpuInputs[key] : current;
                                            const error = validationErrors[key];
                                            const warning = odpuWarnings[key];
                                            let status = '', statusClass = '';
                                            if (locked) { status = '🔒 Закрыт'; statusClass = 'text-secondary'; }
                                            else if (error) { status = '✗ Ошибка'; statusClass = 'text-danger'; }
                                            else if (val === '' || val === undefined) { status = '○ Не введено'; statusClass = 'text-warning'; }
                                            else if (warning) { status = '⚠ Предупреждение'; statusClass = 'text-warning'; }
                                            else { status = '✓ Ок'; statusClass = 'text-success'; }
                                            return (
                                                <tr key={key} className={locked ? 'table-secondary' : warning ? 'table-warning' : ''}>
                                                    <td>{house}</td>
                                                    <td>{service.name}</td>
                                                    <td className="text-center">{prev}</td>
                                                    <td>
                                                        {locked ? <span className="text-muted small">{current || '—'}</span> :
                                                            <input type="number" className={`form-control form-control-sm ${error ? 'is-invalid' : ''}`} style={{ width: '120px' }} value={val}
                                                                   onChange={e => validateSixDigits(key, e.target.value, prev, true)} placeholder="000000" min="0" max="999999" />}
                                                        {error && <div className="invalid-feedback" style={{ display: 'block', fontSize: '10px' }}>{error}</div>}
                                                        {warning && <small className="text-warning" style={{ display: 'block', fontSize: '10px', maxWidth: '200px' }}>{warning}</small>}
                                                    </td>
                                                    <td><span className={statusClass} style={{ fontSize: '13px' }}>{status}</span></td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                <button className="btn btn-success mt-3" onClick={saveODPU} disabled={saving}>{saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Сохранение...</> : <><i className="bi bi-check-lg"></i> Сохранить ОДПУ</>}</button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}