-- Создание базы данных (выполнить вручную в pgAdmin или psql)
-- CREATE DATABASE zhkh;

-- Таблица лицевых счетов
CREATE TABLE IF NOT EXISTS accounts (
        account_id SERIAL PRIMARY KEY,
        address VARCHAR(255) NOT NULL,
        owner_name VARCHAR(255) NOT NULL,
        area DECIMAL(10, 2),
        residents INTEGER,
        email VARCHAR(255),
        house VARCHAR(100)
);

-- Таблица услуг
CREATE TABLE IF NOT EXISTS services (
        service_id SERIAL PRIMARY KEY,
        service_name VARCHAR(255) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        service_type VARCHAR(50) NOT NULL
);

-- Таблица тарифов
CREATE TABLE IF NOT EXISTS tariffs (
        tariff_id SERIAL PRIMARY KEY,
        service_id INTEGER NOT NULL REFERENCES services(service_id),
        price DECIMAL(10, 2) NOT NULL,
        date_from DATE NOT NULL,
        date_to DATE
);

CREATE TABLE IF NOT EXISTS normatives (
        normative_id SERIAL PRIMARY KEY,
        type VARCHAR(255),
        value DOUBLE PRECISION,
        service_id INTEGER REFERENCES services(service_id)
);

-- Таблица показаний
CREATE TABLE IF NOT EXISTS readings (
        reading_id SERIAL PRIMARY KEY,
        account_id INTEGER NOT NULL REFERENCES accounts(account_id),
        service_id INTEGER NOT NULL REFERENCES services(service_id),
        reading_date DATE NOT NULL,
        value DECIMAL(10, 2) NOT NULL,
        type VARCHAR(20)
);

-- Таблица начислений
CREATE TABLE IF NOT EXISTS charges (
        charge_id SERIAL PRIMARY KEY,
        account_id INTEGER NOT NULL REFERENCES accounts(account_id),
        service_id INTEGER NOT NULL REFERENCES services(service_id),
        period VARCHAR(7) NOT NULL,
        volume DECIMAL(10, 2),
        amount DECIMAL(10, 2),
        method VARCHAR(50)
);

-- Таблица оплаты
CREATE TABLE IF NOT EXISTS payments (
        payment_id SERIAL PRIMARY KEY,
        charge_id INTEGER NOT NULL REFERENCES charges(charge_id),
        payment_date DATE NOT NULL,
        amount DECIMAL(10, 2) NOT NULL
);

-- Таблица перерасчетов
CREATE TABLE IF NOT EXISTS recalculations (
        recalculation_id SERIAL PRIMARY KEY,
        account_id INTEGER NOT NULL REFERENCES accounts(account_id),
        service_id INTEGER NOT NULL REFERENCES services(service_id),
        date_from DATE NOT NULL,
        date_to DATE NOT NULL,
        amount DECIMAL(10, 2),
        reason VARCHAR(255),
        comment VARCHAR(255),
        status VARCHAR(20) DEFAULT 'Новый'
);

-- Таблица льгот
CREATE TABLE IF NOT EXISTS benefits (
        benefit_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description VARCHAR(500),
        discount_percent DECIMAL(5, 2)
);

-- Связь счетов и льгот
CREATE TABLE IF NOT EXISTS account_benefits (
        account_id INTEGER NOT NULL REFERENCES accounts(account_id),
        benefit_id INTEGER NOT NULL REFERENCES benefits(benefit_id),
        PRIMARY KEY (account_id, benefit_id)
);

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
        user_id SERIAL PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255),
        role VARCHAR(50) DEFAULT 'CALCULATOR'
);

-- Таблица аудита
CREATE TABLE IF NOT EXISTS audit_log (
        audit_id SERIAL PRIMARY KEY,
        timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
        username VARCHAR(100),
        action VARCHAR(255) NOT NULL,
        details TEXT
);

-- Начальные данные: пользователь admin/admin
INSERT INTO users (username, password_hash, full_name, role)
VALUES ('admin', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG',
        'Иванова Мария Петровна', 'CALCULATOR')
ON CONFLICT (username) DO NOTHING;

ALTER TABLE services ADD COLUMN has_meter BOOLEAN DEFAULT false;
UPDATE services SET has_meter = true WHERE service_name IN ('Холодное водоснабжение', 'Горячее водоснабжение', 'Отопление', 'Электроэнергия');


ALTER TABLE accounts ADD COLUMN epd_file VARCHAR(255);

ALTER TABLE charges ALTER COLUMN amount TYPE numeric(15,2);
ALTER TABLE charges ALTER COLUMN volume TYPE numeric(15,2);
ALTER TABLE tariffs ALTER COLUMN price TYPE numeric(12,2);