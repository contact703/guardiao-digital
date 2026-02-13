package com.guardiao.filho.ui

import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import com.guardiao.filho.R
import com.guardiao.filho.data.NotificationRepository
import com.guardiao.filho.databinding.ActivityMainBinding
import com.guardiao.filho.service.GuardiaoNotificationListener
import com.guardiao.filho.service.MonitoringService

class MainActivity : AppCompatActivity() {
    
    private lateinit var binding: ActivityMainBinding
    private lateinit var repository: NotificationRepository
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        repository = NotificationRepository.getInstance(this)
        
        setupUI()
        checkSetup()
    }
    
    override fun onResume() {
        super.onResume()
        updateStatus()
    }
    
    private fun setupUI() {
        binding.apply {
            // Botão de permissão de notificações
            btnNotificationPermission.setOnClickListener {
                requestNotificationAccess()
            }
            
            // Botão de permissão de uso de apps
            btnUsagePermission.setOnClickListener {
                requestUsageAccess()
            }
            
            // Botão de permissão de localização
            btnLocationPermission.setOnClickListener {
                requestLocationPermission()
            }
            
            // Botão de registrar dispositivo
            btnRegister.setOnClickListener {
                startActivity(Intent(this@MainActivity, SetupActivity::class.java))
            }
        }
    }
    
    private fun checkSetup() {
        // Verificar se dispositivo está registrado
        if (!repository.isDeviceRegistered()) {
            showSetupDialog()
        }
    }
    
    private fun showSetupDialog() {
        AlertDialog.Builder(this)
            .setTitle("Configuração Necessária")
            .setMessage("Este dispositivo ainda não está conectado a uma conta de pai/responsável.\n\nPeça para seu responsável escanear o QR code ou inserir o código de vinculação.")
            .setPositiveButton("Configurar") { _, _ ->
                startActivity(Intent(this, SetupActivity::class.java))
            }
            .setCancelable(false)
            .show()
    }
    
    private fun updateStatus() {
        binding.apply {
            // Status de notificações
            val notifEnabled = GuardiaoNotificationListener.isNotificationAccessEnabled(this@MainActivity)
            statusNotification.text = if (notifEnabled) "✅ Ativado" else "❌ Desativado"
            btnNotificationPermission.isEnabled = !notifEnabled
            
            // Status de uso de apps
            val usageEnabled = isUsageAccessEnabled()
            statusUsage.text = if (usageEnabled) "✅ Ativado" else "❌ Desativado"
            btnUsagePermission.isEnabled = !usageEnabled
            
            // Status de localização
            val locationEnabled = isLocationEnabled()
            statusLocation.text = if (locationEnabled) "✅ Ativado" else "❌ Desativado"
            btnLocationPermission.isEnabled = !locationEnabled
            
            // Status de registro
            val registered = repository.isDeviceRegistered()
            statusRegistration.text = if (registered) "✅ Conectado" else "❌ Não conectado"
            btnRegister.isEnabled = !registered
            
            // Iniciar serviço se tudo ok
            if (notifEnabled && registered) {
                startMonitoringService()
            }
        }
    }
    
    private fun requestNotificationAccess() {
        AlertDialog.Builder(this)
            .setTitle("Permissão Necessária")
            .setMessage("Para monitorar mensagens, precisamos de acesso às notificações.\n\nNa próxima tela, encontre 'Guardião Digital' e ative.")
            .setPositiveButton("Continuar") { _, _ ->
                val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
                startActivity(intent)
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }
    
    private fun requestUsageAccess() {
        AlertDialog.Builder(this)
            .setTitle("Permissão Necessária")
            .setMessage("Para monitorar tempo de uso dos apps, precisamos de permissão especial.\n\nNa próxima tela, encontre 'Guardião Digital' e ative.")
            .setPositiveButton("Continuar") { _, _ ->
                val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
                startActivity(intent)
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }
    
    private fun requestLocationPermission() {
        // TODO: Implementar request de localização com ActivityResultContracts
        Toast.makeText(this, "Permissão de localização - implementar", Toast.LENGTH_SHORT).show()
    }
    
    private fun isUsageAccessEnabled(): Boolean {
        return try {
            val appOps = getSystemService(APP_OPS_SERVICE) as android.app.AppOpsManager
            val mode = appOps.checkOpNoThrow(
                android.app.AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(),
                packageName
            )
            mode == android.app.AppOpsManager.MODE_ALLOWED
        } catch (e: Exception) {
            false
        }
    }
    
    private fun isLocationEnabled(): Boolean {
        return checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == 
            android.content.pm.PackageManager.PERMISSION_GRANTED
    }
    
    private fun startMonitoringService() {
        val intent = Intent(this, MonitoringService::class.java)
        startForegroundService(intent)
    }
}
