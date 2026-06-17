import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';

export default function Dashboard() {
    const { accounts, services, charges, auditLog } = useContext(AppContext);
    const navigate = useNavigate();

    const houses = [...new Set(accounts.map(a => a.house).filter(Boolean))];
    const sortedCharges = [...charges].sort((a, b) => (b.period || '').localeCompare(a.period || ''));
    const lastCalcPeriod = sortedCharges.length > 0 ? sortedCharges[0].period : 'Не выполнялся';

    return (
        <>
            <div className="row">
                <div className="col-md-3 mb-3">
                    <div className="card text-white bg-primary h-100">
                        <div className="card-body-custom">
                            <h6 className="text-white-50">Лицевых счетов</h6>
                            <h2 className="mb-0">{accounts.length}</h2>
                            <small className="text-white-50">{houses.length} домов</small>
                        </div>
                    </div>
                </div>
                <div className="col-md-3 mb-3">
                    <div className="card text-white bg-success h-100">
                        <div className="card-body-custom">
                            <h6 className="text-white-50">Услуг</h6>
                            <h2 className="mb-0">{services.length}</h2>
                        </div>
                    </div>
                </div>
                <div className="col-md-3 mb-3">
                    <div className="card text-white bg-warning h-100">
                        <div className="card-body-custom">
                            <h6 className="text-white-50">Последний расчёт</h6>
                            <h4 className="mb-0">{lastCalcPeriod}</h4>
                        </div>
                    </div>
                </div>
                <div className="col-md-3 mb-3">
                    <div className="card text-white bg-info h-100">
                        <div className="card-body-custom">
                            <h6 className="text-white-50">Записей в аудите</h6>
                            <h2 className="mb-0">{auditLog.length}</h2>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="card-header-custom">Быстрые действия</div>
                <div className="card-body-custom">
                    <button className="btn btn-outline-primary m-1" onClick={() => navigate('/readings')}>
                        <i className="bi bi-speedometer"></i> Ввести показания
                    </button>
                    <button className="btn btn-outline-success m-1" onClick={() => navigate('/calculation')}>
                        <i className="bi bi-calculator"></i> Выполнить расчёт
                    </button>
                    <button className="btn btn-outline-info m-1" onClick={() => navigate('/epd')}>
                        <i className="bi bi-file-earmark-pdf"></i> Сформировать ЕПД
                    </button>
                </div>
            </div>
        </>
    );
}