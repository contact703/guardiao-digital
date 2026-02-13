# 🛡️ Guardião Digital

App brasileiro de proteção infantil com IA que monitora o celular de crianças, detecta conteúdo perigoso e envia alertas em tempo real para os pais.

## 📱 Componentes

### 1. Backend (Node.js + PostgreSQL)
API REST completa com:
- Autenticação JWT
- Recebimento e análise de notificações
- Sistema de alertas com push notifications
- Relatórios diário/semanal
- Análise de IA para detecção de riscos

### 2. App Filho (Android/Kotlin)
Instalado no celular da criança:
- Notification Listener Service (captura WhatsApp, Instagram, etc.)
- Foreground Service para monitoramento contínuo
- Sync periódico com backend
- Inicia automaticamente no boot

### 3. App Pai (React Native/Expo)
Dashboard para os pais:
- Login/cadastro de família
- Dashboard com status dos filhos
- Lista de alertas com filtros
- Relatórios detalhados
- Configurações de monitoramento

## 🚀 Deploy

### Backend (Railway)

1. Criar projeto no Railway
2. Adicionar PostgreSQL
3. Configurar variáveis de ambiente:
```env
DATABASE_URL=postgresql://...
JWT_SECRET=seu-segredo-forte
AI_PROVIDER=openrouter
AI_API_KEY=sua-chave
AI_MODEL=anthropic/claude-3-haiku
```

4. Deploy:
```bash
cd backend
railway up
```

### App Filho (Play Store)

1. Gerar APK:
```bash
cd app-filho
./gradlew assembleRelease
```

2. Criar app no Google Play Console
3. Upload do APK
4. Preencher informações (categoria: Família)

### App Pai (Expo/Play Store/App Store)

1. Instalar dependências:
```bash
cd app-pai
npm install
```

2. Build para produção:
```bash
npx expo build:android
npx expo build:ios
```

## 🧠 IA - Detecção de Riscos

O sistema analisa mensagens em duas camadas:

### 1. Keywords (rápido, sem custo)
- Detecta palavras-chave de alerta
- Categorias: grooming, bullying, drogas, violência, sexual, perigo

### 2. IA (profundo, com contexto)
- Usa Claude ou GPT para análise contextual
- Detecta padrões sutis de manipulação
- Gera explicações para os pais

### Níveis de Alerta
- 🔴 **CRÍTICO**: Grooming, conteúdo sexual, perigo imediato → Push imediato
- 🟠 **ALTO**: Bullying grave, drogas, violência → Push urgente
- 🟡 **MÉDIO**: Linguagem inadequada, suspeito → Relatório
- 🟢 **NORMAL**: Conversa normal → Histórico apenas

## 📊 Funcionalidades

- ✅ Monitoramento de WhatsApp, Instagram, Telegram, etc.
- ✅ Análise de IA em tempo real
- ✅ Alertas push para pais
- ✅ Tempo de uso por app
- ✅ Relatórios diário/semanal
- ✅ Múltiplos filhos por família
- ✅ Múltiplos responsáveis (código de convite)
- ⏳ Localização GPS
- ⏳ Bloqueio de apps
- ⏳ Filtro de web

## 📁 Estrutura

```
guardiao-app/
├── backend/           # API Node.js
│   ├── src/
│   │   ├── routes/    # Endpoints REST
│   │   ├── services/  # IA e push notifications
│   │   ├── middleware/# Auth JWT
│   │   └── database/  # Schema SQL
│   └── Dockerfile
│
├── app-filho/         # Android (Kotlin)
│   └── app/src/main/
│       └── java/com/guardiao/filho/
│           ├── service/   # NotificationListener, Monitoring
│           ├── data/      # Room DB, API, Repository
│           └── ui/        # Telas
│
├── app-pai/           # React Native (Expo)
│   └── src/
│       ├── screens/   # Telas do app
│       ├── services/  # API e Auth
│       └── components/
│
└── docs/              # Documentação
```

## ⚖️ Legal

- **LGPD**: Consentimento dos pais, dados de menores protegidos
- **ECA**: Proteção da criança é prioridade
- **Transparência**: Recomendado que criança saiba do monitoramento

## 📞 Suporte

Desenvolvido por Titanio Films
contact@titaniofilms.com

---

*Projeto iniciado: Fevereiro 2026*
