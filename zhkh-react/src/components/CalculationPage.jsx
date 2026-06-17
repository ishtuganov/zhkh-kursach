import { useState, useContext, useEffect, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { api } from '../api/client';
import { formatMoney } from '../utils/helpers';

export default function CalculationPage() {
    const { accounts, services, charges, setCharges } = useContext(AppContext);
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const [period, setPeriod] = useState(defaultMonth);
    const [houseFilter, setHouseFilter] = useState('all');
    const [detailAccountId, setDetailAccountId] = useState('');
    const [calculating, setCalculating] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [loadedCharges, setLoadedCharges] = useState([]);

    const houses = useMemo(() => [...new Set(accounts.map(a => a.house))], [accounts]);

    const runCalculation = async () => {
        if (!period) {
            setError('Выберите период для расчёта');
            return;
        }

        setCalculating(true);
        setError('');
        setSuccessMsg('');
        setLoadedCharges([]);

        try {
            const data = await api.runCalculation(period, houseFilter);
            setLoadedCharges(data);
            setCharges(prev => {
                // Удалить старые начисления за этот период и дом
                const filtered = prev.filter(c => {
                    if (c.period !== period) return true;
                    if (houseFilter === 'all') return false;
                    const acc = accounts.find(a => a.id === c.accountId);
                    return !acc || acc.house !== houseFilter;
                });
                return [...filtered, ...data];
            });
            setSuccessMsg(`Расчёт за ${period} выполнен. Создано начислений: ${data.length}`);
        } catch (err) {
            setError('Ошибка расчёта: ' + err.message);
        } finally {
            setCalculating(false);
        }
    };

    // Детализация по счёту
    const detailAccount = detailAccountId
        ? accounts.find(a => a.id === parseInt(detailAccountId))
        : null;

    const accountCharges = useMemo(() => {
        if (!detailAccountId) return [];
        // Берём из загруженных + из контекста
        const all = [...charges, ...loadedCharges];
        const unique = [];
        const seen = new Set();
        for (const c of all) {
            if (!seen.has(c.id)) {
                seen.add(c.id);
                unique.push(c);
            }
        }
        return unique.filter(c => c.accountId === parseInt(detailAccountId));
    }, [charges, loadedCharges, detailAccountId]);

    // Только что рассчитанные начисления
    const currentPeriodCharges = useMemo(() => {
        return loadedCharges.length > 0
            ? loadedCharges
            : charges.filter(c => c.period === period);
    }, [charges, loadedCharges, period]);

    return (
        <>
            <div className="card">
                <div className="card-header-custom">
                    Расчёт квартплаты (Пункты 3, 4, 5 ТЗ)
                </div>
                <div className="card-body-custom">
                    {error && (
                        <div className="alert alert-danger alert-dismissible fade show">
                            <i className="bi bi-exclamation-triangle"></i> {error}
                            <button className="btn-close" onClick={() => setError('')}></button>
                        </div>
                    )}
                    {successMsg && (
                        <div className="alert alert-success alert-dismissible fade show">
                            <i className="bi bi-check-circle"></i> {successMsg}
                            <button className="btn-close" onClick={() => setSuccessMsg('')}></button>
                        </div>
                    )}

                    <div className="row mb-3">
                        <div className="col-md-3">
                            <label className="form-label">
                                Период <span className="text-danger">*</span>
                            </label>
                            <input
                                type="month"
                                className="form-control"
                                value={period}
                                onChange={e => setPeriod(e.target.value)}
                            />
                        </div>
                        <div className="col-md-3">
                            <label className="form-label">Дом</label>
                            <select
                                className="form-select"
                                value={houseFilter}
                                onChange={e => setHouseFilter(e.target.value)}
                            >
                                <option value="all">Все дома</option>
                                {houses.map(h => (
                                    <option key={h} value={h}>{h}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-3 d-flex align-items-end">
                            <button
                                className="btn btn-primary w-100"
                                onClick={runCalculation}
                                disabled={calculating || !period}
                            >
                                {calculating ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                        Расчёт...
                                    </>
                                ) : (
                                    <><i className="bi bi-calculator"></i> Выполнить расчёт</>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Результаты расчёта */}
                    {currentPeriodCharges.length > 0 && (
                        <div className="mt-3">
                            <h6>
                                <i className="bi bi-table"></i> Результаты расчёта за {period}
                                {houseFilter !== 'all' && ` (${houseFilter})`}
                            </h6>
                            <div className="table-responsive">
                                <table className="table table-hover table-sm">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Счёт</th>
                                            <th>Адрес</th>
                                            <th>Услуга</th>
                                            <th>Метод</th>
                                            <th>Объём</th>
                                            <th>Тариф</th>
                                            <th>Сумма</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {currentPeriodCharges.map(c => {
                                            const a = accounts.find(acc => acc.id === c.accountId);
                                            const s = services.find(sv => sv.id === c.serviceId);
                                            return (
                                                <tr key={c.id}>
                                                    <td><strong>{c.accountId}</strong></td>
                                                    <td>
                                                        <div style={{
                                                            maxWidth: '180px',
                                                            wordWrap: 'break-word',
                                                            whiteSpace: 'normal',
                                                            fontSize: '13px',
                                                        }}>
                                                            {a?.address || '—'}
                                                        </div>
                                                    </td>
                                                    <td>{s?.name || '—'}</td>
                                                    <td>
                                                        <span className="badge bg-light text-dark">
                                                            {c.method || '—'}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {c.volume != null ? Number(c.volume).toFixed(2) : '—'}
                                                        {' '}{s?.unit || ''}
                                                    </td>
                                                    <td>{c.price != null ? Number(c.price).toFixed(2) : '—'}</td>
                                                    <td>
                                                        <strong>{c.amount != null ? Number(c.amount).toFixed(2) : '—'}</strong>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {currentPeriodCharges.length === 0 && !calculating && loadedCharges.length === 0 && charges.length > 0 && (
                        <div className="alert alert-info mt-3">
                            <i className="bi bi-info-circle"></i> Нет начислений за выбранный период.
                            Выполните расчёт.
                        </div>
                    )}
                </div>
            </div>

            {/* Детализация по счёту */}
            <div className="card mt-3">
                <div className="card-header-custom">
                    Детализация начислений по счёту
                </div>
                <div className="card-body-custom">
                    <div className="row mb-3">
                        <div className="col-md-4">
                            <label className="form-label">Лицевой счёт</label>
                            <select
                                className="form-select"
                                value={detailAccountId}
                                onChange={e => setDetailAccountId(e.target.value)}
                            >
                                <option value="">Выберите счёт...</option>
                                {accounts.map(a => (
                                    <option key={a.id} value={a.id}>
                                        №{a.id} — {a.address} ({a.ownerName})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {detailAccountId && accountCharges.length === 0 && (
                        <div className="alert alert-warning">
                            <i className="bi bi-exclamation-circle"></i> Начислений по этому счёту не найдено.
                            Выполните расчёт за соответствующий период.
                        </div>
                    )}

                    {detailAccount && accountCharges.length > 0 && (
                        <div>
                            <div className="card bg-light mb-3">
                                <div className="card-body py-2">
                                    <strong>Счёт №{detailAccount.id}</strong> — {detailAccount.address}<br />
                                    <small className="text-muted">
                                        Владелец: {detailAccount.ownerName} |
                                        Площадь: {detailAccount.area} м² |
                                        Жильцов: {detailAccount.residents}
                                        {detailAccount.benefits?.length > 0 && (
                                            <> | Льготы: {detailAccount.benefits.map(b => b.name || b).join(', ')}</>
                                        )}
                                    </small>
                                </div>
                            </div>

                            <div className="table-responsive">
                                <table className="table table-sm table-bordered">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Период</th>
                                            <th>Услуга</th>
                                            <th>Метод</th>
                                            <th>Объём</th>
                                            <th>Тариф</th>
                                            <th>Сумма</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {accountCharges.map(c => {
                                            const s = services.find(sv => sv.id === c.serviceId);
                                            return (
                                                <tr key={c.id}>
                                                    <td>{c.period}</td>
                                                    <td>{s?.name || '—'}</td>
                                                    <td>{c.method || '—'}</td>
                                                    <td>
                                                        {c.volume != null ? Number(c.volume).toFixed(2) : '—'}
                                                        {' '}{s?.unit || ''}
                                                    </td>
                                                    <td>{c.price != null ? Number(c.price).toFixed(2) : '—'}</td>
                                                    <td>
                                                        {c.amount != null ? Number(c.amount).toFixed(2) : '—'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        <tr className="table-dark">
                                            <td colSpan="5"><strong>ИТОГО</strong></td>
                                            <td>
                                                <strong>
                                                    {accountCharges
                                                        .reduce((s, c) => s + (Number(c.amount) || 0), 0)
                                                        .toFixed(2)}
                                                </strong>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}