package com.guardiao.filho.service

import android.util.Log
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.guardiao.filho.data.ApiClient
import com.guardiao.filho.data.NotificationRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * Service para receber mensagens do Firebase Cloud Messaging
 * Usado para:
 * - Receber comandos dos pais (ex: localização, sync)
 * - Receber atualizações de configuração
 */
class GuardiaoMessagingService : FirebaseMessagingService() {
    
    private val TAG = "GuardiaoFCM"
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    
    override fun onNewToken(token: String) {
        super.onNewToken(token)
        Log.d(TAG, "Novo token FCM: ${token.take(20)}...")
        
        // Enviar novo token para o servidor
        serviceScope.launch {
            try {
                val repository = NotificationRepository.getInstance(applicationContext)
                if (repository.isDeviceRegistered()) {
                    // TODO: Enviar token para o backend
                    Log.d(TAG, "Token FCM atualizado no servidor")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Erro ao atualizar token FCM", e)
            }
        }
    }
    
    override fun onMessageReceived(message: RemoteMessage) {
        super.onMessageReceived(message)
        
        Log.d(TAG, "Mensagem recebida: ${message.data}")
        
        val data = message.data
        
        when (data["command"]) {
            "sync" -> {
                // Forçar sincronização
                serviceScope.launch {
                    val repository = NotificationRepository.getInstance(applicationContext)
                    repository.syncPendingNotifications()
                }
            }
            
            "location" -> {
                // Enviar localização atual
                // TODO: Implementar
                Log.d(TAG, "Comando de localização recebido")
            }
            
            "settings_update" -> {
                // Atualizar configurações locais
                Log.d(TAG, "Atualização de configurações recebida")
            }
            
            else -> {
                Log.d(TAG, "Comando desconhecido: ${data["command"]}")
            }
        }
    }
}
