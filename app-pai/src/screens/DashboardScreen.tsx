import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../services/AuthContext';
import { alertsApi, reportsApi } from '../services/api';

interface ChildCard {
  id: string;
  name: string;
  deviceName?: string;
  lastSeenAt?: string;
  unreadAlerts: number;
  screenTime?: string;
  status: 'online' | 'offline' | 'no_device';
}

export default function DashboardScreen({ navigation }: any) {
  const { user, children, refreshData } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [childCards, setChildCards] = useState<ChildCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [children]);

  const loadData = async () => {
    setLoading(true);
    try {
      const cards = await Promise.all(
        children.map(async (child) => {
          let screenTime = '--';
          
          try {
            if (child.deviceId) {
              const report = await reportsApi.getDaily(child.id);
              if (report.success) {
                screenTime = report.data.summary.totalScreenTimeFormatted;
              }
            }
          } catch (e) {
            // ignore
          }

          // Calcular status baseado em lastSeenAt
          let status: 'online' | 'offline' | 'no_device' = 'no_device';
          if (child.deviceId) {
            if (child.lastSeenAt) {
              const lastSeen = new Date(child.lastSeenAt);
              const now = new Date();
              const diffMinutes = (now.getTime() - lastSeen.getTime()) / 1000 / 60;
              status = diffMinutes < 10 ? 'online' : 'offline';
            } else {
              status = 'offline';
            }
          }

          return {
            id: child.id,
            name: child.name,
            deviceName: child.deviceName,
            lastSeenAt: child.lastSeenAt,
            unreadAlerts: child.unreadAlerts || 0,
            screenTime,
            status,
          };
        })
      );

      setChildCards(cards);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    await loadData();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return '#4CAF50';
      case 'offline': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online': return '🟢 Online';
      case 'offline': return '🟠 Offline';
      default: return '⚪ Sem dispositivo';
    }
  };

  if (loading && children.length === 0) {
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
        <Text style={styles.greeting}>Olá, {user?.name?.split(' ')[0]} 👋</Text>
        <Text style={styles.date}>
          {new Date().toLocaleDateString('pt-BR', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long' 
          })}
        </Text>
      </View>

      {/* Children Cards */}
      {childCards.length > 0 ? (
        childCards.map((child) => (
          <TouchableOpacity
            key={child.id}
            style={styles.childCard}
            onPress={() => navigation.navigate('ChildDetail', { childId: child.id, childName: child.name })}
          >
            <View style={styles.cardHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {child.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.childName}>{child.name}</Text>
                <Text style={styles.deviceName}>
                  {child.deviceName || 'Nenhum dispositivo vinculado'}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(child.status) }]}>
                <Text style={styles.statusText}>{getStatusText(child.status)}</Text>
              </View>
            </View>

            <View style={styles.cardStats}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{child.screenTime}</Text>
                <Text style={styles.statLabel}>Tempo de tela</Text>
              </View>
              <View style={styles.stat}>
                <Text style={[styles.statValue, child.unreadAlerts > 0 && styles.alertValue]}>
                  {child.unreadAlerts}
                </Text>
                <Text style={styles.statLabel}>Alertas</Text>
              </View>
            </View>

            {child.status === 'no_device' && (
              <TouchableOpacity
                style={styles.linkDeviceButton}
                onPress={() => navigation.navigate('LinkDevice', { childId: child.id })}
              >
                <Text style={styles.linkDeviceText}>📱 Vincular dispositivo</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        ))
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>👨‍👩‍👧‍👦</Text>
          <Text style={styles.emptyTitle}>Nenhum filho cadastrado</Text>
          <Text style={styles.emptyText}>
            Adicione seus filhos para começar a monitorar
          </Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddChild')}
          >
            <Text style={styles.addButtonText}>+ Adicionar filho</Text>
          </TouchableOpacity>
        </View>
      )}

      {childCards.length > 0 && (
        <TouchableOpacity
          style={styles.addChildButton}
          onPress={() => navigation.navigate('AddChild')}
        >
          <Text style={styles.addChildText}>+ Adicionar outro filho</Text>
        </TouchableOpacity>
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
    padding: 20,
    backgroundColor: '#1976D2',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  date: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
    textTransform: 'capitalize',
  },
  childCard: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 8,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1976D2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  childName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  deviceName: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  cardStats: {
    flexDirection: 'row',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  alertValue: {
    color: '#F44336',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  linkDeviceButton: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    alignItems: 'center',
  },
  linkDeviceText: {
    color: '#1976D2',
    fontWeight: '600',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  addButton: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  addChildButton: {
    margin: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1976D2',
    borderStyle: 'dashed',
    borderRadius: 12,
  },
  addChildText: {
    color: '#1976D2',
    fontWeight: '600',
  },
});
