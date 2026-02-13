import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { reportsApi, notificationsApi } from '../services/api';
import { LineChart } from 'react-native-chart-kit';

export default function ChildDetailScreen({ route }: any) {
  const { childId, childName } = route.params;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dailyReport, setDailyReport] = useState<any>(null);
  const [weeklyReport, setWeeklyReport] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [daily, weekly, notifStats] = await Promise.all([
        reportsApi.getDaily(childId),
        reportsApi.getWeekly(childId),
        notificationsApi.getStats(childId, 7),
      ]);

      if (daily.success) setDailyReport(daily.data);
      if (weekly.success) setWeeklyReport(weekly.data);
      if (notifStats.success) setStats(notifStats.data);
    } catch (error) {
      console.error('Error loading child data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1976D2" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{childName.charAt(0)}</Text>
        </View>
        <Text style={styles.childName}>{childName}</Text>
      </View>

      {/* Today's Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📊 Resumo de Hoje</Text>
        
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {dailyReport?.summary?.totalScreenTimeFormatted || '--'}
            </Text>
            <Text style={styles.statLabel}>Tempo de tela</Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#F44336' }]}>
              {dailyReport?.summary?.alertsCount || 0}
            </Text>
            <Text style={styles.statLabel}>Alertas</Text>
          </View>
          
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {dailyReport?.summary?.messagesAnalyzed || 0}
            </Text>
            <Text style={styles.statLabel}>Mensagens</Text>
          </View>
        </View>
      </View>

      {/* Top Apps */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📱 Apps mais usados</Text>
        
        {dailyReport?.topApps?.map((app: any, index: number) => (
          <View key={index} style={styles.appRow}>
            <View style={styles.appInfo}>
              <Text style={styles.appName}>{app.app_name}</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill,
                    { 
                      width: `${Math.min(100, (app.usage_minutes / (dailyReport?.summary?.totalScreenTimeMinutes || 1)) * 100)}%` 
                    }
                  ]} 
                />
              </View>
            </View>
            <Text style={styles.appTime}>
              {Math.floor(app.usage_minutes / 60)}h {app.usage_minutes % 60}m
            </Text>
          </View>
        ))}

        {(!dailyReport?.topApps || dailyReport.topApps.length === 0) && (
          <Text style={styles.emptyText}>Nenhum dado disponível</Text>
        )}
      </View>

      {/* Risk Distribution */}
      {stats?.riskDistribution && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 Análise de Risco ({stats.period})</Text>
          
          <View style={styles.riskGrid}>
            {stats.riskDistribution.map((item: any) => (
              <View key={item.risk_level} style={styles.riskItem}>
                <Text style={styles.riskCount}>{item.count}</Text>
                <Text style={styles.riskLabel}>
                  {item.risk_level === 'critical' ? '🔴 Crítico' :
                   item.risk_level === 'high' ? '🟠 Alto' :
                   item.risk_level === 'medium' ? '🟡 Médio' :
                   item.risk_level === 'low' ? '🟢 Baixo' : '⚪ Normal'}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Top Contacts */}
      {stats?.topContacts && stats.topContacts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👥 Contatos frequentes</Text>
          
          {stats.topContacts.slice(0, 5).map((contact: any, index: number) => (
            <View key={index} style={styles.contactRow}>
              <View style={styles.contactAvatar}>
                <Text style={styles.contactAvatarText}>
                  {contact.sender.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{contact.sender}</Text>
                <Text style={styles.contactApp}>{contact.app_name}</Text>
              </View>
              <View style={styles.contactStats}>
                <Text style={styles.contactMessages}>{contact.message_count} msgs</Text>
                {contact.risky_count > 0 && (
                  <Text style={styles.contactRisky}>⚠️ {contact.risky_count}</Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#1976D2',
    padding: 24,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  childName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 12,
  },
  section: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  appInfo: {
    flex: 1,
  },
  appName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    width: '80%',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1976D2',
    borderRadius: 2,
  },
  appTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    fontStyle: 'italic',
  },
  riskGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  riskItem: {
    alignItems: 'center',
    padding: 12,
  },
  riskCount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  riskLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  contactAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1976D2',
  },
  contactInfo: {
    flex: 1,
    marginLeft: 12,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  contactApp: {
    fontSize: 12,
    color: '#888',
  },
  contactStats: {
    alignItems: 'flex-end',
  },
  contactMessages: {
    fontSize: 12,
    color: '#666',
  },
  contactRisky: {
    fontSize: 12,
    color: '#F44336',
    marginTop: 2,
  },
});
