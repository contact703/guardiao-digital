# Guardião Digital - App de Proteção Infantil
## Documento do Projeto

### 🎯 Objetivo
Aplicativo brasileiro de controle parental com IA que monitora o celular de crianças, detecta conteúdo e conversas suspeitas, e envia relatórios aos pais.

---

## 📱 Componentes do Sistema

### 1. App Filho (Android)
**Tecnologia:** Kotlin + Jetpack Compose
**Função:** Roda no celular da criança, coleta dados e envia pro backend

**Funcionalidades:**
- [ ] Notification Listener (captura notificações WhatsApp, Instagram, etc)
- [ ] App Usage Stats (tempo de uso por app)
- [ ] Web Filter (bloqueia sites impróprios)
- [ ] Location Tracking (GPS)
- [ ] Screen Time Limits (limites de uso)
- [ ] Bedtime Mode (bloqueia à noite)
- [ ] App Blocker (bloqueia apps específicos)
- [ ] Sync com backend (envio periódico de dados)

### 2. App Pai (Android + iOS)
**Tecnologia:** React Native / Flutter
**Função:** Dashboard mobile pros pais

**Funcionalidades:**
- [ ] Login/Cadastro família
- [ ] Vincular dispositivo do filho
- [ ] Dashboard com resumo do dia
- [ ] Alertas em tempo real (push notifications)
- [ ] Configurar regras e limites
- [ ] Ver localização do filho
- [ ] Relatórios detalhados
- [ ] Chat com filho (opcional)

### 3. Backend API
**Tecnologia:** Node.js + Express + PostgreSQL
**Hospedagem:** Railway / Render

**Funcionalidades:**
- [ ] Auth (JWT)
- [ ] API REST para apps
- [ ] Receber dados do app filho
- [ ] Armazenar histórico
- [ ] Enviar push notifications
- [ ] Gerar relatórios
- [ ] Gerenciar famílias e dispositivos

### 4. Serviço de IA
**Tecnologia:** Python + FastAPI + OpenAI/Anthropic
**Função:** Analisar conteúdo e detectar riscos

**Funcionalidades:**
- [ ] Análise de texto (detectar grooming, bullying, conteúdo adulto)
- [ ] Classificação de imagens (NSFW detection)
- [ ] Análise de padrões de comportamento
- [ ] Score de risco por conversa/contato
- [ ] Geração de relatórios inteligentes

### 5. Web Dashboard
**Tecnologia:** Next.js + Tailwind
**Função:** Painel completo para pais (opcional, pode ser só app)

---

## 🏗️ Arquitetura

```
┌─────────────────┐     ┌─────────────────┐
│   App Filho     │     │    App Pai      │
│   (Android)     │     │ (Android/iOS)   │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │    HTTPS/WebSocket    │
         └───────────┬───────────┘
                     │
              ┌──────▼──────┐
              │   Backend   │
              │  (Node.js)  │
              └──────┬──────┘
                     │
         ┌───────────┼───────────┐
         │           │           │
    ┌────▼────┐ ┌────▼────┐ ┌────▼────┐
    │ PostgreSQL│ │ Redis   │ │   IA    │
    │  (dados)  │ │ (cache) │ │(Python) │
    └──────────┘ └─────────┘ └─────────┘
```

---

## 🔐 Permissões Android (App Filho)

```xml
<!-- Notificações -->
<uses-permission android:name="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"/>

<!-- Uso de Apps -->
<uses-permission android:name="android.permission.PACKAGE_USAGE_STATS"/>

<!-- Localização -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION"/>

<!-- Internet -->
<uses-permission android:name="android.permission.INTERNET"/>

<!-- Boot (iniciar com o sistema) -->
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>

<!-- Foreground Service -->
<uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>

<!-- Device Admin (para bloqueios) -->
<uses-permission android:name="android.permission.BIND_DEVICE_ADMIN"/>
```

---

## 🧠 IA - Detecção de Riscos

### Categorias de Alerta:
1. **🔴 CRÍTICO** - Ação imediata
   - Conteúdo sexual explícito
   - Grooming detectado
   - Ameaças de violência
   - Menção a drogas/armas

2. **🟠 ALTO** - Atenção necessária
   - Cyberbullying
   - Contato desconhecido insistente
   - Conversas em horários suspeitos
   - Linguagem agressiva

3. **🟡 MÉDIO** - Monitorar
   - Palavrões frequentes
   - Temas adultos
   - Mudança de padrão de uso

4. **🟢 NORMAL** - Relatório semanal
   - Uso normal
   - Conversas com conhecidos

### Palavras-chave monitoradas (exemplos):
- Grooming: "segredo", "não conta pra ninguém", "foto", "vídeo", "idade"
- Bullying: "feio", "gordo", "se mata", "ninguém gosta"
- Drogas: "beck", "bala", "pó", "MD"
- Perigo: "encontrar", "endereço", "sozinho em casa"

---

## 📊 MVP - Fase 1 (2-3 semanas)

### Semana 1:
- [x] Estrutura do projeto
- [ ] Backend básico (auth + API)
- [ ] App Filho: Notification Listener
- [ ] App Filho: envio de dados pro backend

### Semana 2:
- [ ] Serviço IA: análise de texto básica
- [ ] Backend: alertas e notificações
- [ ] App Pai: login + dashboard básico
- [ ] App Pai: receber alertas

### Semana 3:
- [ ] App Filho: tempo de uso + bloqueios
- [ ] App Filho: localização
- [ ] App Pai: configurações
- [ ] Testes e ajustes

---

## 💰 Modelo de Negócio (sugestão)

### Freemium:
- **Grátis:** 1 filho, alertas básicos, relatório semanal
- **Premium (R$19,90/mês):** Filhos ilimitados, IA avançada, relatório diário, localização em tempo real
- **Família (R$29,90/mês):** Até 5 filhos, suporte prioritário

---

## 📋 Requisitos Legais

1. **LGPD:** Consentimento claro dos pais, dados de menores
2. **ECA:** Proteção da criança
3. **Termos de Uso:** Deixar claro que é para uso parental em dispositivos próprios
4. **Transparência:** Criança deve saber que está sendo monitorada (recomendação)

---

## 🚀 Próximos Passos

1. Criar backend básico
2. Desenvolver app filho (Android/Kotlin)
3. Implementar Notification Listener
4. Criar serviço de IA
5. Desenvolver app pai
6. Testes com família real
7. Publicar na Play Store

---

*Projeto iniciado: 2026-02-13*
*Desenvolvedor: Tita (AI Assistant)*
*Cliente: Eduardo / Titanio Films*
