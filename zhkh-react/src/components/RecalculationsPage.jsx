import { useState, useContext, useEffect, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import { api } from '../api/client';
import RecalculationModal from './RecalculationModal';
import { formatMoney } from '../utils/helpers';

export default function RecalculationsPage() {
    const { recalculations, setRecalculations, accounts, services } = useContext(AppContext);
    const [modalOpen, setModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [approving, setApproving] = useState({});
    const [filterAccount, setFilterAccount] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');

    const fetchRecalculations = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = filterAccount !== 'all'
                ? await api.getRecalculationsByAccount(parseInt(filterAccount))
                : await api.getRecalculations();
            setRecalculations(data);
        } catch (err) {
            setError('Ошибка загрузки перерасчётов: ' + err.message);
        } finally {
            setLoading(false);
        }
    }, [filterAccount, setRecalculations]);

    useEffect(() => {
        fetchRecalculations();
    }, [fetchRecalculations]);

    const handleSave = async (data) => {
        setError('');
        try {
            const created = await api.createRecalculation(data);
            setRecalculations(prev => [...prev, created]);
            setModalOpen(false);
            setSuccessMsg('Перерасчёт успешно добавлен');
            setTimeout(() => setSuccessMsg(''), 3000);
        } catch (err) {
            throw err;
        }
    };

    const handleApprove = async (id) => {
        setApproving(prev => ({ ...prev, [id]: true }));
        setError('');
        try {
            const updated = await api.approveRecalculation(id);
            setRecalculations(prev =>
                prev.map(r => r.id === id ? updated : r)
            );
            setSuccessMsg(`Перерасчёт №${id} утверждён`);
            setTimeout(() => setSuccessMsg(''), 3000);
        } catch (err) {
            setError('Ошибка утверждения: ' + err.message);
        } finally {
            setApproving(prev => ({ ...prev, [id]: false }));
        }
    };

    const filtered = recalculations.filter(r => {
        if (filterAccount !== 'all' && r.accountId !== parseInt(filterAccount)) return false;
        if (filterStatus !== 'all' && r.status !== filterStatus) return false;
        return true;
    });

    return (
        <div className="card">
            <div className="card-header-custom d-flex justify-content-between align-items-center">
                <span>Перерасчёты (Пункт 6 ТЗ)</span>
                <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setModalOpen(true)}
                    disabled={loading}
                >
                    <i className="bi bi-plus"></i> Добавить перерасчёт
                </button>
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

                {/* Фильтры */}
                <div className="row mb-3">
                    <div className="col-md-3">
                        <label className="form-label">Лицевой счёт</label>
                        <select
                            className="form-select"
                            value={filterAccount}
                            onChange={e => setFilterAccount(e.target.value)}
                        >
                            <option value="all">Все счета</option>
                            {accounts.map(a => (
                                <option key={a.id} value={a.id}>
                                    №{a.id} — {a.ownerName}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-md-3">
                        <label className="form-label">Статус</label>
                        <select
                            className="form-select"
                            value={filterStatus}
                            onChange={e => setFilterStatus(e.target.value)}
                        >
                            <option value="all">Все</option>
                            <option value="Новый">Новый</option>
                            <option value="Учтен">Учтён</option>
                        </select>
                    </div>
                    <div className="col-md-6 text-end d-flex align-items-end justify-content-end">
                        <small className="text-muted">
                            Всего: {recalculations.length} перерасчётов
                            {filtered.length !== recalculations.length &&
                                ` (показано: ${filtered.length})`}
                        </small>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Счёт</th>
                                <th>Услуга</th>
                                <th>Период</th>
                                <th>Причина</th>
                                <th>Сумма</th>
                                <th>Статус</th>
                                <th style={{ width: '120px' }}>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-5">
                                        <div className="spinner-border text-primary"></div>
                                        <p className="mt-2 text-muted">Загрузка...</p>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-5">
                                        <i className="bi bi-inbox" style={{ fontSize: '48px', color: '#ccc' }}></i>
                                        <p className="mt-2 text-muted">
                                            {recalculations.length === 0
                                                ? 'Нет перерасчётов. Нажмите «Добавить перерасчёт»'
                                                : 'Нет перерасчётов по выбранным фильтрам'}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map(r => {
                                    const a = accounts.find(acc => acc.id === r.accountId);
                                    const s = services.find(sv => sv.id === r.serviceId);
                                    const isApproving = approving[r.id];

                                    return (
                                        <tr key={r.id} className={r.status === 'Новый' ? 'table-warning' : ''}>
                                            <td><strong>{r.id}</strong></td>
                                            <td>
                                                <div style={{ maxWidth: '150px', wordWrap: 'break-word', whiteSpace: 'normal', fontSize: '13px' }}>
                                                    {a ? `№${a.id} — ${a.ownerName}` : `Счёт ${r.accountId}`}
                                                </div>
                                            </td>
                                            <td>{s?.name || `Услуга ${r.serviceId}`}</td>
                                            <td>
                                                <small>
                                                    {r.dateFrom} — {r.dateTo}
                                                </small>
                                            </td>
                                            <td>
                                                <div style={{ maxWidth: '180px', wordWrap: 'break-word', whiteSpace: 'normal', fontSize: '13px' }}>
                                                    {r.reason}
                                                    {r.comment && (
                                                        <><br /><small className="text-muted">{r.comment}</small></>
                                                    )}
                                                </div>
                                            </td>
                                            <td className={Number(r.amount) < 0 ? 'text-danger' : 'text-success'}>
                                                <strong>
                                                    {Number(r.amount) > 0 ? '+' : ''}{formatMoney(r.amount)}
                                                </strong>
                                            </td>
                                            <td>
                                                <span className={`badge ${r.status === 'Учтен' ? 'bg-success' : 'bg-warning text-dark'}`}>
                                                    {r.status === 'Учтен' ? (
                                                        <><i className="bi bi-check-circle"></i> Учтён</>
                                                    ) : (
                                                        <><i className="bi bi-clock"></i> Новый</>
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                {r.status === 'Новый' && (
                                                    <button
                                                        className="btn btn-sm btn-outline-success btn-action"
                                                        onClick={() => handleApprove(r.id)}
                                                        disabled={isApproving}
                                                        title="Утвердить перерасчёт"
                                                    >
                                                        {isApproving ? (
                                                            <span className="spinner-border spinner-border-sm"></span>
                                                        ) : (
                                                            <i className="bi bi-check-lg"></i>
                                                        )}
                                                        {' '}Утвердить
                                                    </button>
                                                )}
                                                {r.status === 'Учтен' && (
                                                    <span className="text-muted small">
                                                        <i className="bi bi-check-circle text-success"></i>
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Пояснение */}
                <div className="alert alert-info mt-3 py-2">
                    <i className="bi bi-info-circle"></i>
                    <strong> Как работают перерасчёты:</strong>
                    <ul className="mb-0 mt-1 small">
                        <li><strong>Новый</strong> — перерасчёт создан, но ещё не влияет на расчёт квартплаты</li>
                        <li><strong>Учтён</strong> — перерасчёт утверждён и будет учтён при следующем расчёте</li>
                        <li>Отрицательная сумма уменьшает начисление, положительная — увеличивает</li>
                    </ul>
                </div>
            </div>

            <RecalculationModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSave={handleSave}
                accounts={accounts}
                services={services}
            />
        </div>
    );
}