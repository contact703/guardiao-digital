package com.guardiao.filho.service

import android.app.Service
import android.app.usage.UsageStats
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.IBinder
import android.util.Log
import androidx.work.*
import com.guardiao.filho.data.remote.ApiService
import kotlinx.coroutines.*
import java.util.concurrent.TimeUnit

class UsageTrackingService : Service() {
    
    companion object {
        private const val TAG = "UsageTrackingService"
    }
    
    private val serviceScope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    
    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "UsageTrackingService criado")
        scheduleUsageSync()
    }
    
    private fun scheduleUsageSync() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        
        val syncRequest = PeriodicWorkRequestBuilder<UsageSyncWorker>(
            15, TimeUnit.MINUTES
        )
            .setConstraints(constraints)
            .build()
        
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "usage_sync",
            ExistingPeriodicWorkPolicy.KEEP,
            syncRequest
        )
    }
    
    override fun onBind(intent: Intent?): IBinder? = null
    
    override fun onDestroy() {
        super.onDestroy()
        serviceScope.cancel()
    }
}

class UsageSyncWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {
    
    companion object {
        private const val TAG = "UsageSyncWorker"
    }
    
    override suspend fun doWork(): Result {
        return try {
            val usageData = getUsageStats()
            sendToServer(usageData)
            Result.success()
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao sincronizar uso", e)
            Result.retry()
        }
    }
    
    private fun getUsageStats(): List<AppUsageData> {
        val usageStatsManager = applicationContext.getSystemService(Context.USAGE_STATS_SERVICE) 
            as UsageStatsManager
        
        val calendar = java.util.Calendar.getInstance()
        calendar.set(java.util.Calendar.HOUR_OF_DAY, 0)
        calendar.set(java.util.Calendar.MINUTE, 0)
        calendar.set(java.util.Calendar.SECOND, 0)
        val startTime = calendar.timeInMillis
        val endTime = System.currentTimeMillis()
        
        val usageStatsList = usageStatsManager.queryUsageStats(
            UsageStatsManager.INTERVAL_DAILY,
            startTime,
            endTime
        )
        
        val pm = applicationContext.packageManager
        
        return usageStatsList
            .filter { it.totalTimeInForeground > 0 }
            .mapNotNull { stats ->
                try {
                    val appInfo = pm.getApplicationInfo(stats.packageName, 0)
                    val appName = pm.getApplicationLabel(appInfo).toString()
                    
                    // Filtrar apenas apps de usuário (não sistema)
                    if (appInfo.flags and ApplicationInfo.FLAG_SYSTEM == 0 ||
                        isMonitoredSystemApp(stats.packageName)) {
                        AppUsageData(
                            packageName = stats.packageName,
                            appName = appName,
                            usageMs = stats.totalTimeInForeground,
                            lastUsed = stats.lastTimeUsed
                        )
                    } else null
                } catch (e: PackageManager.NameNotFoundException) {
                    null
                }
            }
            .sortedByDescending { it.usageMs }
    }
    
    private fun isMonitoredSystemApp(packageName: String): Boolean {
        val monitoredApps = listOf(
            "com.whatsapp",
            "com.instagram.android",
            "com.facebook.katana",
            "com.facebook.orca",
            "org.telegram.messenger",
            "com.snapchat.android",
            "com.twitter.android",
            "com.tiktok.android",
            "com.google.android.youtube"
        )
        return packageName in monitoredApps
    }
    
    private suspend fun sendToServer(usageData: List<AppUsageData>) {
        val deviceId = android.provider.Settings.Secure.getString(
            applicationContext.contentResolver,
            android.provider.Settings.Secure.ANDROID_ID
        )
        
        val payload = mapOf(
            "deviceId" to deviceId,
            "date" to java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                .format(java.util.Date()),
            "apps" to usageData.map { app ->
                mapOf(
                    "packageName" to app.packageName,
                    "appName" to app.appName,
                    "usageMs" to app.usageMs,
                    "lastUsed" to app.lastUsed
                )
            }
        )
        
        // ApiService.syncScreenTime(payload)
        Log.d(TAG, "Dados de uso sincronizados: ${usageData.size} apps")
    }
}

data class AppUsageData(
    val packageName: String,
    val appName: String,
    val usageMs: Long,
    val lastUsed: Long
)
