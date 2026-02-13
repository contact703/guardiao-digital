package com.guardiao.filho.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.guardiao.filho.data.NotificationRepository
import com.guardiao.filho.service.MonitoringService

/**
 * Receiver para iniciar o serviço de monitoramento quando o dispositivo liga
 */
class BootReceiver : BroadcastReceiver() {
    
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == "android.intent.action.QUICKBOOT_POWERON") {
            
            Log.i("BootReceiver", "📱 Boot detectado, verificando configuração...")
            
            val repository = NotificationRepository.getInstance(context)
            
            // Só iniciar se o dispositivo estiver registrado
            if (repository.isDeviceRegistered()) {
                Log.i("BootReceiver", "✅ Dispositivo registrado, iniciando serviço...")
                
                val serviceIntent = Intent(context, MonitoringService::class.java)
                context.startForegroundService(serviceIntent)
            } else {
                Log.w("BootReceiver", "⚠️ Dispositivo não registrado, serviço não iniciado")
            }
        }
    }
}
