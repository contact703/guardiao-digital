package com.guardiao.filho.data;

@kotlin.Metadata(mv = {1, 9, 0}, k = 1, xi = 48, d1 = {"\u0000P\n\u0002\u0018\u0002\n\u0002\u0010\u0000\n\u0000\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0000\n\u0002\u0010\u000e\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0002\b\u0002\bf\u0018\u00002\u00020\u0001J\u001e\u0010\u0002\u001a\b\u0012\u0004\u0012\u00020\u00040\u00032\b\b\u0001\u0010\u0005\u001a\u00020\u0006H\u00a7@\u00a2\u0006\u0002\u0010\u0007J(\u0010\b\u001a\b\u0012\u0004\u0012\u00020\t0\u00032\b\b\u0001\u0010\u0005\u001a\u00020\u00062\b\b\u0001\u0010\n\u001a\u00020\u000bH\u00a7@\u00a2\u0006\u0002\u0010\fJ(\u0010\r\u001a\b\u0012\u0004\u0012\u00020\u000e0\u00032\b\b\u0001\u0010\u000f\u001a\u00020\u00062\b\b\u0001\u0010\n\u001a\u00020\u0010H\u00a7@\u00a2\u0006\u0002\u0010\u0011J(\u0010\u0012\u001a\b\u0012\u0004\u0012\u00020\u00130\u00032\b\b\u0001\u0010\u0005\u001a\u00020\u00062\b\b\u0001\u0010\n\u001a\u00020\u0014H\u00a7@\u00a2\u0006\u0002\u0010\u0015J(\u0010\u0016\u001a\b\u0012\u0004\u0012\u00020\u00170\u00032\b\b\u0001\u0010\u0005\u001a\u00020\u00062\b\b\u0001\u0010\n\u001a\u00020\u0018H\u00a7@\u00a2\u0006\u0002\u0010\u0019\u00a8\u0006\u001a"}, d2 = {"Lcom/guardiao/filho/data/GuardiaoApi;", "", "getSettings", "Lretrofit2/Response;", "Lcom/guardiao/filho/data/SettingsResponse;", "deviceToken", "", "(Ljava/lang/String;Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "heartbeat", "Lcom/guardiao/filho/data/HeartbeatResponse;", "request", "Lcom/guardiao/filho/data/HeartbeatRequest;", "(Ljava/lang/String;Lcom/guardiao/filho/data/HeartbeatRequest;Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "registerDevice", "Lcom/guardiao/filho/data/RegisterDeviceResponse;", "authToken", "Lcom/guardiao/filho/data/RegisterDeviceRequest;", "(Ljava/lang/String;Lcom/guardiao/filho/data/RegisterDeviceRequest;Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "sendAppUsage", "Lcom/guardiao/filho/data/GenericResponse;", "Lcom/guardiao/filho/data/AppUsageRequest;", "(Ljava/lang/String;Lcom/guardiao/filho/data/AppUsageRequest;Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "sendNotifications", "Lcom/guardiao/filho/data/NotificationBatchResponse;", "Lcom/guardiao/filho/data/NotificationBatchRequest;", "(Ljava/lang/String;Lcom/guardiao/filho/data/NotificationBatchRequest;Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "app_debug"})
public abstract interface GuardiaoApi {
    
    @retrofit2.http.POST(value = "notifications/batch")
    @org.jetbrains.annotations.Nullable()
    public abstract java.lang.Object sendNotifications(@retrofit2.http.Header(value = "X-Device-Token")
    @org.jetbrains.annotations.NotNull()
    java.lang.String deviceToken, @retrofit2.http.Body()
    @org.jetbrains.annotations.NotNull()
    com.guardiao.filho.data.NotificationBatchRequest request, @org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super retrofit2.Response<com.guardiao.filho.data.NotificationBatchResponse>> $completion);
    
    @retrofit2.http.POST(value = "device/heartbeat")
    @org.jetbrains.annotations.Nullable()
    public abstract java.lang.Object heartbeat(@retrofit2.http.Header(value = "X-Device-Token")
    @org.jetbrains.annotations.NotNull()
    java.lang.String deviceToken, @retrofit2.http.Body()
    @org.jetbrains.annotations.NotNull()
    com.guardiao.filho.data.HeartbeatRequest request, @org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super retrofit2.Response<com.guardiao.filho.data.HeartbeatResponse>> $completion);
    
    @retrofit2.http.POST(value = "device/app-usage")
    @org.jetbrains.annotations.Nullable()
    public abstract java.lang.Object sendAppUsage(@retrofit2.http.Header(value = "X-Device-Token")
    @org.jetbrains.annotations.NotNull()
    java.lang.String deviceToken, @retrofit2.http.Body()
    @org.jetbrains.annotations.NotNull()
    com.guardiao.filho.data.AppUsageRequest request, @org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super retrofit2.Response<com.guardiao.filho.data.GenericResponse>> $completion);
    
    @retrofit2.http.POST(value = "device/register")
    @org.jetbrains.annotations.Nullable()
    public abstract java.lang.Object registerDevice(@retrofit2.http.Header(value = "Authorization")
    @org.jetbrains.annotations.NotNull()
    java.lang.String authToken, @retrofit2.http.Body()
    @org.jetbrains.annotations.NotNull()
    com.guardiao.filho.data.RegisterDeviceRequest request, @org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super retrofit2.Response<com.guardiao.filho.data.RegisterDeviceResponse>> $completion);
    
    @retrofit2.http.GET(value = "device/settings")
    @org.jetbrains.annotations.Nullable()
    public abstract java.lang.Object getSettings(@retrofit2.http.Header(value = "X-Device-Token")
    @org.jetbrains.annotations.NotNull()
    java.lang.String deviceToken, @org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super retrofit2.Response<com.guardiao.filho.data.SettingsResponse>> $completion);
}