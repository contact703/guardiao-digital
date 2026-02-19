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
  TextInput,
  Modal,
} from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';

interface Location {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  battery: number;
  timestamp: string;
}

interface Geofence {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  type: 'safe' | 'danger';
}

export default function LocationScreen({ route }: any) {
  const { child } = route.params;
  
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddGeofence, setShowAddGeofence] = useState(false);
  const [newGeofenceName, setNewGeofenceName] = useState('');
  const [newGeofenceType, setNewGeofenceType] = useState<'safe' | 'danger'>('safe');
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [locResponse, fenceResponse] = await Promise.all([
        api.get(`/location/current/${child.deviceId}`),
        api.get(`/location/geofences/${child.deviceId}`)
      ]);
      
      setCurrentLocation(locResponse.data);
      setGeofences(fenceResponse.data);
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

  const handleAddGeofence = async () => {
    if (!selectedLocation || !newGeofenceName.trim()) {
      Alert.alert('Erro', 'Selecione um local no mapa e digite um nome');
      return;
    }

    try {
      await api.post('/location/geofence', {
        deviceId: child.deviceId,
        name: newGeofenceName,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
        radius: 100,
        type: newGeofenceType
      });

      setShowAddGeofence(false);
      setNewGeofenceName('');
      setSelectedLocation(null);
      loadData();
      Alert.alert('Sucesso', 'Geofence criado!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível criar o geofence');
    }
  };

  const handleDeleteGeofence = (id: string, name: string) => {
    Alert.alert(
      'Remover Geofence',
      `Deseja remover "${name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Remover', 
          style: 'destructive',
          onPress: async () => {
            await api.delete(`/location/geofence/${id}`);
            loadData();
          }
        }
      ]
    );
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('pt-BR');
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
      {/* Mapa */}
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: currentLocation?.latitude || -23.5505,
          longitude: currentLocation?.longitude || -46.6333,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        onLongPress={(e) => {
          setSelectedLocation({
            lat: e.nativeEvent.coordinate.latitude,
            lng: e.nativeEvent.coordinate.longitude
          });
        }}
      >
        {/* Localização atual */}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude
            }}
            title={child.name}
            description={`Atualizado: ${formatTime(currentLocation.timestamp)}`}
          >
            <View style={styles.markerContainer}>
              <Ionicons name="person" size={24} color="#fff" />
            </View>
          </Marker>
        )}

        {/* Geofences */}
        {geofences.map(fence => (
          <React.Fragment key={fence.id}>
            <Circle
              center={{ latitude: fence.latitude, longitude: fence.longitude }}
              radius={fence.radius}
              fillColor={fence.type === 'safe' ? 'rgba(76,175,80,0.2)' : 'rgba(244,67,54,0.2)'}
              strokeColor={fence.type === 'safe' ? '#4CAF50' : '#f44336'}
              strokeWidth={2}
            />
            <Marker
              coordinate={{ latitude: fence.latitude, longitude: fence.longitude }}
              title={fence.name}
              description={fence.type === 'safe' ? 'Zona Segura' : 'Zona de Risco'}
              onCalloutPress={() => handleDeleteGeofence(fence.id, fence.name)}
            />
          </React.Fragment>
        ))}

        {/* Local selecionado para novo geofence */}
        {selectedLocation && (
          <Marker
            coordinate={{ latitude: selectedLocation.lat, longitude: selectedLocation.lng }}
            pinColor="orange"
          />
        )}
      </MapView>

      {/* Info Card */}
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="battery-half" size={20} color="#4CAF50" />
          <Text style={styles.infoText}>
            Bateria: {currentLocation?.battery || '--'}%
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="time" size={20} color="#4CAF50" />
          <Text style={styles.infoText}>
            {currentLocation ? formatTime(currentLocation.timestamp) : 'Sem dados'}
          </Text>
        </View>
      </View>

      {/* Botões */}
      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.button} onPress={onRefresh}>
          <Ionicons name="refresh" size={20} color="#fff" />
          <Text style={styles.buttonText}>Atualizar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.buttonSecondary]} 
          onPress={() => setShowAddGeofence(true)}
        >
          <Ionicons name="add-circle" size={20} color="#4CAF50" />
          <Text style={[styles.buttonText, { color: '#4CAF50' }]}>Novo Geofence</Text>
        </TouchableOpacity>
      </View>

      {/* Modal Adicionar Geofence */}
      <Modal visible={showAddGeofence} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Novo Geofence</Text>
            
            <Text style={styles.modalLabel}>Nome:</Text>
            <TextInput
              style={styles.input}
              value={newGeofenceName}
              onChangeText={setNewGeofenceName}
              placeholder="Ex: Casa, Escola..."
              placeholderTextColor="#666"
            />

            <Text style={styles.modalLabel}>Tipo:</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeButton, newGeofenceType === 'safe' && styles.typeButtonActive]}
                onPress={() => setNewGeofenceType('safe')}
              >
                <Text style={styles.typeButtonText}>🟢 Zona Segura</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, newGeofenceType === 'danger' && styles.typeButtonDanger]}
                onPress={() => setNewGeofenceType('danger')}
              >
                <Text style={styles.typeButtonText}>🔴 Zona de Risco</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalHint}>
              {selectedLocation 
                ? '✓ Local selecionado no mapa' 
                : 'Pressione e segure no mapa para selecionar o local'}
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButtonCancel}
                onPress={() => {
                  setShowAddGeofence(false);
                  setSelectedLocation(null);
                }}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalButtonSave}
                onPress={handleAddGeofence}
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
  map: {
    flex: 1,
  },
  markerContainer: {
    backgroundColor: '#4CAF50',
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
  },
  infoCard: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(26,26,46,0.9)',
    borderRadius: 12,
    padding: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  infoText: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#1a1a2e',
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 8,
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
    marginBottom: 16,
  },
  modalLabel: {
    color: '#aaa',
    fontSize: 14,
    marginTop: 12,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#2a2a4e',
    color: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#2a2a4e',
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: 'rgba(76,175,80,0.3)',
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  typeButtonDanger: {
    backgroundColor: 'rgba(244,67,54,0.3)',
    borderWidth: 1,
    borderColor: '#f44336',
  },
  typeButtonText: {
    color: '#fff',
  },
  modalHint: {
    color: '#888',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 24,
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
