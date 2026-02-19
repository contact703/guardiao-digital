package com.guardiao.filho.ui;

/**
 * Tela de configuração inicial - vincula o dispositivo a uma conta de pai/responsável
 */
@kotlin.Metadata(mv = {1, 9, 0}, k = 1, xi = 48, d1 = {"\u00004\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0002\b\u0002\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0010\u0002\n\u0000\n\u0002\u0010\u000e\n\u0002\b\u0004\n\u0002\u0018\u0002\n\u0002\b\u0004\u0018\u00002\u00020\u0001B\u0005\u00a2\u0006\u0002\u0010\u0002J\u0010\u0010\t\u001a\u00020\n2\u0006\u0010\u000b\u001a\u00020\fH\u0002J\b\u0010\r\u001a\u00020\fH\u0002J\b\u0010\u000e\u001a\u00020\fH\u0002J\u0012\u0010\u000f\u001a\u00020\n2\b\u0010\u0010\u001a\u0004\u0018\u00010\u0011H\u0014J\b\u0010\u0012\u001a\u00020\nH\u0002J\u0010\u0010\u0013\u001a\u00020\n2\u0006\u0010\u0014\u001a\u00020\fH\u0002R\u000e\u0010\u0003\u001a\u00020\u0004X\u0082\u0004\u00a2\u0006\u0002\n\u0000R\u000e\u0010\u0005\u001a\u00020\u0006X\u0082.\u00a2\u0006\u0002\n\u0000R\u000e\u0010\u0007\u001a\u00020\bX\u0082.\u00a2\u0006\u0002\n\u0000\u00a8\u0006\u0015"}, d2 = {"Lcom/guardiao/filho/ui/SetupActivity;", "Landroidx/appcompat/app/AppCompatActivity;", "()V", "api", "Lcom/guardiao/filho/data/GuardiaoApi;", "binding", "Lcom/guardiao/filho/databinding/ActivitySetupBinding;", "repository", "Lcom/guardiao/filho/data/NotificationRepository;", "connectToParent", "", "code", "", "getAndroidDeviceId", "getDeviceName", "onCreate", "savedInstanceState", "Landroid/os/Bundle;", "setupUI", "showError", "message", "app_debug"})
public final class SetupActivity extends androidx.appcompat.app.AppCompatActivity {
    private com.guardiao.filho.databinding.ActivitySetupBinding binding;
    private com.guardiao.filho.data.NotificationRepository repository;
    @org.jetbrains.annotations.NotNull()
    private final com.guardiao.filho.data.GuardiaoApi api = null;
    
    public SetupActivity() {
        super();
    }
    
    @java.lang.Override()
    protected void onCreate(@org.jetbrains.annotations.Nullable()
    android.os.Bundle savedInstanceState) {
    }
    
    private final void setupUI() {
    }
    
    private final void connectToParent(java.lang.String code) {
    }
    
    private final void showError(java.lang.String message) {
    }
    
    private final java.lang.String getAndroidDeviceId() {
        return null;
    }
    
    private final java.lang.String getDeviceName() {
        return null;
    }
}