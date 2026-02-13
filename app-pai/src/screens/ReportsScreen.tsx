import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAuth } from '../services/AuthContext';

export default function ReportsScreen({ navigation }: any) {
  const { children } = useAuth();
  const [selectedChild, setSelectedChild] = useState(children[0]?.id);

  return (
    <ScrollView style={styles.container}>
      {/* Child Selector */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.childSelector}
      >
        {children.map((child) => (
          <TouchableOpacity
            key={child.id}
            style={[
              styles.childChip,
              selectedChild === child.id && styles.childChipActive
            ]}
            onPress={() => setSelectedChild(child.id)}
          >
            <Text style={[
              styles.childChipText,
              selectedChild === child.id && styles.childChipTextActive
            ]}>
              {child.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Report Cards */}
      <TouchableOpacity 
        style={styles.reportCard}
        onPress={() => selectedChild && navigation.navigate('ChildDetail', { 
          childId: selectedChild,
          childName: children.find(c => c.id === selectedChild)?.name
        })}
      >
        <Text style={styles.reportIcon}>📊</Text>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>Relatório Diário</Text>
          <Text style={styles.reportDescription}>
            Tempo de tela, apps usados e alertas de hoje
          </Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.reportCard}>
        <Text style={styles.reportIcon}>📈</Text>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>Relatório Semanal</Text>
          <Text style={styles.reportDescription}>
            Tendências e comparativo dos últimos 7 dias
          </Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.reportCard}>
        <Text style={styles.reportIcon}>💬</Text>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>Contatos & Conversas</Text>
          <Text style={styles.reportDescription}>
            Análise de interações e contatos frequentes
          </Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.reportCard}>
        <Text style={styles.reportIcon}>📍</Text>
        <View style={styles.reportInfo}>
          <Text style={styles.reportTitle}>Localização</Text>
          <Text style={styles.reportDescription}>
            Histórico de lugares visitados
          </Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      {children.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            Adicione filhos para ver relatórios
          </Text>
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
  childSelector: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  childChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    marginRight: 8,
  },
  childChipActive: {
    backgroundColor: '#1976D2',
  },
  childChipText: {
    color: '#666',
    fontWeight: '500',
  },
  childChipTextActive: {
    color: '#fff',
  },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    padding: 20,
    borderRadius: 12,
  },
  reportIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  reportInfo: {
    flex: 1,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  reportDescription: {
    fontSize: 13,
    color: '#888',
    marginTop: 4,
  },
  arrow: {
    fontSize: 24,
    color: '#ccc',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    fontSize: 14,
  },
});
