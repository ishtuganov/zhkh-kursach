import { useState, useContext, useEffect, useCallback } from 'react';
import { AppContext } from '../context/AppContext';
import { api } from '../api/client';
import ServiceModal from './ServiceModal';

export default function ServicesPage() {
    const { services, setServices } = useContext(AppContext);
    const [activeTab, setActiveTab] = useState('services');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingService, setEditingService] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [tariffFilter, setTariffFilter] = useState('all');
    const [tariffs, setTariffs] = useState({});
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const fetchServices = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await api.getServices();
            setServices(data);
        } catch (err) {
            setError('Ошибка загрузки услуг: ' + err.message);
        } finally {
            setLoading(false);
        }
    }, [setServices]);

    const fetchTariffs = useCallback(async (serviceId) => {
        try {
            const data = await api.getTariffs(serviceId);
            setTariffs(prev => ({ ...prev, [serviceId]: data }));
        } catch (err) {
            console.error('Ошибка загрузки тарифов:', err);
        }
    }, []);

    useEffect(() => {
        fetchServices();
    }, [fetchServices]);

    useEffect(() => {
        services.forEach(s => fetchTariffs(s.id));
    }, [services, fetchTariffs]);

    const handleAdd = () => {
        setEditingService(null);
        setModalOpen(true);
    };

    const handleEdit = (service) => {
        const serviceTariffs = tariffs[service.id] || [];
        const currentTariff = serviceTariffs.length > 0 ? serviceTariffs[0] : null;
        setEditingService({ ...service, currentTariff });
        setModalOpen(true);
    };

    const handleDelete = (service) => {
        setDeleteConfirm(service);
    };

    const confirmDelete = async () => {
        if (!deleteConfirm) return;
        setError('');
        try {
            await api.deleteService(deleteConfirm.id);
            setServices(prev => prev.filter(s => s.id !== deleteConfirm.id));
            setTariffs(prev => {
                const next = { ...prev };
                delete next[deleteConfirm.id];
                return next;
            });
            setDeleteConfirm(null);
        } catch (err) {
            setError('Ошибка удаления: ' + err.message);
            setDeleteConfirm(null);
        }
    };

    const handleSave = async (data) => {
        setError('');
        try {
            let savedService;
            if (data.id) {
                savedService = await api.updateService(data.id, {
                    name: data.name,
                    unit: data.unit,
                    type: data.type,
                    normatives: data.normatives,
                });
                setServices(prev => prev.map(s => s.id === data.id ? savedService : s));
            } else {
                savedService = await api.createService({
                    name: data.name,
                    unit: data.unit,
                    type: data.type,
                    normatives: data.normatives,
                });
                setServices(prev => [...prev, savedService]);
            }

            if (data.price && data.dateFrom && savedService?.id) {
                const serviceTariffs = tariffs[savedService.id] || [];
                const currentTariff = serviceTariffs.length > 0 ? serviceTariffs[0] : null;

                const tariffPayload = {
                    price: parseFloat(data.price),
                    dateFrom: data.dateFrom,
                    dateTo: data.dateTo || null,
                };

                if (data.tariffId || currentTariff?.id) {
                    const tariffId = data.tariffId || currentTariff.id;
                    await api.updateTariff(savedService.id, tariffId, tariffPayload);
                } else {
                    await api.createTariff(savedService.id, tariffPayload);
                }
                await fetchTariffs(savedService.id);
            }

            setModalOpen(false);
        } catch (err) {
            throw err;
        }
    };

    const allTariffs = services.flatMap(s => {
        const serviceTariffs = tariffs[s.id] || [];
        return serviceTariffs.map(t => ({ ...t, serviceName: s.name, serviceId: s.id }));
    });

    const filteredTariffs = tariffFilter === 'all'
        ? allTariffs
        : allTariffs.filter(t => t.serviceId === parseInt(tariffFilter));

    return (
        <div className="card">
            <div className="card-header-custom d-flex justify-content-between align-items-center">
                <span>Услуги, нормативы и тарифы (Пункт 1 ТЗ)</span>
                <button className="btn btn-primary btn-sm" onClick={handleAdd} disabled={loading}>
                    <i className="bi bi-plus"></i> Добавить услугу
                </button>
            </div>
            <div className="card-body-custom">
                {error && (
                    <div className="alert alert-danger alert-dismissible fade show">
                        <i className="bi bi-exclamation-triangle"></i> {error}
                        <button className="btn-close" onClick={() => setError('')}></button>
                    </div>
                )}

                <ul className="nav nav-tabs mb-3">
                    {[
                        { key: 'services', label: 'Услуги' },
                        { key: 'normatives', label: 'Нормативы' },
                        { key: 'tariffs', label: 'История тарифов' },
                    ].map(tab => (
                        <li className="nav-item" key={tab.key}>
                            <button
                                className={`nav-link ${activeTab === tab.key ? 'active' : ''}`}
                                onClick={() => setActiveTab(tab.key)}
                            >
                                {tab.label}
                            </button>
                        </li>
                    ))}
                </ul>

                {activeTab === 'services' && (
                    <div className="table-responsive">
                        <table className="table table-hover">
                            <thead>
                            <tr>
                                <th>Наименование</th>
                                <th>Ед. изм.</th>
                                <th>Тип</th>
                                <th>Текущий тариф (руб)</th>
                                <th>Действует</th>
                                <th style={{ width: '130px' }}>Действия</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-5">
                                        <div className="spinner-border text-primary"></div>
                                        <p className="mt-2 text-muted">Загрузка...</p>
                                    </td>
                                </tr>
                            ) : services.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-5">
                                        <i className="bi bi-inbox" style={{ fontSize: '48px', color: '#ccc' }}></i>
                                        <p className="mt-2 text-muted">Нет услуг.</p>
                                    </td>
                                </tr>
                            ) : (
                                services.map(s => {
                                    const serviceTariffs = tariffs[s.id] || [];
                                    const currentTariff = serviceTariffs.length > 0 ? serviceTariffs[0] : null;
                                    return (
                                        <tr key={s.id}>
                                            <td>
                                                <div style={{ maxWidth: '250px', wordWrap: 'break-word', whiteSpace: 'normal' }}>
                                                    {s.name}
                                                </div>
                                            </td>
                                            <td>{s.unit}</td>
                                            <td><span className="badge bg-secondary">{s.type}</span></td>
                                            <td>
                                                {currentTariff
                                                    ? Number(currentTariff.price).toFixed(2)
                                                    : <span className="text-muted">—</span>
                                                }
                                            </td>
                                            <td>
                                                {currentTariff
                                                    ? `${currentTariff.dateFrom} — ${currentTariff.dateTo || 'н/д'}`
                                                    : <span className="text-muted">—</span>
                                                }
                                            </td>
                                            <td>
                                                <button
                                                    className="btn btn-sm btn-outline-primary btn-action"
                                                    onClick={() => handleEdit(s)}
                                                >
                                                    <i className="bi bi-pencil"></i>
                                                </button>
                                                <button
                                                    className="btn btn-sm btn-outline-danger btn-action"
                                                    onClick={() => handleDelete(s)}
                                                >
                                                    <i className="bi bi-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'normatives' && (
                    <div className="table-responsive">
                        <table className="table table-hover">
                            <thead>
                            <tr>
                                <th>Услуга</th>
                                <th>Тип помещения</th>
                                <th>Норматив на чел.</th>
                                <th>Ед. изм.</th>
                                <th>Действует с</th>
                            </tr>
                            </thead>
                            <tbody>
                            {services.flatMap(s =>
                                (s.normatives || []).map((n, i) => (
                                    <tr key={`${s.id}-${i}`}>
                                        <td>{s.name}</td>
                                        <td>{n.type || 'Стандарт'}</td>
                                        <td>{n.value}</td>
                                        <td>{s.unit}/чел</td>
                                        <td>{tariffs[s.id]?.[0]?.dateFrom || '—'}</td>
                                    </tr>
                                ))
                            )}
                            {services.every(s => !s.normatives || s.normatives.length === 0) && (
                                <tr>
                                    <td colSpan="5" className="text-center text-muted py-4">
                                        <i className="bi bi-info-circle"></i> Нормативы не заданы
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 'tariffs' && (
                    <>
                        <div className="mb-3">
                            <select
                                className="form-select"
                                style={{ maxWidth: '350px' }}
                                value={tariffFilter}
                                onChange={e => setTariffFilter(e.target.value)}
                            >
                                <option value="all">Все услуги</option>
                                {services.map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="table-responsive">
                            <table className="table table-hover">
                                <thead>
                                <tr>
                                    <th>Услуга</th>
                                    <th>Цена (руб)</th>
                                    <th>Действует с</th>
                                    <th>Действует по</th>
                                </tr>
                                </thead>
                                <tbody>
                                {filteredTariffs.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="text-center text-muted py-4">
                                            Нет данных о тарифах
                                        </td>
                                    </tr>
                                ) : (
                                    filteredTariffs.map((t, i) => (
                                        <tr key={`${t.serviceId}-${i}`}>
                                            <td>{t.serviceName}</td>
                                            <td><strong>{Number(t.price).toFixed(2)}</strong></td>
                                            <td>{t.dateFrom}</td>
                                            <td>{t.dateTo || 'по н.в.'}</td>
                                        </tr>
                                    ))
                                )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {deleteConfirm && (
                <div className="modal fade show" style={{ display: 'block', background: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header bg-danger text-white">
                                <h5 className="modal-title">
                                    <i className="bi bi-exclamation-triangle"></i> Подтверждение удаления
                                </h5>
                                <button className="btn-close btn-close-white" onClick={() => setDeleteConfirm(null)}></button>
                            </div>
                            <div className="modal-body">
                                <p>Вы действительно хотите удалить услугу?</p>
                                <div className="card bg-light">
                                    <div className="card-body">
                                        <p className="mb-0"><strong>{deleteConfirm.name}</strong></p>
                                    </div>
                                </div>
                                <p className="text-danger mt-3 mb-0">
                                    <small>
                                        Будут удалены все связанные тарифы, начисления и показания.
                                    </small>
                                </p>
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Отмена</button>
                                <button className="btn btn-danger" onClick={confirmDelete}>Удалить</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ServiceModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSave={handleSave}
                service={editingService}
                existingServices={services}
            />
        </div>
    );
}