import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../services/AuthContext';

export default function LinkDeviceScreen({ route }: any) {
  const { childId } = route.params;
  const { children } = useAuth();
  const [linkCode, setLinkCode] = useState('');
  const [loading, setLoading] = useState(true);

  const child = children.find(c => c.id === childId);

  useEffect(() => {
    generateLinkCode();
  }, []);

  const generateLinkCode = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        // Criar código: childId:token em base64
        const code = btoa(`${childId}:${token}`);
        setLinkCode(code);
      }
    } catch (error) {
      console.error('Error generating link code:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Use este código para vincular o celular de ${child?.name} ao Guardião Digital:\n\n${linkCode}\n\nBaixe o app: https://play.google.com/store/apps/details?id=com.guardiao.filho`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1976D2" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.icon}>📱</Text>
        <Text style={styles.title}>Vincular dispositivo</Text>
        <Text style={styles.subtitle}>
          Para conectar o celular de {child?.name}:
        </Text>

        <View style={styles.steps}>
          <View style={styles.step}>
            <Text style={styles.stepNumber}>1</Text>
            <Text style={styles.stepText}>
              Instale o app "Guardião Digital" no celular do seu filho
            </Text>
          </View>
          
          <View style={styles.step}>
            <Text style={styles.stepNumber}>2</Text>
            <Text style={styles.stepText}>
              Abra o app e toque em "Conectar"
            </Text>
          </View>
          
          <View style={styles.step}>
            <Text style={styles.stepNumber}>3</Text>
            <Text style={styles.stepText}>
              Digite o código abaixo no celular dele
            </Text>
          </View>
        </View>

        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Código de vinculação:</Text>
          <Text style={styles.code} selectable>
            {linkCode.substring(0, 20)}...
          </Text>
        </View>

        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Text style={styles.shareButtonText}>📤 Compartilhar código</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          O código expira em 24 horas por segurança
        </Text>
      </View>

      <View style={styles.helpCard}>
        <Text style={styles.helpTitle}>💡 Dica</Text>
        <Text style={styles.helpText}>
          Após vincular, ative as permissões necessárias no celular do seu filho 
          para que o monitoramento funcione corretamente.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  icon: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  steps: {
    alignSelf: 'stretch',
    marginBottom: 24,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1976D2',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: 'bold',
    marginRight: 12,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  codeContainer: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    alignSelf: 'stretch',
    alignItems: 'center',
    marginBottom: 16,
  },
  codeLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  code: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#1976D2',
    fontWeight: '600',
  },
  shareButton: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },
  helpCard: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F57C00',
    marginBottom: 8,
  },
  helpText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
  },
});
