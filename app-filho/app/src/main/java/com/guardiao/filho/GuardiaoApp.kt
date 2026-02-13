package com.guardiao.filho

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import androidx.work.*
import com.guardiao.filho.service.SyncWorker
import java.util.concurrent.TimeUnit

class GuardiaoApp : Application() {
    
    override fun onCreate() {
        super.onCreate()
        
        createNotificationChannels()
        schedulePeriodicSync()
    }
    
    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java)
            
            // Canal de monitoramento (low priority, sempre visível)
            val monitoringChannel = NotificationChannel(
                "guardiao_monitoring",
                "Monitoramento",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Mantém a proteção ativa"
                setShowBadge(false)
            }
            manager.createNotificationChannel(monitoringChannel)
            
            // Canal de alertas críticos
            val criticalChannel = NotificationChannel(
                "critical_alerts",
                "Alertas Críticos",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alertas que precisam de atenção imediata"
                enableVibration(true)
                enableLights(true)
            }
            manager.createNotificationChannel(criticalChannel)
            
            // Canal de alertas normais
            val alertsChannel = NotificationChannel(
                "alerts",
                "Alertas",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Notificações de alerta"
            }
            manager.createNotificationChannel(alertsChannel)
        }
    }
    
    private fun schedulePeriodicSync() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        
        val syncRequest = PeriodicWorkRequestBuilder<SyncWorker>(
            15, TimeUnit.MINUTES
        ).setConstraints(constraints)
            .setBackoffCriteria(
                BackoffPolicy.EXPONENTIAL,
                1, TimeUnit.MINUTES
            )
            .build()
        
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "guardiao_sync",
            ExistingPeriodicWorkPolicy.KEEP,
            syncRequest
        )
    }
}
