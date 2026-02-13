package com.guardiao.filho.service

import android.app.*
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.work.*
import com.guardiao.filho.R
import com.guardiao.filho.data.NotificationRepository
import com.guardiao.filho.ui.MainActivity
import kotlinx.coroutines.*
import java.util.concurrent.TimeUnit

/**
 * Foreground Service que mantém o monitoramento ativo.
 * Responsável por:
 * - Manter o app rodando em background
 * - Sincronizar dados periodicamente
 * - Enviar heartbeats para o servidor
 */
class MonitoringService : Service() {
    
    private val TAG = "MonitoringService"
    private val CHANNEL_ID = "guardiao_monitoring"
    private val NOTIFICATION_ID = 1
    
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private lateinit var repository: NotificationRepository
    
    override fun onCreate() {
        super.onCreate()
        repository = NotificationRepository.getInstance(this)
        createNotificationChannel()
        schedulePeriodicWork()
    }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.i(TAG, "🛡️ Serviço de monitoramento iniciado")
        
        val notification = createNotification()
        startForeground(NOTIFICATION_ID, notification)
        
        // Iniciar heartbeat periódico
        startHeartbeat()
        
        return START_STICKY
    }
    
    override fun onBind(intent: Intent?): IBinder? = null
    
    override fun onDestroy() {
        super.onDestroy()
        serviceScope.cancel()
        Log.w(TAG, "⚠️ Serviço de monitoramento parado")
    }
    
    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Monitoramento Ativo",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Mantém a proteção do dispositivo ativa"
                setShowBadge(false)
            }
            
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }
    
    private fun createNotification(): Notification {
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Guardião Digital")
            .setContentText("Proteção ativa 🛡️")
            .setSmallIcon(R.drawable.ic_shield)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }
    
    private fun startHeartbeat() {
        serviceScope.launch {
            while (isActive) {
                try {
                    // Sincronizar notificações pendentes
                    repository.syncPendingNotifications()
                    
                    // TODO: Enviar heartbeat com localização
                    // TODO: Coletar e enviar dados de uso de apps
                    
                    Log.d(TAG, "💓 Heartbeat executado")
                } catch (e: Exception) {
                    Log.e(TAG, "Erro no heartbeat", e)
                }
                
                // Esperar 5 minutos
                delay(5 * 60 * 1000)
            }
        }
    }
    
    private fun schedulePeriodicWork() {
        // Worker para sincronização periódica (backup caso o service pare)
        val syncWorkRequest = PeriodicWorkRequestBuilder<SyncWorker>(
            15, TimeUnit.MINUTES
        ).setConstraints(
            Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
        ).build()
        
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "guardiao_sync",
            ExistingPeriodicWorkPolicy.KEEP,
            syncWorkRequest
        )
    }
}

/**
 * Worker para sincronização periódica via WorkManager
 */
class SyncWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {
    
    override suspend fun doWork(): Result {
        return try {
            val repository = NotificationRepository.getInstance(applicationContext)
            val success = repository.syncPendingNotifications()
            
            if (success) Result.success() else Result.retry()
        } catch (e: Exception) {
            Log.e("SyncWorker", "Erro na sincronização", e)
            Result.retry()
        }
    }
}
