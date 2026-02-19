package com.guardiao.filho.ui

import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.guardiao.filho.BuildConfig
import com.guardiao.filho.data.*
import com.guardiao.filho.databinding.ActivitySetupBinding
import kotlinx.coroutines.launch

/**
 * Tela de configuração inicial - vincula o dispositivo a uma conta de pai/responsável
 */
class SetupActivity : AppCompatActivity() {
    
    private lateinit var binding: ActivitySetupBinding
    private lateinit var repository: NotificationRepository
    private val api = ApiClient.getInstance()
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySetupBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        repository = NotificationRepository.getInstance(this)
        
        setupUI()
    }
    
    private fun setupUI() {
        binding.apply {
            // Mostrar ID do dispositivo para debug
            val deviceId = getAndroidDeviceId()
            tvDeviceId.text = "ID: ${deviceId.take(8)}..."
            
            btnConnect.setOnClickListener {
                val code = etCode.text.toString().trim()
                if (code.length < 6) {
                    etCode.error = "Código inválido"
                    return@setOnClickListener
                }
                
                connectToParent(code)
            }
        }
    }
    
    private fun connectToParent(code: String) {
        binding.btnConnect.isEnabled = false
        binding.btnConnect.text = "Conectando..."
        
        lifecycleScope.launch {
            try {
                // O código contém: childId:authToken (base64)
                val decoded = try {
                    String(android.util.Base64.decode(code, android.util.Base64.DEFAULT))
                } catch (e: Exception) {
                    showError("Código inválido")
                    return@launch
                }
                
                val parts = decoded.split(":")
                if (parts.size != 2) {
                    showError("Código malformado")
                    return@launch
                }
                
                val childId = parts[0]
                val authToken = parts[1]
                
                // Registrar dispositivo
                val request = RegisterDeviceRequest(
                    childId = childId,
                    deviceId = getAndroidDeviceId(),
                    deviceName = getDeviceName(),
                    deviceModel = Build.MODEL,
                    androidVersion = Build.VERSION.RELEASE,
                    appVersion = BuildConfig.VERSION_NAME
                )
                
                val response = api.registerDevice("Bearer $authToken", request)
                
                if (response.isSuccessful && response.body()?.success == true) {
                    val deviceToken = response.body()!!.deviceToken
                    if (deviceToken != null) {
                        repository.saveDeviceToken(deviceToken)
                        
                        Toast.makeText(
                            this@SetupActivity,
                            "✅ Conectado com sucesso!",
                            Toast.LENGTH_LONG
                        ).show()
                        
                        finish()
                    } else {
                        showError("Erro: token não recebido")
                    }
                } else {
                    showError("Erro: ${response.message()}")
                }
                
            } catch (e: Exception) {
                showError("Erro de conexão: ${e.message}")
            }
        }
    }
    
    private fun showError(message: String) {
        binding.btnConnect.isEnabled = true
        binding.btnConnect.text = "Conectar"
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
    }
    
    private fun getAndroidDeviceId(): String {
        return android.provider.Settings.Secure.getString(
            contentResolver,
            android.provider.Settings.Secure.ANDROID_ID
        )
    }
    
    private fun getDeviceName(): String {
        val manufacturer = Build.MANUFACTURER.replaceFirstChar { it.uppercase() }
        val model = Build.MODEL
        return if (model.startsWith(manufacturer)) model else "$manufacturer $model"
    }
}
