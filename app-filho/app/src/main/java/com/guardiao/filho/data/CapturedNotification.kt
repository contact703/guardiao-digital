package com.guardiao.filho.data

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * Representa uma notificação capturada
 */
@Entity(tableName = "captured_notifications")
data class CapturedNotification(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val appPackage: String,
    val appName: String,
    val title: String?,
    val content: String,
    val sender: String,
    val receivedAt: Long,
    val synced: Boolean = false
)

/**
 * DTO para enviar ao servidor
 */
data class NotificationBatchRequest(
    val notifications: List<NotificationDTO>
)

data class NotificationDTO(
    val appPackage: String,
    val appName: String,
    val title: String?,
    val content: String,
    val sender: String,
    val receivedAt: Long
)

/**
 * Resposta do servidor
 */
data class NotificationBatchResponse(
    val success: Boolean,
    val processed: Int,
    val alerts: Int,
    val results: List<NotificationResult>
)

data class NotificationResult(
    val id: String,
    val analyzed: Boolean,
    val riskLevel: String
)

/**
 * Uso de app
 */
@Entity(tableName = "app_usage")
data class AppUsageRecord(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val date: String, // YYYY-MM-DD
    val appPackage: String,
    val appName: String,
    val usageMinutes: Int,
    val openCount: Int,
    val synced: Boolean = false
)

/**
 * Localização
 */
@Entity(tableName = "location_history")
data class LocationRecord(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val latitude: Double,
    val longitude: Double,
    val accuracy: Float,
    val recordedAt: Long,
    val synced: Boolean = false
)
