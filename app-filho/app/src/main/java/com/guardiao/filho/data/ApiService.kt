package com.guardiao.filho.data

import com.guardiao.filho.BuildConfig
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*
import java.util.concurrent.TimeUnit

interface GuardiaoApi {
    
    // Notificações
    @POST("notifications/batch")
    suspend fun sendNotifications(
        @Header("X-Device-Token") deviceToken: String,
        @Body request: NotificationBatchRequest
    ): Response<NotificationBatchResponse>
    
    // Heartbeat
    @POST("device/heartbeat")
    suspend fun heartbeat(
        @Header("X-Device-Token") deviceToken: String,
        @Body request: HeartbeatRequest
    ): Response<HeartbeatResponse>
    
    // Uso de apps
    @POST("device/app-usage")
    suspend fun sendAppUsage(
        @Header("X-Device-Token") deviceToken: String,
        @Body request: AppUsageRequest
    ): Response<GenericResponse>
    
    // Registrar dispositivo
    @POST("device/register")
    suspend fun registerDevice(
        @Header("Authorization") authToken: String,
        @Body request: RegisterDeviceRequest
    ): Response<RegisterDeviceResponse>
    
    // Obter configurações
    @GET("device/settings")
    suspend fun getSettings(
        @Header("X-Device-Token") deviceToken: String
    ): Response<SettingsResponse>
}

// Request/Response classes
data class HeartbeatRequest(
    val batteryLevel: Int,
    val isCharging: Boolean,
    val location: LocationDTO?
)

data class LocationDTO(
    val latitude: Double,
    val longitude: Double,
    val accuracy: Float
)

data class HeartbeatResponse(
    val success: Boolean,
    val settings: DeviceSettings?,
    val serverTime: String
)

data class AppUsageRequest(
    val date: String,
    val apps: List<AppUsageDTO>
)

data class AppUsageDTO(
    val `package`: String,
    val name: String,
    val usageMinutes: Int,
    val openCount: Int
)

data class RegisterDeviceRequest(
    val childId: String,
    val deviceId: String,
    val deviceName: String,
    val deviceModel: String,
    val androidVersion: String,
    val appVersion: String
)

data class RegisterDeviceResponse(
    val success: Boolean,
    val message: String,
    val deviceToken: String?,
    val deviceId: String?
)

data class SettingsResponse(
    val success: Boolean,
    val data: DeviceSettings?
)

data class DeviceSettings(
    val screenTimeLimitMinutes: Int = 180,
    val bedtimeStart: String = "22:00",
    val bedtimeEnd: String = "07:00",
    val blockedApps: List<String> = emptyList(),
    val blockedWebsites: List<String> = emptyList(),
    val locationTrackingEnabled: Boolean = true,
    val notificationMonitoringEnabled: Boolean = true,
    val webFilterEnabled: Boolean = true,
    val webFilterLevel: String = "moderate"
)

data class GenericResponse(
    val success: Boolean,
    val message: String? = null
)

// API Client Singleton
object ApiClient {
    private var retrofit: Retrofit? = null
    
    fun getInstance(): GuardiaoApi {
        if (retrofit == null) {
            val loggingInterceptor = HttpLoggingInterceptor().apply {
                level = if (BuildConfig.DEBUG) {
                    HttpLoggingInterceptor.Level.BODY
                } else {
                    HttpLoggingInterceptor.Level.NONE
                }
            }
            
            val client = OkHttpClient.Builder()
                .addInterceptor(loggingInterceptor)
                .connectTimeout(30, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .writeTimeout(30, TimeUnit.SECONDS)
                .build()
            
            retrofit = Retrofit.Builder()
                .baseUrl(BuildConfig.API_URL + "/")
                .client(client)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
        }
        
        return retrofit!!.create(GuardiaoApi::class.java)
    }
}
