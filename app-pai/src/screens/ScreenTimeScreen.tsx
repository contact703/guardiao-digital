import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';

interface AppUsage {
  packageName: string;
  appName: string;
  usageMs: number;
  formatted?: string;
}

interface DayUsage {
  date: string;
  totalMs: number;
  formatted: string;
}

export default function ScreenTimeScreen({ route }: any) {
  const { child } = route.params;

  const [todayData, setTodayData] = useState<{ apps: AppUsage[], totalMs: number } | null>(null);
  const [weekData, setWeekData] = useState<{ days: DayUsage[], topApps: AppUsage[] } | null>(null);
  const [blockedApps, setBlockedApps] = useState<string[]>([]);
  const [limits, setLimits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'today' | 'week'>('today');
  
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<AppUsage | null>(null);
  const [limitHours, setLimitHours] = useState('1');
  const [limitMinutes, setLimitMinutes] = useState('0');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [todayRes, weekRes, blockedRes, limitsRes] = await Promise.all([
        api.get(`/screentime/today/${child.deviceId}`),
        api.get(`/screentime/week/${child.deviceId}`),
        api.get(`/screentime/blocked/${child.deviceId}`),
        api.get(`/screentime/limits/${child.deviceId}`)
      ]);

      setTodayData(todayRes.data);
      setWeekData(weekRes.data);
      setBlockedApps(blockedRes.data.map((b: any) => b.packageName));
      setLimits(limitsRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatDuration = (ms: number) => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const handleBlockApp = async (app: AppUsage) => {
    const isBlocked = blockedApps.includes(app.packageName);

    if (isBlocked) {
      // Desbloquear
      await api.delete(`/screentime/block/${child.deviceId}/${app.packageName}`);
      Alert.alert('Sucesso', `${app.appName} foi desbloqueado`);
    } else {
      // Bloquear
      await api.post('/screentime/block', {
        deviceId: child.deviceId,
        packageName: app.packageName,
        appName: app.appName,
        reason: 'Bloqueado pelos pais'
      });
      Alert.alert('Sucesso', `${app.appName} foi bloqueado`);
    }
    loadData();
  };

  const handleSetLimit = async () => {
    if (!selectedApp) return;

    const totalMs = (parseInt(limitHours) * 60 + parseInt(limitMinutes)) * 60 * 1000;

    await api.post('/screentime/limit', {
      deviceId: child.deviceId,
      packageName: selectedApp.packageName,
      appName: selectedApp.appName,
      dailyLimitMs: totalMs
    });

    setShowLimitModal(false);
    Alert.alert('Sucesso', `Limite definido para ${selectedApp.appName}`);
    loadData();
  };

  const getAppLimit = (packageName: string) => {
    return limits.find(l => l.packageName === packageName);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'today' && styles.tabActive]}
          onPress={() => setTab('today')}
        >
          <Text style={[styles.tabText, tab === 'today' && styles.tabTextActive]}>Hoje</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'week' && styles.tabActive]}
          onPress={() => setTab('week')}
        >
          <Text style={[styles.tabText, tab === 'week' && styles.tabTextActive]}>Semana</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Resumo */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Tempo Total</Text>
          <Text style={styles.summaryValue}>
            {tab === 'today' 
              ? formatDuration(todayData?.totalMs || 0)
              : formatDuration(weekData?.days?.reduce((sum, d) => sum + d.totalMs, 0) || 0)}
          </Text>
          {tab === 'week' && (
            <Text style={styles.summarySubtext}>
              Média: {formatDuration((weekData?.days?.reduce((sum, d) => sum + d.totalMs, 0) || 0) / 7)}/dia
            </Text>
          )}
        </View>

        {/* Gráfico semanal */}
        {tab === 'week' && weekData?.days && (
          <View style={styles.chartContainer}>
            <Text style={styles.sectionTitle}>Uso por Dia</Text>
            <View style={styles.chart}>
              {weekData.days.map((day, index) => {
                const maxMs = Math.max(...weekData.days.map(d => d.totalMs), 1);
                const height = (day.totalMs / maxMs) * 100;
                const dayName = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date(day.date).getDay()];
                
                return (
                  <View key={index} style={styles.barContainer}>
                    <View style={[styles.bar, { height: `${Math.max(height, 5)}%` }]} />
                    <Text style={styles.barLabel}>{dayName}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Lista de Apps */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {tab === 'today' ? 'Uso por App (Hoje)' : 'Apps Mais Usados'}
          </Text>

          {(tab === 'today' ? todayData?.apps : weekData?.topApps)?.map((app, index) => {
            const isBlocked = blockedApps.includes(app.packageName);
            const limit = getAppLimit(app.packageName);
            const percentUsed = limit ? (app.usageMs / limit.dailyLimitMs) * 100 : 0;

            return (
              <View key={index} style={styles.appItem}>
                <View style={styles.appInfo}>
                  <View style={styles.appIcon}>
                    <Ionicons name="apps" size={24} color="#4CAF50" />
                  </View>
                  <View style={styles.appDetails}>
                    <Text style={styles.appName}>{app.appName}</Text>
                    <Text style={styles.appTime}>{formatDuration(app.usageMs)}</Text>
                    {limit && (
                      <View style={styles.limitBar}>
                        <View 
                          style={[
                            styles.limitProgress, 
                            { 
                              width: `${Math.min(percentUsed, 100)}%`,
                              backgroundColor: percentUsed > 100 ? '#f44336' : '#4CAF50'
                            }
                          ]} 
                        />
                      </View>
                    )}
                  </View>
                </View>
                
                <View style={styles.appActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      setSelectedApp(app);
                      setShowLimitModal(true);
                    }}
                  >
                    <Ionicons name="timer" size={20} color="#FFC107" />
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.actionButton, isBlocked && styles.actionButtonActive]}
                    onPress={() => handleBlockApp(app)}
                  >
                    <Ionicons 
                      name={isBlocked ? "lock-closed" : "lock-open"} 
                      size={20} 
                      color={isBlocked ? "#f44336" : "#888"} 
                    />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Modal Definir Limite */}
      <Modal visible={showLimitModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Definir Limite Diário</Text>
            <Text style={styles.modalSubtitle}>{selectedApp?.appName}</Text>

            <View style={styles.timeInputs}>
              <View style={styles.timeInput}>
                <TextInput
                  style={styles.timeValue}
                  value={limitHours}
                  onChangeText={setLimitHours}
                  keyboardType="numeric"
                  maxLength={2}
                />
                <Text style={styles.timeLabel}>horas</Text>
              </View>
              <View style={styles.timeInput}>
                <TextInput
                  style={styles.timeValue}
                  value={limitMinutes}
                  onChangeText={setLimitMinutes}
                  keyboardType="numeric"
                  maxLength={2}
                />
                <Text style={styles.timeLabel}>minutos</Text>
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setShowLimitModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonSave}
                onPress={handleSetLimit}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
  tabs: {
    flexDirection: 'row',
    padding: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#2a2a4e',
    marginHorizontal: 4,
  },
  tabActive: {
    backgroundColor: '#4CAF50',
  },
  tabText: {
    color: '#888',
    fontWeight: 'bold',
  },
  tabTextActive: {
    color: '#fff',
  },
  summaryCard: {
    backgroundColor: '#2a2a4e',
    margin: 16,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#888',
    fontSize: 14,
  },
  summaryValue: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
    marginTop: 8,
  },
  summarySubtext: {
    color: '#4CAF50',
    fontSize: 14,
    marginTop: 8,
  },
  chartContainer: {
    padding: 16,
  },
  chart: {
    flexDirection: 'row',
    height: 150,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 16,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: 30,
    backgroundColor: '#4CAF50',
    borderRadius: 4,
    minHeight: 4,
  },
  barLabel: {
    color: '#888',
    fontSize: 12,
    marginTop: 8,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  appItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2a2a4e',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  appInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  appIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  appDetails: {
    marginLeft: 12,
    flex: 1,
  },
  appName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  appTime: {
    color: '#888',
    fontSize: 14,
    marginTop: 4,
  },
  limitBar: {
    height: 4,
    backgroundColor: '#1a1a2e',
    borderRadius: 2,
    marginTop: 8,
  },
  limitProgress: {
    height: '100%',
    borderRadius: 2,
  },
  appActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  actionButtonActive: {
    backgroundColor: 'rgba(244,67,54,0.2)',
    borderRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalSubtitle: {
    color: '#4CAF50',
    fontSize: 16,
    marginTop: 4,
  },
  timeInputs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    gap: 24,
  },
  timeInput: {
    alignItems: 'center',
  },
  timeValue: {
    backgroundColor: '#2a2a4e',
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    width: 80,
    textAlign: 'center',
    padding: 16,
    borderRadius: 12,
  },
  timeLabel: {
    color: '#888',
    marginTop: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 32,
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#2a2a4e',
    alignItems: 'center',
  },
  modalButtonSave: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
  },
  modalButtonText: {
    fontWeight: 'bold',
    color: '#fff',
  },
});
