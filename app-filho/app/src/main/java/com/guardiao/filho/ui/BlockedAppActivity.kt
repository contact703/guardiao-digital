package com.guardiao.filho.ui

import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.guardiao.filho.R

class BlockedAppActivity : AppCompatActivity() {
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_blocked_app)
        
        val packageName = intent.getStringExtra("packageName") ?: ""
        val reason = intent.getStringExtra("reason") ?: "blocked"
        
        setupUI(packageName, reason)
    }
    
    private fun setupUI(packageName: String, reason: String) {
        val ivAppIcon = findViewById<ImageView>(R.id.ivAppIcon)
        val tvAppName = findViewById<TextView>(R.id.tvAppName)
        val tvMessage = findViewById<TextView>(R.id.tvMessage)
        val tvSubMessage = findViewById<TextView>(R.id.tvSubMessage)
        val btnGoHome = findViewById<Button>(R.id.btnGoHome)
        
        // Obter info do app
        try {
            val appInfo = packageManager.getApplicationInfo(packageName, 0)
            val appName = packageManager.getApplicationLabel(appInfo).toString()
            val appIcon = packageManager.getApplicationIcon(appInfo)
            
            ivAppIcon.setImageDrawable(appIcon)
            tvAppName.text = appName
        } catch (e: PackageManager.NameNotFoundException) {
            tvAppName.text = packageName
        }
        
        // Definir mensagens baseado no motivo
        when (reason) {
            "blocked" -> {
                tvMessage.text = "App Bloqueado"
                tvSubMessage.text = "Seus pais bloquearam este aplicativo.\n\nConverse com eles se precisar usar."
            }
            "time_limit" -> {
                tvMessage.text = "Limite de Tempo Atingido"
                tvSubMessage.text = "Você já usou este app pelo tempo permitido hoje.\n\nTente novamente amanhã!"
            }
            else -> {
                tvMessage.text = "App Indisponível"
                tvSubMessage.text = "Este aplicativo não está disponível no momento."
            }
        }
        
        btnGoHome.setOnClickListener {
            goToHome()
        }
    }
    
    private fun goToHome() {
        val intent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        startActivity(intent)
        finish()
    }
    
    override fun onBackPressed() {
        goToHome()
    }
}
