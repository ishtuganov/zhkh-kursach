import { useState, useContext, useEffect, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import { api } from '../api/client';

export default function AuditPage() {
    const { auditLog, setAuditLog } = useContext(AppContext);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [clearing, setClearing] = useState(false);
    const [page, setPage] = useState(0);
    const PAGE_SIZE = 25;

    const fetchAudit = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = search.trim()
                ? await api.searchAudit(search.trim())
                : await api.getAudit();
            setAuditLog(data);
        } catch (err) {
            setError('Ошибка загрузки журнала: ' + err.message);
        } finally {
            setLoading(false);
        }
    }, [search, setAuditLog]);

    useEffect(() => {
        fetchAudit();
    }, [fetchAudit]);

    const handleClear = async () => {
        setClearing(true);
        // Имитация очистки
        setTimeout(() => {
            setAuditLog([]);
            setClearing(false);
        }, 500);
    };

    const filtered = auditLog;

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    // Группировка по датам
    const groupedByDate = paginated.reduce((acc, record) => {
        const date = record.timestamp?.split(',')[0] || '—';
        if (!acc[date]) acc[date] = [];
        acc[date].push(record);
        return acc;
    }, {});

    const getActionIcon = (action) => {
        if (action?.includes('Вход')) return 'bi-box-arrow-in-right text-success';
        if (action?.includes('Ошибк') || action?.includes('ошибк')) return 'bi-exclamation-circle text-danger';
        if (action?.includes('Удален')) return 'bi-trash text-danger';
        if (action?.includes('Создан') || action?.includes('Добавлен')) return 'bi-plus-circle text-primary';
        if (action?.includes('Расчет') || action?.includes('Расчёт')) return 'bi-calculator text-info';
        if (action?.includes('Редакт') || action?.includes('Изменен')) return 'bi-pencil text-warning';
        return 'bi-journal-text text-muted';
    };

    return (
        <div className="card">
            <div className="card-header-custom d-flex justify-content-between align-items-center">
                <span>
                    <i className="bi bi-journal-text"></i> Журнал изменений
                </span>
                <div>
                    <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={handleClear}
                        disabled={clearing || auditLog.length === 0}
                    >
                        {clearing ? (
                            <><span className="spinner-border spinner-border-sm me-1"></span> Очистка...</>
                        ) : (
                            <><i className="bi bi-trash"></i> Очистить журнал</>
                        )}
                    </button>
                </div>
            </div>
            <div className="card-body-custom">
                {error && (
                    <div className="alert alert-danger alert-dismissible fade show">
                        <i className="bi bi-exclamation-triangle"></i> {error}
                        <button className="btn-close" onClick={() => setError('')}></button>
                    </div>
                )}

                <div className="row mb-3 align-items-end">
                    <div className="col-md-6 search-box">
                        <label className="form-label">Поиск по журналу</label>
                        <div className="input-group">
                            <span className="input-group-text">
                                <i className="bi bi-search"></i>
                            </span>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Действие, пользователь, детали..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                maxLength={200}
                            />
                        </div>
                    </div>
                    <div className="col-md-6 text-end">
                        <small className="text-muted">
                            Всего записей: {filtered.length}
                            {search && filtered.length !== auditLog.length &&
                                ` (найдено: ${filtered.length})`}
                        </small>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary"></div>
                        <p className="mt-2 text-muted">Загрузка журнала...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-5">
                        <i className="bi bi-journal-x" style={{ fontSize: '48px', color: '#ccc' }}></i>
                        <p className="mt-2 text-muted">
                            {search.trim()
                                ? `Ничего не найдено по запросу "${search}"`
                                : 'Журнал пуст. Все действия будут записываться автоматически.'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="table-responsive">
                            <table className="table table-hover table-sm">
                                <thead className="table-light">
                                    <tr>
                                        <th style={{ width: '160px' }}>Дата / Время</th>
                                        <th style={{ width: '130px' }}>Пользователь</th>
                                        <th>Действие</th>
                                        <th>Детали</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Object.entries(groupedByDate).map(([date, records]) => (
                                        records.map((r, i) => (
                                            <tr key={r.id || `${date}-${i}`}>
                                                <td>
                                                    <small className="text-muted">{r.timestamp}</small>
                                                </td>
                                                <td>
                                                    <span className="badge bg-light text-dark">
                                                        <i className="bi bi-person"></i> {r.user || 'Система'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <i className={`bi ${getActionIcon(r.action)} me-1`}></i>
                                                    <span style={{ fontSize: '13px' }}>{r.action}</span>
                                                </td>
                                                <td>
                                                    <div style={{
                                                        maxWidth: '300px',
                                                        wordWrap: 'break-word',
                                                        whiteSpace: 'normal',
                                                        fontSize: '13px',
                                                    }}>
                                                        {r.details || '—'}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Пагинация */}
                        {totalPages > 1 && (
                            <div className="d-flex justify-content-between align-items-center mt-3">
                                <button
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => setPage(p => Math.max(0, p - 1))}
                                    disabled={page === 0}
                                >
                                    <i className="bi bi-chevron-left"></i> Назад
                                </button>
                                <small className="text-muted">
                                    Страница {page + 1} из {totalPages}
                                    {' | '}
                                    Записи {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)}
                                    {' из '}{filtered.length}
                                </small>
                                <button
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                                    disabled={page >= totalPages - 1}
                                >
                                    Вперёд <i className="bi bi-chevron-right"></i>
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}