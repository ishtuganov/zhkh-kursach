import { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AppContext } from '../context/AppContext';

export default function Sidebar() {
  const { currentUser } = useContext(AppContext);

  const links = [
    { to: '/', icon: 'bi-speedometer2', label: 'Главная' },
    { to: '/accounts', icon: 'bi-people', label: 'Лицевые счета' },
    { to: '/services', icon: 'bi-gear', label: 'Услуги и тарифы' },
    { to: '/readings', icon: 'bi-speedometer', label: 'Показания' },
    { to: '/calculation', icon: 'bi-calculator', label: 'Расчет квартплаты' },
    { to: '/recalculations', icon: 'bi-arrow-repeat', label: 'Перерасчеты' },
    { to: '/epd', icon: 'bi-file-earmark-pdf', label: 'ЕПД и отчеты' },
  ];

  const auditLink = { to: '/audit', icon: 'bi-journal-text', label: 'Журнал изменений' };

  return (
    <nav className="sidebar">
      <div className="sidebar-header">
        <i className="bi bi-building" style={{ fontSize: '28px' }}></i>
        <h5 className="mt-1">ЖКХ Платежи</h5>
        <small>Система начислений</small>
      </div>
      <div className="d-flex flex-column">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <i className={`bi ${link.icon}`}></i> {link.label}
          </NavLink>
        ))}
        <div style={{ marginTop: '20px' }}>
          <NavLink
            to={auditLink.to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <i className={`bi ${auditLink.icon}`}></i> {auditLink.label}
          </NavLink>
        </div>
      </div>
    </nav>
  );
}