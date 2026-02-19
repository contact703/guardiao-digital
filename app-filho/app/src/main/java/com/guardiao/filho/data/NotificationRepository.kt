package com.guardiao.filho.data

import android.content.Context
import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Repository para gerenciar notificações capturadas.
 * Salva localmente e sincroniza com o servidor.
 */
class NotificationRepository private constructor(context: Context) {
    
    private val TAG = "NotificationRepo"
    private val database = GuardiaoDatabase.getInstance(context)
    private val notificationDao = database.notificationDao()
    private val api = ApiClient.getInstance()
    private val prefs = context.getSharedPreferences("guardiao_prefs", Context.MODE_PRIVATE)
    
    /**
     * Salva notificação localmente e tenta sincronizar
     */
    suspend fun saveAndSync(notification: CapturedNotification) {
        withContext(Dispatchers.IO) {
            try {
                // Salvar no banco local
                notificationDao.insert(notification)
                Log.d(TAG, "Notificação salva localmente")
                
                // Tentar sincronizar se houver muitas pendentes
                val unsyncedCount = notificationDao.getUnsyncedCount()
                if (unsyncedCount >= 5) {
                    syncPendingNotifications()
                } else {
                    // Não precisa sincronizar ainda
                }
            } catch (e: Exception) {
                Log.e(TAG, "Erro ao salvar notificação", e)
            }
        }
    }
    
    /**
     * Sincroniza todas as notificações pendentes com o servidor
     */
    suspend fun syncPendingNotifications(): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val deviceToken = getDeviceToken() ?: run {
                    Log.w(TAG, "Device token não encontrado, pulando sync")
                    return@withContext false
                }
                
                val unsynced = notificationDao.getUnsynced()
                if (unsynced.isEmpty()) {
                    Log.d(TAG, "Nenhuma notificação para sincronizar")
                    return@withContext true
                }
                
                Log.d(TAG, "Sincronizando ${unsynced.size} notificações...")
                
                val request = NotificationBatchRequest(
                    notifications = unsynced.map { notif ->
                        NotificationDTO(
                            appPackage = notif.appPackage,
                            appName = notif.appName,
                            title = notif.title,
                            content = notif.content,
                            sender = notif.sender,
                            receivedAt = notif.receivedAt
                        )
                    }
                )
                
                val response = api.sendNotifications(deviceToken, request)
                
                if (response.isSuccessful && response.body()?.success == true) {
                    // Marcar como sincronizadas
                    notificationDao.markAsSynced(unsynced.map { it.id })
                    
                    val body = response.body()!!
                    Log.i(TAG, "✅ Sincronizado: ${body.processed} notificações, ${body.alerts} alertas")
                    
                    // Limpar notificações antigas sincronizadas (mais de 7 dias)
                    val oneWeekAgo = System.currentTimeMillis() - (7 * 24 * 60 * 60 * 1000)
                    notificationDao.deleteOldSynced(oneWeekAgo)
                    
                    true
                } else {
                    Log.e(TAG, "Erro na resposta: ${response.code()} - ${response.message()}")
                    false
                }
            } catch (e: Exception) {
                Log.e(TAG, "Erro ao sincronizar notificações", e)
                false
            }
        }
    }
    
    /**
     * Obtém o token do dispositivo salvo
     */
    private fun getDeviceToken(): String? {
        return prefs.getString("device_token", null)
    }
    
    /**
     * Salva o token do dispositivo
     */
    fun saveDeviceToken(token: String) {
        prefs.edit().putString("device_token", token).apply()
    }
    
    /**
     * Verifica se o dispositivo está registrado
     */
    fun isDeviceRegistered(): Boolean {
        return getDeviceToken() != null
    }
    
    /**
     * Obtém contagem de notificações não sincronizadas
     */
    suspend fun getUnsyncedCount(): Int {
        return withContext(Dispatchers.IO) {
            notificationDao.getUnsyncedCount()
        }
    }
    
    companion object {
        @Volatile
        private var INSTANCE: NotificationRepository? = null
        
        fun getInstance(context: Context): NotificationRepository {
            return INSTANCE ?: synchronized(this) {
                val instance = NotificationRepository(context.applicationContext)
                INSTANCE = instance
                instance
            }
        }
    }
}
