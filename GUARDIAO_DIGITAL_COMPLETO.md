# 🛡️ GUARDIÃO DIGITAL - Documentação Completa

> **App brasileiro de proteção infantil com IA**
> **Criado em:** 13 de Fevereiro de 2026
> **Desenvolvedor:** Titanio Films

---

## 📋 ÍNDICE

1. [Visão Geral](#1-visão-geral)
2. [Arquitetura do Sistema](#2-arquitetura-do-sistema)
3. [Backend](#3-backend)
4. [App Filho (Android/Kotlin)](#4-app-filho-androidkotlin)
5. [App Pai (React Native/Expo)](#5-app-pai-react-nativeexpo)
6. [Sistema de IA](#6-sistema-de-ia)
7. [Níveis de Alerta](#7-níveis-de-alerta)
8. [Funcionalidades](#8-funcionalidades)
9. [Estrutura de Arquivos](#9-estrutura-de-arquivos)
10. [Deploy](#10-deploy)
11. [Considerações Legais](#11-considerações-legais)
12. [Roadmap](#12-roadmap)

---

## 1. VISÃO GERAL

### O que é o Guardião Digital?

O Guardião Digital é um sistema completo de proteção infantil que:
- **Monitora** notificações de apps de mensagem (WhatsApp, Instagram, Telegram, etc.)
- **Analisa** conteúdo usando IA para detectar riscos
- **Alerta** pais em tempo real quando detecta perigo
- **Gera relatórios** de uso e comportamento

### Para quem é?

- 👨‍👩‍👧 **Pais** preocupados com a segurança digital dos filhos
- 👧 **Crianças e adolescentes** de 8-16 anos
- 🏫 **Escolas** que desejam oferecer ferramenta de proteção

### Problema que resolve

- Cyberbullying
- Grooming (aliciamento de menores)
- Exposição a conteúdo adulto
- Contato com desconhecidos
- Uso excessivo de apps

---

## 2. ARQUITETURA DO SISTEMA

```
┌─────────────────────────────────────────────────────────────────┐
│                    GUARDIÃO DIGITAL - ARQUITETURA                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐         ┌──────────────┐                      │
│  │  APP FILHO   │         │   APP PAI    │                      │
│  │  (Android)   │         │ (React Native)│                      │
│  │              │         │              │                      │
│  │ • Captura    │         │ • Dashboard  │                      │
│  │   notificações│        │ • Alertas    │                      │
│  │ • Envia      │         │ • Relatórios │                      │
│  │   ao backend │         │ • Config     │                      │
│  └──────┬───────┘         └──────┬───────┘                      │
│         │                        │                               │
│         │     ┌──────────────────┤                               │
│         │     │                  │                               │
│         ▼     ▼                  ▼                               │
│  ┌─────────────────────────────────────────┐                    │
│  │              BACKEND (Node.js)          │                    │
│  │                                         │                    │
│  │  • API REST                             │                    │
│  │  • Autenticação JWT                     │                    │
│  │  • Análise de IA                        │                    │
│  │  • Push Notifications (Firebase)        │                    │
│  │  • Relatórios                           │                    │
│  └───────────────────┬─────────────────────┘                    │
│                      │                                           │
│         ┌────────────┼────────────┐                              │
│         ▼            ▼            ▼                              │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐                      │
│  │PostgreSQL │ │ OpenRouter│ │ Firebase  │                      │
│  │  (dados)  │ │   (IA)    │ │  (push)   │                      │
│  └───────────┘ └───────────┘ └───────────┘                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. BACKEND

### Tecnologias
- **Runtime:** Node.js
- **Framework:** Express.js
- **Banco de dados:** PostgreSQL
- **ORM:** pg (node-postgres)
- **Autenticação:** JWT (jsonwebtoken)
- **IA:** OpenRouter API (Claude/GPT)
- **Push:** Firebase Cloud Messaging

### Estrutura
```
backend/
├── src/
│   ├── index.js              # Entry point
│   ├── database/
│   │   └── schema.sql        # Tabelas SQL
│   ├── middleware/
│   │   └── auth.js           # JWT middleware
│   ├── routes/
│   │   ├── auth.js           # Login/Register
│   │   ├── children.js       # CRUD filhos
│   │   ├── notifications.js  # Receber/listar notificações
│   │   ├── alerts.js         # Sistema de alertas
│   │   └── reports.js        # Relatórios
│   └── services/
│       ├── ai.js             # Análise de IA
│       └── push.js           # Firebase push
└── package.json
```

### Endpoints da API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/auth/register` | Criar conta de pai |
| POST | `/api/auth/login` | Login |
| GET | `/api/children` | Listar filhos |
| POST | `/api/children` | Adicionar filho |
| POST | `/api/notifications/sync` | Receber notificações do app filho |
| GET | `/api/alerts` | Listar alertas |
| GET | `/api/reports/daily` | Relatório diário |
| GET | `/api/reports/weekly` | Relatório semanal |

### Schema do Banco

```sql
-- Famílias
CREATE TABLE families (
    id UUID PRIMARY KEY,
    name VARCHAR(100),
    invite_code VARCHAR(6) UNIQUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Pais/Responsáveis
CREATE TABLE parents (
    id UUID PRIMARY KEY,
    family_id UUID REFERENCES families(id),
    name VARCHAR(100),
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    push_token VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Filhos
CREATE TABLE children (
    id UUID PRIMARY KEY,
    family_id UUID REFERENCES families(id),
    name VARCHAR(100),
    age INTEGER,
    device_id VARCHAR(255),
    device_name VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    last_sync TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Notificações capturadas
CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    child_id UUID REFERENCES children(id),
    app_name VARCHAR(100),
    app_package VARCHAR(255),
    title VARCHAR(500),
    content TEXT,
    sender VARCHAR(255),
    risk_level VARCHAR(20),
    risk_categories TEXT[],
    ai_analysis TEXT,
    created_at TIMESTAMP
);

-- Alertas gerados
CREATE TABLE alerts (
    id UUID PRIMARY KEY,
    child_id UUID REFERENCES children(id),
    notification_id UUID REFERENCES notifications(id),
    level VARCHAR(20), -- critical, high, medium
    category VARCHAR(50),
    title VARCHAR(255),
    description TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 4. APP FILHO (Android/Kotlin)

### O que faz?
- Roda em background no celular da criança
- Captura notificações de WhatsApp, Instagram, Telegram, etc.
- Envia ao backend para análise
- Não pode ser desinstalado facilmente (admin device)

### Tecnologias
- **Linguagem:** Kotlin
- **Min SDK:** 24 (Android 7.0)
- **Target SDK:** 34
- **Banco local:** Room Database
- **Background:** Foreground Service + WorkManager

### Estrutura
```
app-filho/
└── app/src/main/java/com/guardiao/filho/
    ├── GuardiaoApp.kt           # Application class
    ├── service/
    │   ├── NotificationListener.kt  # Captura notificações
    │   └── MonitoringService.kt     # Foreground service
    ├── receiver/
    │   └── BootReceiver.kt      # Inicia no boot
    ├── data/
    │   ├── local/
    │   │   ├── AppDatabase.kt   # Room
    │   │   └── NotificationDao.kt
    │   ├── remote/
    │   │   └── ApiService.kt    # Retrofit
    │   └── repository/
    │       └── NotificationRepository.kt
    └── ui/
        ├── MainActivity.kt
        └── SetupActivity.kt     # Configuração inicial
```

### Serviços Principais

#### NotificationListenerService
```kotlin
class GuardiaoNotificationListener : NotificationListenerService() {
    
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        // Apps monitorados
        val monitoredApps = listOf(
            "com.whatsapp",
            "com.instagram.android",
            "org.telegram.messenger",
            "com.facebook.orca",
            "com.snapchat.android",
            "com.twitter.android",
            "com.tiktok.android"
        )
        
        if (sbn.packageName in monitoredApps) {
            // Extrair dados
            val title = sbn.notification.extras.getString("android.title")
            val content = sbn.notification.extras.getString("android.text")
            
            // Salvar localmente e sincronizar
            saveAndSync(sbn.packageName, title, content)
        }
    }
}
```

#### Foreground Service
- Mantém o app rodando em background
- Mostra notificação permanente "Guardião ativo"
- Não pode ser fechado pelo sistema

#### WorkManager
- Sync periódico a cada 15 minutos
- Retry automático em caso de falha de rede
- Funciona mesmo com app fechado

### Permissões Necessárias
```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>
<uses-permission android:name="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"/>
```

---

## 5. APP PAI (React Native/Expo)

### O que faz?
- Dashboard para pais acompanharem filhos
- Recebe alertas em tempo real
- Visualiza relatórios e histórico
- Configura monitoramento

### Tecnologias
- **Framework:** React Native + Expo
- **Navegação:** React Navigation
- **Estado:** Context API
- **HTTP:** Axios
- **Push:** Expo Notifications

### Telas

| Tela | Descrição |
|------|-----------|
| `LoginScreen` | Email + senha |
| `RegisterScreen` | Criar conta família |
| `DashboardScreen` | Status de todos os filhos |
| `ChildDetailScreen` | Detalhes de um filho |
| `AlertsScreen` | Lista de alertas com filtros |
| `AlertDetailScreen` | Detalhes do alerta + mensagem |
| `ReportsScreen` | Relatórios diário/semanal |
| `SettingsScreen` | Configurações e vincular dispositivo |
| `LinkDeviceScreen` | Código para vincular app filho |

### Estrutura
```
app-pai/
├── App.tsx
├── src/
│   ├── screens/
│   │   ├── LoginScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   ├── DashboardScreen.tsx
│   │   ├── ChildDetailScreen.tsx
│   │   ├── AlertsScreen.tsx
│   │   ├── AlertDetailScreen.tsx
│   │   ├── ReportsScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   └── LinkDeviceScreen.tsx
│   ├── services/
│   │   ├── api.ts           # Axios config
│   │   └── auth.ts          # Auth helpers
│   ├── components/
│   │   └── ...
│   ├── navigation/
│   │   └── AppNavigator.tsx
│   └── utils/
│       └── ...
└── app.json
```

### Fluxo de Vinculação

1. Pai cria conta no App Pai
2. App gera código de vinculação (6 dígitos)
3. Pai instala App Filho no celular da criança
4. No App Filho, digita o código
5. Dispositivos ficam vinculados
6. Pai começa a receber alertas

---

## 6. SISTEMA DE IA

### Duas Camadas de Análise

#### Camada 1: Keywords (Rápida, Sem Custo)
```javascript
const KEYWORDS = {
    grooming: ['encontrar', 'sozinha', 'segredo', 'não conta', 'foto sua'],
    bullying: ['feia', 'gordo', 'ninguém gosta', 'se mata', 'otário'],
    drugs: ['maconha', 'beck', 'baseado', 'pó', 'bala', 'droga'],
    violence: ['vou te bater', 'matar', 'arma', 'faca', 'porrada'],
    sexual: ['nudes', 'pelada', 'gostosa', 'sexo', 'transa'],
    danger: ['fugir de casa', 'suicídio', 'me cortar', 'não aguento mais']
};
```

- Detecta palavras-chave imediatamente
- Gera alerta automático
- Zero custo (local)

#### Camada 2: IA Contextual (Profunda, Com Custo)
```javascript
// Prompt para análise
const prompt = `
Analise a seguinte mensagem de um adolescente.
Identifique riscos como: grooming, bullying, conteúdo sexual, 
violência, drogas, perigo emocional.

Mensagem: "${content}"
Remetente: "${sender}"
App: "${appName}"

Responda em JSON:
{
    "riskLevel": "critical|high|medium|low|none",
    "categories": ["grooming", "bullying", ...],
    "explanation": "...",
    "suggestedAction": "..."
}
`;
```

- Usa Claude ou GPT via OpenRouter
- Entende contexto e sutilezas
- Detecta padrões de manipulação
- Gera explicação para os pais

### Modelos Suportados
- `anthropic/claude-3-haiku` (recomendado - rápido e barato)
- `anthropic/claude-3-sonnet`
- `openai/gpt-4o-mini`
- `openai/gpt-4o`

---

## 7. NÍVEIS DE ALERTA

### 🔴 CRÍTICO (Critical)
**Gatilhos:**
- Grooming detectado
- Conteúdo sexual explícito
- Ameaça de violência
- Menção a suicídio

**Ação:**
- Push notification IMEDIATO
- Som de alarme
- Destaque na tela inicial

### 🟠 ALTO (High)
**Gatilhos:**
- Bullying grave
- Menção a drogas
- Conversa com desconhecido suspeito
- Conteúdo violento

**Ação:**
- Push notification urgente
- Aparece no topo da lista

### 🟡 MÉDIO (Medium)
**Gatilhos:**
- Linguagem inadequada
- Comportamento suspeito
- Uso excessivo

**Ação:**
- Incluído no relatório
- Badge no app

### 🟢 NORMAL (Low/None)
**Gatilhos:**
- Conversas normais

**Ação:**
- Apenas histórico
- Não gera alerta

---

## 8. FUNCIONALIDADES

### ✅ Implementadas

| Funcionalidade | App Filho | App Pai | Backend |
|----------------|-----------|---------|---------|
| Captura de notificações | ✅ | - | - |
| Monitoramento WhatsApp | ✅ | - | - |
| Monitoramento Instagram | ✅ | - | - |
| Monitoramento Telegram | ✅ | - | - |
| Sync com backend | ✅ | - | ✅ |
| Análise por keywords | - | - | ✅ |
| Análise por IA | - | - | ✅ |
| Geração de alertas | - | - | ✅ |
| Push notifications | - | ✅ | ✅ |
| Login/Cadastro | - | ✅ | ✅ |
| Dashboard | - | ✅ | ✅ |
| Lista de alertas | - | ✅ | ✅ |
| Detalhes do alerta | - | ✅ | ✅ |
| Relatório diário | - | ✅ | ✅ |
| Relatório semanal | - | ✅ | ✅ |
| Múltiplos filhos | ✅ | ✅ | ✅ |
| Código de convite | - | ✅ | ✅ |

### ⏳ Roadmap (Futuro)

| Funcionalidade | Prioridade | Complexidade |
|----------------|------------|--------------|
| Localização GPS | Alta | Média |
| Bloqueio de apps | Alta | Alta |
| Filtro de web | Média | Alta |
| Tempo de tela | Média | Baixa |
| Geofencing | Baixa | Alta |
| Câmera remota | Baixa | Muito Alta |
| Modo invisível | Baixa | Alta |

---

## 9. ESTRUTURA DE ARQUIVOS

```
guardiao-app/
│
├── README.md                    # Documentação principal
├── GUARDIAO_DIGITAL_COMPLETO.md # Este documento
├── .gitignore
│
├── backend/                     # API Node.js
│   ├── src/
│   │   ├── index.js            # Entry point
│   │   ├── database/
│   │   │   └── schema.sql
│   │   ├── middleware/
│   │   │   └── auth.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── children.js
│   │   │   ├── notifications.js
│   │   │   ├── alerts.js
│   │   │   └── reports.js
│   │   └── services/
│   │       ├── ai.js
│   │       └── push.js
│   ├── package.json
│   ├── Dockerfile
│   └── render.yaml
│
├── app-filho/                   # Android (Kotlin)
│   ├── app/
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       ├── java/com/guardiao/filho/
│   │       │   ├── GuardiaoApp.kt
│   │       │   ├── service/
│   │       │   ├── receiver/
│   │       │   ├── data/
│   │       │   └── ui/
│   │       └── res/
│   ├── build.gradle
│   └── settings.gradle
│
├── app-pai/                     # React Native (Expo)
│   ├── App.tsx
│   ├── src/
│   │   ├── screens/
│   │   ├── services/
│   │   ├── components/
│   │   ├── navigation/
│   │   └── utils/
│   ├── app.json
│   └── package.json
│
├── ai-service/                  # (futuro) Serviço de IA dedicado
├── web-dashboard/               # (futuro) Dashboard web
└── docs/                        # Documentação adicional
```

---

## 10. DEPLOY

### Backend → Railway

```bash
cd backend

# Login no Railway
railway login

# Criar projeto
railway init

# Adicionar PostgreSQL
railway add postgresql

# Configurar variáveis
railway variables set DATABASE_URL=postgresql://...
railway variables set JWT_SECRET=sua-chave-secreta
railway variables set AI_PROVIDER=openrouter
railway variables set AI_API_KEY=sk-or-v1-...
railway variables set AI_MODEL=anthropic/claude-3-haiku

# Deploy
railway up
```

### App Filho → Play Store

```bash
cd app-filho

# Gerar AAB
./gradlew bundleRelease

# Output: app/build/outputs/bundle/release/app-release.aab

# Upload no Google Play Console
# Categoria: Família > Controle Parental
```

### App Pai → Play Store + App Store

```bash
cd app-pai

# Build Android
npx expo build:android

# Build iOS
npx expo build:ios

# Ou usar EAS Build
eas build --platform all
```

---

## 11. CONSIDERAÇÕES LEGAIS

### LGPD (Lei Geral de Proteção de Dados)
- ✅ Consentimento dos pais necessário
- ✅ Dados de menores são sensíveis
- ✅ Direito de exclusão garantido
- ✅ Dados criptografados em trânsito

### ECA (Estatuto da Criança e Adolescente)
- ✅ Proteção da criança é prioridade absoluta
- ✅ Pais/responsáveis têm dever de proteção
- ✅ Não viola privacidade (guarda legal)

### Boas Práticas
- ⚠️ Recomendado que criança SAIBA do monitoramento
- ⚠️ Idade mínima sugerida: 8 anos
- ⚠️ Idade máxima sugerida: 16 anos
- ⚠️ Diálogo é sempre melhor que vigilância

---

## 12. ROADMAP

### Fase 1 - MVP (✅ CONCLUÍDO)
- [x] Backend com API completa
- [x] App Filho com captura de notificações
- [x] App Pai com dashboard e alertas
- [x] Sistema de IA para análise
- [x] Push notifications

### Fase 2 - Produção (⏳ EM ANDAMENTO)
- [ ] Deploy do backend no Railway
- [ ] Build e testes dos apps
- [ ] Screenshots para Play Store
- [ ] Publicação na Play Store

### Fase 3 - Melhorias
- [ ] Localização GPS em tempo real
- [ ] Tempo de uso por app
- [ ] Bloqueio remoto de apps
- [ ] Dashboard web para pais

### Fase 4 - Expansão
- [ ] Filtro de conteúdo web
- [ ] Geofencing (alertas de localização)
- [ ] Versão iOS do app filho
- [ ] Planos premium

---

## 📞 SUPORTE

**Desenvolvido por:** Titanio Films
**Email:** contact@titaniofilms.com
**GitHub:** https://github.com/contact703/guardiao-digital

---

## 📊 ESTATÍSTICAS DO PROJETO

| Métrica | Valor |
|---------|-------|
| **Arquivos criados** | 46+ |
| **Linhas de código** | ~7.000 |
| **Componentes** | 4 (backend, app-filho, app-pai, docs) |
| **Telas no App Pai** | 9 |
| **Endpoints da API** | 12 |
| **Modelos de IA suportados** | 4 |

---

*Documento gerado em: 19 de Fevereiro de 2026*
*Versão: 1.0*
