package com.guardiao.filho.data;

/**
 * Repository para gerenciar notificações capturadas.
 * Salva localmente e sincroniza com o servidor.
 */
@kotlin.Metadata(mv = {1, 9, 0}, k = 1, xi = 48, d1 = {"\u0000N\n\u0002\u0018\u0002\n\u0002\u0010\u0000\n\u0000\n\u0002\u0018\u0002\n\u0002\b\u0002\n\u0002\u0010\u000e\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\b\u0003\n\u0002\u0010\b\n\u0002\b\u0002\n\u0002\u0010\u000b\n\u0000\n\u0002\u0010\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\b\u0006\u0018\u0000 \u001e2\u00020\u0001:\u0001\u001eB\u000f\b\u0002\u0012\u0006\u0010\u0002\u001a\u00020\u0003\u00a2\u0006\u0002\u0010\u0004J\n\u0010\u0010\u001a\u0004\u0018\u00010\u0006H\u0002J\u000e\u0010\u0011\u001a\u00020\u0012H\u0086@\u00a2\u0006\u0002\u0010\u0013J\u0006\u0010\u0014\u001a\u00020\u0015J\u0016\u0010\u0016\u001a\u00020\u00172\u0006\u0010\u0018\u001a\u00020\u0019H\u0086@\u00a2\u0006\u0002\u0010\u001aJ\u000e\u0010\u001b\u001a\u00020\u00172\u0006\u0010\u001c\u001a\u00020\u0006J\u000e\u0010\u001d\u001a\u00020\u0015H\u0086@\u00a2\u0006\u0002\u0010\u0013R\u000e\u0010\u0005\u001a\u00020\u0006X\u0082D\u00a2\u0006\u0002\n\u0000R\u000e\u0010\u0007\u001a\u00020\bX\u0082\u0004\u00a2\u0006\u0002\n\u0000R\u000e\u0010\t\u001a\u00020\nX\u0082\u0004\u00a2\u0006\u0002\n\u0000R\u000e\u0010\u000b\u001a\u00020\fX\u0082\u0004\u00a2\u0006\u0002\n\u0000R\u0016\u0010\r\u001a\n \u000f*\u0004\u0018\u00010\u000e0\u000eX\u0082\u0004\u00a2\u0006\u0002\n\u0000\u00a8\u0006\u001f"}, d2 = {"Lcom/guardiao/filho/data/NotificationRepository;", "", "context", "Landroid/content/Context;", "(Landroid/content/Context;)V", "TAG", "", "api", "Lcom/guardiao/filho/data/GuardiaoApi;", "database", "Lcom/guardiao/filho/data/GuardiaoDatabase;", "notificationDao", "Lcom/guardiao/filho/data/NotificationDao;", "prefs", "Landroid/content/SharedPreferences;", "kotlin.jvm.PlatformType", "getDeviceToken", "getUnsyncedCount", "", "(Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "isDeviceRegistered", "", "saveAndSync", "", "notification", "Lcom/guardiao/filho/data/CapturedNotification;", "(Lcom/guardiao/filho/data/CapturedNotification;Lkotlin/coroutines/Continuation;)Ljava/lang/Object;", "saveDeviceToken", "token", "syncPendingNotifications", "Companion", "app_debug"})
public final class NotificationRepository {
    @org.jetbrains.annotations.NotNull()
    private final java.lang.String TAG = "NotificationRepo";
    @org.jetbrains.annotations.NotNull()
    private final com.guardiao.filho.data.GuardiaoDatabase database = null;
    @org.jetbrains.annotations.NotNull()
    private final com.guardiao.filho.data.NotificationDao notificationDao = null;
    @org.jetbrains.annotations.NotNull()
    private final com.guardiao.filho.data.GuardiaoApi api = null;
    private final android.content.SharedPreferences prefs = null;
    @kotlin.jvm.Volatile()
    @org.jetbrains.annotations.Nullable()
    private static volatile com.guardiao.filho.data.NotificationRepository INSTANCE;
    @org.jetbrains.annotations.NotNull()
    public static final com.guardiao.filho.data.NotificationRepository.Companion Companion = null;
    
    private NotificationRepository(android.content.Context context) {
        super();
    }
    
    /**
     * Salva notificação localmente e tenta sincronizar
     */
    @org.jetbrains.annotations.Nullable()
    public final java.lang.Object saveAndSync(@org.jetbrains.annotations.NotNull()
    com.guardiao.filho.data.CapturedNotification notification, @org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super kotlin.Unit> $completion) {
        return null;
    }
    
    /**
     * Sincroniza todas as notificações pendentes com o servidor
     */
    @org.jetbrains.annotations.Nullable()
    public final java.lang.Object syncPendingNotifications(@org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super java.lang.Boolean> $completion) {
        return null;
    }
    
    /**
     * Obtém o token do dispositivo salvo
     */
    private final java.lang.String getDeviceToken() {
        return null;
    }
    
    /**
     * Salva o token do dispositivo
     */
    public final void saveDeviceToken(@org.jetbrains.annotations.NotNull()
    java.lang.String token) {
    }
    
    /**
     * Verifica se o dispositivo está registrado
     */
    public final boolean isDeviceRegistered() {
        return false;
    }
    
    /**
     * Obtém contagem de notificações não sincronizadas
     */
    @org.jetbrains.annotations.Nullable()
    public final java.lang.Object getUnsyncedCount(@org.jetbrains.annotations.NotNull()
    kotlin.coroutines.Continuation<? super java.lang.Integer> $completion) {
        return null;
    }
    
    @kotlin.Metadata(mv = {1, 9, 0}, k = 1, xi = 48, d1 = {"\u0000\u001a\n\u0002\u0018\u0002\n\u0002\u0010\u0000\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0000\b\u0086\u0003\u0018\u00002\u00020\u0001B\u0007\b\u0002\u00a2\u0006\u0002\u0010\u0002J\u000e\u0010\u0005\u001a\u00020\u00042\u0006\u0010\u0006\u001a\u00020\u0007R\u0010\u0010\u0003\u001a\u0004\u0018\u00010\u0004X\u0082\u000e\u00a2\u0006\u0002\n\u0000\u00a8\u0006\b"}, d2 = {"Lcom/guardiao/filho/data/NotificationRepository$Companion;", "", "()V", "INSTANCE", "Lcom/guardiao/filho/data/NotificationRepository;", "getInstance", "context", "Landroid/content/Context;", "app_debug"})
    public static final class Companion {
        
        private Companion() {
            super();
        }
        
        @org.jetbrains.annotations.NotNull()
        public final com.guardiao.filho.data.NotificationRepository getInstance(@org.jetbrains.annotations.NotNull()
        android.content.Context context) {
            return null;
        }
    }
}