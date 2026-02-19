package com.guardiao.filho.service

import android.app.Notification
import android.content.pm.PackageManager
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import com.guardiao.filho.data.CapturedNotification
import com.guardiao.filho.data.NotificationRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * Serviço que captura todas as notificações do dispositivo.
 * Este é o CORE do monitoramento - captura mensagens do WhatsApp, Instagram, etc.
 */
class GuardiaoNotificationListener : NotificationListenerService() {

    private val TAG = "GuardiaoNotifListener"
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    
    // Apps de mensagem que queremos monitorar
    private val monitoredApps = setOf(
        "com.whatsapp",                  // WhatsApp
        "com.whatsapp.w4b",              // WhatsApp Business
        "com.instagram.android",          // Instagram
        "com.facebook.orca",              // Messenger
        "org.telegram.messenger",         // Telegram
        "com.twitter.android",            // Twitter/X
        "com.snapchat.android",           // Snapchat
        "com.tiktok.video",               // TikTok
        "com.discord",                    // Discord
        "com.google.android.apps.messaging", // Google Messages
        "com.samsung.android.messaging"   // Samsung Messages
    )

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        try {
            val packageName = sbn.packageName
            
            // Ignorar notificações do próprio app
            if (packageName == this.packageName) return
            
            // Verificar se é um app monitorado
            if (packageName !in monitoredApps) return
            
            val notification = sbn.notification
            val extras = notification.extras
            
            // Extrair informações da notificação
            val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()
            val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()
            val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
            val summaryText = extras.getCharSequence(Notification.EXTRA_SUMMARY_TEXT)?.toString()
            
            // Pegar o conteúdo mais completo disponível
            val content = bigText ?: text ?: ""
            
            // Ignorar notificações vazias ou de grupo sem mensagem
            if (content.isBlank() || title.isNullOrBlank()) return
            
            // Ignorar notificações de "digitando..." ou status
            val ignoredPatterns = listOf(
                "digitando", "typing", "online", "gravando", "recording",
                "novas mensagens", "new messages", "mensagens não lidas"
            )
            if (ignoredPatterns.any { content.lowercase().contains(it) }) return
            
            // Obter nome do app
            val appName = try {
                val pm = packageManager
                pm.getApplicationLabel(pm.getApplicationInfo(packageName, 0)).toString()
            } catch (e: PackageManager.NameNotFoundException) {
                packageName
            }
            
            Log.d(TAG, "📱 Notificação capturada: $appName | $title: $content")
            
            // Criar objeto de notificação capturada
            val capturedNotification = CapturedNotification(
                appPackage = packageName,
                appName = appName,
                title = title,
                content = content,
                sender = extractSender(title, packageName),
                receivedAt = System.currentTimeMillis()
            )
            
            // Salvar no banco local e enviar para o servidor
            serviceScope.launch {
                try {
                    NotificationRepository.getInstance(applicationContext)
                        .saveAndSync(capturedNotification)
                } catch (e: Exception) {
                    Log.e(TAG, "Erro ao salvar notificação", e)
                }
            }
            
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao processar notificação", e)
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        // Não precisamos fazer nada quando notificação é removida
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        Log.i(TAG, "✅ Notification Listener conectado")
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        Log.w(TAG, "⚠️ Notification Listener desconectado")
        // Tentar reconectar
        requestRebind(android.content.ComponentName(this, GuardiaoNotificationListener::class.java))
    }

    /**
     * Extrai o nome do remetente da notificação
     */
    private fun extractSender(title: String?, packageName: String): String {
        if (title.isNullOrBlank()) return "Desconhecido"
        
        // WhatsApp: título é o nome do contato/grupo
        if (packageName.contains("whatsapp")) {
            return title
        }
        
        // Instagram: pode ter formato "username" ou "username enviou uma mensagem"
        if (packageName.contains("instagram")) {
            return title.split(" ").firstOrNull() ?: title
        }
        
        // Telegram: título é nome do contato
        if (packageName.contains("telegram")) {
            return title
        }
        
        // Para outros apps, usa o título como sender
        return title
    }

    companion object {
        /**
         * Verifica se o serviço tem permissão para ler notificações
         */
        fun isNotificationAccessEnabled(context: android.content.Context): Boolean {
            val enabledListeners = android.provider.Settings.Secure.getString(
                context.contentResolver,
                "enabled_notification_listeners"
            )
            return enabledListeners?.contains(context.packageName) == true
        }
    }
}
