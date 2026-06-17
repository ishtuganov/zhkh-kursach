import { useState, useContext, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { formatMoney } from '../utils/helpers';
import { api } from '../api/client';

export default function EPDReportsPage() {
    const { accounts, services, charges, recalculations } = useContext(AppContext);
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const [activeTab, setActiveTab] = useState('epd');
    const [period, setPeriod] = useState(defaultMonth);
    const [epdAccountId, setEpdAccountId] = useState('');
    const [registerPeriod, setRegisterPeriod] = useState(defaultMonth);
    const [registerHouse, setRegisterHouse] = useState('all');
    const [emailStatus, setEmailStatus] = useState({});
    const [cabinetStatus, setCabinetStatus] = useState({});
    const [error, setError] = useState('');
    const [epdGenerated, setEpdGenerated] = useState(false);

    const houses = useMemo(() => [...new Set(accounts.map(a => a.house))], [accounts]);

    const generateEPD = () => {
        if (!period) {
            setError('Выберите период');
            return;
        }
        setError('');
        setEmailStatus({});
        setCabinetStatus({});
        setEpdGenerated(true);
    };

    const sendToEmail = async (accountId, email, fullName) => {
        if (!email) { setError(`У счёта №${accountId} не указан email.`); return; }
        setEmailStatus(prev => ({ ...prev, [accountId]: 'sending' }));
        try {
            await api.sendEPDEmail({
                email,
                fullName,
                period,
                address: accounts.find(a => a.id === accountId)?.address,
                accountId
            });
            setEmailStatus(prev => ({ ...prev, [accountId]: 'sent' }));
        } catch {
            setError('Ошибка отправки email');
            setEmailStatus(prev => ({ ...prev, [accountId]: '' }));
        }
    };

    const sendToCabinet = async (accountId) => {
        setCabinetStatus(prev => ({ ...prev, [accountId]: 'sending' }));
        try {
            const epdFile = `EPD_${period}_${accountId}_${Date.now()}.pdf`;
            await api.updateEpdFile(accountId, epdFile);
            setCabinetStatus(prev => ({ ...prev, [accountId]: 'sent' }));
        } catch {
            setError('Ошибка сохранения в личный кабинет');
            setCabinetStatus(prev => ({ ...prev, [accountId]: '' }));
        }
    };

    const sendAllToEmail = () => {
        let sent = 0, noEmail = 0;
        targetAccounts.forEach(a => {
            if (a.email) { sendToEmail(a.id, a.email); sent++; }
            else { noEmail++; }
        });
        if (noEmail > 0) setError(`Отправлено: ${sent}. Без email: ${noEmail}.`);
    };

    const sendAllToCabinet = () => {
        targetAccounts.forEach(a => sendToCabinet(a.id));
    };

    const targetAccounts = useMemo(() => {
        if (epdAccountId) {
            const a = accounts.find(acc => acc.id === parseInt(epdAccountId));
            return a ? [a] : [];
        }
        return accounts;
    }, [accounts, epdAccountId]);

    const registerTargets = useMemo(() => {
        return registerHouse === 'all' ? accounts : accounts.filter(a => a.house === registerHouse);
    }, [accounts, registerHouse]);

    const registerSummary = useMemo(() => {
        const summary = {};
        let totalArea = 0, totalResidents = 0;
        registerTargets.forEach(a => {
            totalArea += Number(a.area) || 0;
            totalResidents += a.residents || 0;
            charges.filter(c => c.accountId === a.id && c.period === registerPeriod).forEach(c => {
                const s = services.find(sv => sv.id === c.serviceId);
                const key = s?.name || 'Неизвестно';
                if (!summary[key]) summary[key] = { charged: 0, recalc: 0 };
                summary[key].charged += Number(c.amount) || 0;
            });
            recalculations.filter(r => r.accountId === a.id && r.status === 'Учтен').forEach(r => {
                const s = services.find(sv => sv.id === r.serviceId);
                const key = s?.name || 'Неизвестно';
                if (!summary[key]) summary[key] = { charged: 0, recalc: 0 };
                summary[key].recalc += Number(r.amount) || 0;
            });
        });
        return { summary, totalArea, totalResidents };
    }, [registerTargets, charges, recalculations, services, registerPeriod]);

    return (
        <>
            {error && (
                <div className="alert alert-danger alert-dismissible fade show">
                    <i className="bi bi-exclamation-triangle"></i> {error}
                    <button className="btn-close" onClick={() => setError('')}></button>
                </div>
            )}

            <ul className="nav nav-tabs mb-3">
                <li className="nav-item">
                    <button className={`nav-link ${activeTab === 'epd' ? 'active' : ''}`} onClick={() => setActiveTab('epd')}>
                        <i className="bi bi-file-earmark-pdf"></i> Единый платёжный документ (Пункт 7)
                    </button>
                </li>
                <li className="nav-item">
                    <button className={`nav-link ${activeTab === 'register' ? 'active' : ''}`} onClick={() => setActiveTab('register')}>
                        <i className="bi bi-table"></i> Реестр начислений (Пункт 8)
                    </button>
                </li>
            </ul>

            {activeTab === 'epd' && (
                <div className="card">
                    <div className="card-header-custom d-flex justify-content-between align-items-center">
                        <span>Формирование ЕПД</span>
                        {targetAccounts.length > 1 && (
                            <div>
                                <button className="btn btn-outline-info btn-sm me-2" onClick={sendAllToEmail}>
                                    <i className="bi bi-envelope"></i> Всем на email
                                </button>
                                <button className="btn btn-outline-primary btn-sm" onClick={sendAllToCabinet}>
                                    <i className="bi bi-person"></i> Всем в личный кабинет
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="card-body-custom">
                        <div className="row mb-3 no-print">
                            <div className="col-md-3">
                                <label className="form-label">Период</label>
                                <input type="month" className="form-control" value={period}
                                       onChange={e => { setPeriod(e.target.value); setEpdGenerated(false); }} />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Лицевой счёт</label>
                                <select className="form-select" value={epdAccountId}
                                        onChange={e => { setEpdAccountId(e.target.value); setEpdGenerated(false); }}>
                                    <option value="">Все счета</option>
                                    {accounts.map(a => <option key={a.id} value={a.id}>№{a.id} — {a.address}</option>)}
                                </select>
                            </div>
                            <div className="col-md-6 d-flex align-items-end no-print">
                                <button className="btn btn-primary me-2" onClick={generateEPD}>
                                    <i className="bi bi-file-earmark-pdf"></i> Сформировать ЕПД
                                </button>
                                <button className="btn btn-secondary" onClick={() => window.print()}>
                                    <i className="bi bi-printer"></i> Печать
                                </button>
                            </div>
                        </div>

                        {!epdGenerated && (
                            <div className="alert alert-info no-print">
                                Выберите период и счёт, затем нажмите «Сформировать ЕПД».
                            </div>
                        )}

                        {epdGenerated && targetAccounts.map(a => {
                            const accCharges = charges.filter(c => c.accountId === a.id && c.period === period);
                            const accRecalcs = recalculations.filter(r => r.accountId === a.id && r.status === 'Учтен');
                            if (accCharges.length === 0 && epdAccountId) {
                                return (
                                    <div key={a.id} className="alert alert-warning">
                                        Начислений за {period} по счёту №{a.id} не найдено. Выполните расчёт.
                                    </div>
                                );
                            }
                            if (accCharges.length === 0) return null;

                            const chargesTotal = accCharges.reduce((s, c) => s + (Number(c.amount) || 0), 0);
                            const recalcTotal = accRecalcs.reduce((s, r) => s + (Number(r.amount) || 0), 0);
                            const total = chargesTotal + recalcTotal;
                            const debt = 500;
                            const emailSent = emailStatus[a.id] === 'sent';
                            const emailSending = emailStatus[a.id] === 'sending';
                            const cabinetSent = cabinetStatus[a.id] === 'sent';
                            const cabinetSending = cabinetStatus[a.id] === 'sending';

                            return (
                                <div key={a.id} className="mb-4">
                                    <div className="d-flex justify-content-between align-items-center mb-2 no-print">
                                        <strong>Счёт №{a.id} — {a.ownerName}</strong>
                                        <div>
                                            <button className={`btn btn-sm me-2 ${emailSent ? 'btn-success' : emailSending ? 'btn-warning' : 'btn-outline-info'}`}
                                                    onClick={() => sendToEmail(a.id, a.email, a.ownerName)} disabled={emailSent || emailSending}>
                                                <i className={`bi ${emailSent ? 'bi-check-circle' : emailSending ? 'bi-hourglass-split' : 'bi-envelope'}`}></i>
                                                {' '}{emailSent ? 'Отправлено' : emailSending ? 'Отправка...' : 'На email'}
                                            </button>
                                            <button className={`btn btn-sm ${cabinetSent ? 'btn-success' : cabinetSending ? 'btn-warning' : 'btn-outline-primary'}`}
                                                    onClick={() => sendToCabinet(a.id)} disabled={cabinetSent || cabinetSending}>
                                                <i className={`bi ${cabinetSent ? 'bi-check-circle' : cabinetSending ? 'bi-hourglass-split' : 'bi-person'}`}></i>
                                                {' '}{cabinetSent ? 'В кабинете' : cabinetSending ? 'Отправка...' : 'В личный кабинет'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="epd-document">
                                        <div className="epd-header">
                                            <h3>ЕДИНЫЙ ПЛАТЁЖНЫЙ ДОКУМЕНТ</h3>
                                            <p>Получатель: <strong>{a.ownerName}</strong> | Лицевой счёт: <strong>{a.id}</strong></p>
                                            <p>Адрес: {a.address} | Период: <strong>{period}</strong> | Площадь: {a.area} м² | Жильцов: {a.residents}</p>
                                        </div>
                                        <table>
                                            <thead><tr><th>Услуга</th><th>Объём</th><th>Тариф (руб)</th><th>Начислено (руб)</th><th>Перерасчёт (руб)</th></tr></thead>
                                            <tbody>
                                            {accCharges.map(c => {
                                                const s = services.find(sv => sv.id === c.serviceId);
                                                const recalcForS = accRecalcs.filter(r => r.serviceId === c.serviceId).reduce((s, r) => s + (Number(r.amount) || 0), 0);
                                                return (
                                                    <tr key={c.id}>
                                                        <td style={{ wordBreak: 'break-word', maxWidth: '200px' }}>{s?.name || '—'}</td>
                                                        <td>{c.volume != null ? Number(c.volume).toFixed(2) : '—'} {s?.unit || ''}</td>
                                                        <td>{c.price != null ? Number(c.price).toFixed(2) : '—'}</td>
                                                        <td>{formatMoney((Number(c.amount) || 0) - recalcForS)}</td>
                                                        <td>{recalcForS !== 0 ? formatMoney(recalcForS) : '0.00'}</td>
                                                    </tr>
                                                );
                                            })}
                                            <tr className="table-dark"><td colSpan="3"><strong>ИТОГО начислено</strong></td><td colSpan="2"><strong>{formatMoney(total)}</strong></td></tr>
                                            <tr><td colSpan="3">Долг на начало периода</td><td colSpan="2">{formatMoney(debt)}</td></tr>
                                            <tr className="table-dark"><td colSpan="3"><strong>ВСЕГО К ОПЛАТЕ</strong></td><td colSpan="2"><strong>{formatMoney(total + debt)}</strong></td></tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {activeTab === 'register' && (
                <div className="card">
                    <div className="card-header-custom">Реестр начислений за период</div>
                    <div className="card-body-custom">
                        <div className="row mb-3 no-print">
                            <div className="col-md-3">
                                <label className="form-label">Период</label>
                                <input type="month" className="form-control" value={registerPeriod}
                                       onChange={e => setRegisterPeriod(e.target.value)} />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Дом</label>
                                <select className="form-select" value={registerHouse} onChange={e => setRegisterHouse(e.target.value)}>
                                    <option value="all">Все дома</option>
                                    {houses.map(h => <option key={h} value={h}>{h}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="card bg-light">
                            <div className="card-body">
                                <h5><i className="bi bi-table"></i> Реестр начислений {registerHouse !== 'all' && `— ${registerHouse}`} — {registerPeriod}</h5>
                                <p className="text-muted">Счетов: {registerTargets.length} | Площадь: {registerSummary.totalArea.toFixed(1)} м² | Жильцов: {registerSummary.totalResidents}</p>
                                <div className="table-responsive">
                                    <table className="table table-bordered table-sm">
                                        <thead className="table-light">
                                        <tr><th>Услуга</th><th className="text-end">Начислено (руб)</th><th className="text-end">Перерасчёт (руб)</th><th className="text-end">Итого (руб)</th><th className="text-end">Доля</th></tr>
                                        </thead>
                                        <tbody>
                                        {Object.entries(registerSummary.summary).length === 0 ? (
                                            <tr><td colSpan="5" className="text-center text-muted py-3">Нет данных. Выполните расчёт.</td></tr>
                                        ) : (
                                            (() => {
                                                let totalAll = 0;
                                                const rows = Object.entries(registerSummary.summary).map(([name, vals]) => {
                                                    const subtotal = vals.charged + vals.recalc;
                                                    totalAll += subtotal;
                                                    return { name, charged: vals.charged, recalc: vals.recalc, subtotal };
                                                });
                                                return rows.map(row => (
                                                    <tr key={row.name}>
                                                        <td>{row.name}</td>
                                                        <td className="text-end">{formatMoney(row.charged)}</td>
                                                        <td className="text-end"><span className={row.recalc < 0 ? 'text-danger' : 'text-success'}>{formatMoney(row.recalc)}</span></td>
                                                        <td className="text-end"><strong>{formatMoney(row.subtotal)}</strong></td>
                                                        <td className="text-end">{totalAll > 0 ? ((row.subtotal / totalAll) * 100).toFixed(1) + '%' : '—'}</td>
                                                    </tr>
                                                ));
                                            })()
                                        )}
                                        </tbody>
                                        {Object.entries(registerSummary.summary).length > 0 && (
                                            <tfoot>
                                            <tr className="table-dark">
                                                <td><strong>ИТОГО</strong></td>
                                                <td className="text-end"><strong>{formatMoney(Object.values(registerSummary.summary).reduce((s, v) => s + v.charged, 0))}</strong></td>
                                                <td className="text-end"><strong>{formatMoney(Object.values(registerSummary.summary).reduce((s, v) => s + v.recalc, 0))}</strong></td>
                                                <td className="text-end"><strong>{formatMoney(Object.values(registerSummary.summary).reduce((s, v) => s + v.charged + v.recalc, 0))}</strong></td>
                                                <td className="text-end"><strong>100%</strong></td>
                                            </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}