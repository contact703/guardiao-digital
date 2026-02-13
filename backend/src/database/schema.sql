-- Guardião Digital - Database Schema
-- PostgreSQL

-- Extensão para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabela de Usuários (Pais)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    plan VARCHAR(20) DEFAULT 'free', -- free, premium, family
    plan_expires_at TIMESTAMP,
    fcm_token TEXT, -- Firebase Cloud Messaging token
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Famílias
CREATE TABLE families (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
    invite_code VARCHAR(10) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Membros da Família (pais adicionais)
CREATE TABLE family_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID REFERENCES families(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'parent', -- parent, guardian
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(family_id, user_id)
);

-- Tabela de Crianças
CREATE TABLE children (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID REFERENCES families(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    birth_date DATE,
    avatar_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Dispositivos das Crianças
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    child_id UUID REFERENCES children(id) ON DELETE CASCADE,
    device_id VARCHAR(255) UNIQUE NOT NULL, -- Android device ID
    device_name VARCHAR(255),
    device_model VARCHAR(255),
    android_version VARCHAR(20),
    app_version VARCHAR(20),
    fcm_token TEXT,
    last_seen_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Configurações por Dispositivo
CREATE TABLE device_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    screen_time_limit_minutes INTEGER DEFAULT 180, -- 3 horas
    bedtime_start TIME DEFAULT '22:00',
    bedtime_end TIME DEFAULT '07:00',
    blocked_apps TEXT[], -- lista de package names
    blocked_websites TEXT[], -- lista de URLs/domínios
    location_tracking_enabled BOOLEAN DEFAULT true,
    notification_monitoring_enabled BOOLEAN DEFAULT true,
    web_filter_enabled BOOLEAN DEFAULT true,
    web_filter_level VARCHAR(20) DEFAULT 'moderate', -- strict, moderate, light
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notificações capturadas
CREATE TABLE captured_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    app_package VARCHAR(255) NOT NULL,
    app_name VARCHAR(255),
    title TEXT,
    content TEXT,
    sender VARCHAR(255), -- nome do contato/grupo
    received_at TIMESTAMP NOT NULL,
    analyzed BOOLEAN DEFAULT false,
    risk_level VARCHAR(20), -- critical, high, medium, low, normal
    risk_categories TEXT[], -- grooming, bullying, adult, drugs, etc
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Alertas gerados
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    child_id UUID REFERENCES children(id) ON DELETE CASCADE,
    notification_id UUID REFERENCES captured_notifications(id),
    alert_type VARCHAR(50) NOT NULL, -- message, app_install, location, screen_time, etc
    severity VARCHAR(20) NOT NULL, -- critical, high, medium, low
    title VARCHAR(255) NOT NULL,
    description TEXT,
    data JSONB, -- dados adicionais
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Uso de Apps
CREATE TABLE app_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    app_package VARCHAR(255) NOT NULL,
    app_name VARCHAR(255),
    usage_minutes INTEGER DEFAULT 0,
    open_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(device_id, date, app_package)
);

-- Histórico de Localização
CREATE TABLE location_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy FLOAT,
    address TEXT,
    recorded_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sites visitados
CREATE TABLE web_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID REFERENCES devices(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    domain VARCHAR(255),
    title VARCHAR(255),
    blocked BOOLEAN DEFAULT false,
    risk_level VARCHAR(20),
    visited_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Relatórios gerados
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID REFERENCES families(id) ON DELETE CASCADE,
    child_id UUID REFERENCES children(id),
    report_type VARCHAR(50) NOT NULL, -- daily, weekly, monthly
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    summary JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX idx_notifications_device ON captured_notifications(device_id);
CREATE INDEX idx_notifications_received ON captured_notifications(received_at);
CREATE INDEX idx_notifications_risk ON captured_notifications(risk_level);
CREATE INDEX idx_alerts_device ON alerts(device_id);
CREATE INDEX idx_alerts_created ON alerts(created_at);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_app_usage_device_date ON app_usage(device_id, date);
CREATE INDEX idx_location_device ON location_history(device_id);
CREATE INDEX idx_location_recorded ON location_history(recorded_at);
