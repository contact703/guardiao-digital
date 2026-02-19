package com.guardiao.filho.service

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Intent
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import com.guardiao.filho.ui.BlockedAppActivity
import kotlinx.coroutines.*

class AppBlockingService : AccessibilityService() {
    
    companion object {
        private const val TAG = "AppBlockingService"
        
        // Lista de apps bloqueados (carregada do servidor)
        var blockedPackages: MutableSet<String> = mutableSetOf()
        
        // Limites de tempo excedidos
        var timeLimitExceeded: MutableSet<String> = mutableSetOf()
        
        fun updateBlockedApps(packages: List<String>) {
            blockedPackages.clear()
            blockedPackages.addAll(packages)
            Log.d(TAG, "Apps bloqueados atualizados: ${packages.size}")
        }
        
        fun addTimeLimitExceeded(packageName: String) {
            timeLimitExceeded.add(packageName)
        }
        
        fun clearTimeLimits() {
            timeLimitExceeded.clear()
        }
    }
    
    private var lastBlockedPackage: String? = null
    private var lastBlockTime: Long = 0
    
    override fun onServiceConnected() {
        super.onServiceConnected()
        
        val info = AccessibilityServiceInfo().apply {
            eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            flags = AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS
            notificationTimeout = 100
        }
        
        serviceInfo = info
        Log.d(TAG, "AppBlockingService conectado")
    }
    
    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        
        val packageName = event.packageName?.toString() ?: return
        
        // Ignorar nosso próprio app e apps do sistema essenciais
        if (packageName == "com.guardiao.filho" ||
            packageName.startsWith("com.android.") ||
            packageName == "com.google.android.apps.nexuslauncher") {
            return
        }
        
        // Verificar se app está bloqueado
        val isBlocked = blockedPackages.contains(packageName)
        val isLimitExceeded = timeLimitExceeded.contains(packageName)
        
        if (isBlocked || isLimitExceeded) {
            // Evitar loops de bloqueio
            val now = System.currentTimeMillis()
            if (packageName == lastBlockedPackage && now - lastBlockTime < 2000) {
                return
            }
            
            lastBlockedPackage = packageName
            lastBlockTime = now
            
            Log.d(TAG, "Bloqueando app: $packageName (bloqueado=$isBlocked, limite=$isLimitExceeded)")
            
            // Abrir tela de bloqueio
            val intent = Intent(this, BlockedAppActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("packageName", packageName)
                putExtra("reason", if (isBlocked) "blocked" else "time_limit")
            }
            startActivity(intent)
        }
    }
    
    override fun onInterrupt() {
        Log.d(TAG, "AppBlockingService interrompido")
    }
    
    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "AppBlockingService destruído")
    }
}
