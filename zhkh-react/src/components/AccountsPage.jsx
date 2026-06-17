import { useState, useContext, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { api } from '../api/client';
import AccountModal from './AccountModal';

export default function AccountsPage() {
    const { accounts, setAccounts } = useContext(AppContext);
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const fetchAccounts = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = search.trim()
                ? await api.searchAccounts(search.trim())
                : await api.getAccounts();
            setAccounts(data);
        } catch (err) {
            setError('Ошибка загрузки лицевых счетов: ' + err.message);
        } finally {
            setLoading(false);
        }
    }, [search, setAccounts]);

    useEffect(() => {
        fetchAccounts();
    }, [fetchAccounts]);

    const handleAdd = () => {
        setEditingAccount(null);
        setModalOpen(true);
    };

    const handleEdit = (account) => {
        setEditingAccount(account);
        setModalOpen(true);
    };

    const handleDelete = (account) => {
        setDeleteConfirm(account);
    };

    const confirmDelete = async () => {
        if (!deleteConfirm) return;
        setError('');
        try {
            await api.deleteAccount(deleteConfirm.id);
            setAccounts(prev => prev.filter(a => a.id !== deleteConfirm.id));
            setDeleteConfirm(null);
        } catch (err) {
            setError('Ошибка удаления: ' + err.message);
            setDeleteConfirm(null);
        }
    };

    const handleSave = async (data) => {
        setError('');
        try {
            if (data.id) {
                const updated = await api.updateAccount(data.id, data);
                setAccounts(prev => prev.map(a => a.id === data.id ? updated : a));
            } else {
                const created = await api.createAccount(data);
                setAccounts(prev => [...prev, created]);
            }
            setModalOpen(false);
        } catch (err) {
            throw err;
        }
    };

    const filtered = accounts.filter(a =>
        !search.trim() ? true :
            a.address?.toLowerCase().includes(search.toLowerCase()) ||
            a.ownerName?.toLowerCase().includes(search.toLowerCase()) ||
            String(a.id).includes(search)
    );

    return (
        <div className="card">
            <div className="card-header-custom d-flex justify-content-between align-items-center">
                <span>Лицевые счета</span>
                <button className="btn btn-primary btn-sm" onClick={handleAdd} disabled={loading}>
                    <i className="bi bi-plus"></i> Добавить счет
                </button>
            </div>
            <div className="card-body-custom">
                <div className="row mb-3 align-items-end">
                    <div className="col-md-6 search-box">
                        <label className="form-label">Поиск</label>
                        <div className="input-group">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Поиск по адресу, владельцу или номеру..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                maxLength={200}
                            />
                            <button className="btn btn-outline-secondary" onClick={fetchAccounts} disabled={loading}>
                                <i className="bi bi-search"></i>
                            </button>
                        </div>
                    </div>
                    <div className="col-md-6 text-end">
                        <small className="text-muted">Всего: {accounts.length} счетов</small>
                    </div>
                </div>

                {error && (
                    <div className="alert alert-danger alert-dismissible fade show">
                        <i className="bi bi-exclamation-triangle"></i> {error}
                        <button className="btn-close" onClick={() => setError('')}></button>
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead>
                        <tr>
                            <th>№ счета</th>
                            <th>Дом</th>
                            <th>Квартира</th>
                            <th>Владелец</th>
                            <th>Площадь (м²)</th>
                            <th>Жильцов</th>
                            <th>Email</th>
                            <th>Адрес</th>
                            <th style={{ width: '140px' }}>Действия</th>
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
                                        {search.trim() ? `Ничего не найдено по запросу "${search}"` : 'Нет лицевых счетов'}
                                    </p>
                                </td>
                            </tr>
                        ) : (
                            filtered.map(a => (
                                <tr key={a.id}>
                                    <td><strong>{a.id}</strong></td>
                                    <td>{a.house}</td>
                                    <td>{a.apartment || '—'}</td>
                                    <td>
                                        <div style={{ maxWidth: '180px', wordWrap: 'break-word', whiteSpace: 'normal' }}>
                                            {a.ownerName}
                                        </div>
                                    </td>
                                    <td>{a.area}</td>
                                    <td>{a.residents}</td>
                                    <td>
                                        {a.email
                                            ? <span style={{ wordBreak: 'break-all' }}>{a.email}</span>
                                            : <span className="text-muted">—</span>
                                        }
                                    </td>
                                    <td>
                                        <div style={{ maxWidth: '200px', wordWrap: 'break-word', whiteSpace: 'normal' }}>
                                            {a.address}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="d-flex gap-1">
                                            <button className="btn btn-sm btn-outline-primary btn-action" onClick={() => handleEdit(a)} title="Редактировать">
                                                <i className="bi bi-pencil"></i>
                                            </button>
                                            <button className="btn btn-sm btn-outline-info btn-action" onClick={() => navigate('/calculation')} title="Начисления">
                                                <i className="bi bi-receipt"></i>
                                            </button>
                                            <button className="btn btn-sm btn-outline-danger btn-action" onClick={() => handleDelete(a)} title="Удалить">
                                                <i className="bi bi-trash"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>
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
                                <p>Вы действительно хотите удалить лицевой счет?</p>
                                <div className="card bg-light">
                                    <div className="card-body">
                                        <p className="mb-1"><strong>№ {deleteConfirm.id}</strong></p>
                                        <p className="mb-1" style={{ wordWrap: 'break-word' }}>{deleteConfirm.address}</p>
                                        <p className="mb-0">{deleteConfirm.ownerName}</p>
                                    </div>
                                </div>
                                <p className="text-danger mt-3 mb-0">
                                    <small>
                                        <i className="bi bi-exclamation-circle"></i> Будут удалены все связанные
                                        начисления, показания и перерасчеты.
                                    </small>
                                </p>
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Отмена</button>
                                <button className="btn btn-danger" onClick={confirmDelete}>
                                    <i className="bi bi-trash"></i> Удалить
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <AccountModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSave={handleSave}
                account={editingAccount}
            />
        </div>
    );
}