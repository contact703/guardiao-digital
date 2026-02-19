const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Armazenamento em memória (em produção, usar PostgreSQL)
let locations = [];
let geofences = [];

// POST /api/location/update - App filho envia localização
router.post('/update', async (req, res) => {
  try {
    const { deviceId, latitude, longitude, accuracy, battery, timestamp } = req.body;
    
    const locationData = {
      id: Date.now().toString(),
      deviceId,
      latitude,
      longitude,
      accuracy,
      battery,
      timestamp: timestamp || new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    
    locations.push(locationData);
    
    // Manter apenas últimas 1000 localizações por dispositivo
    locations = locations.filter(l => l.deviceId === deviceId).slice(-1000);
    
    // Verificar geofences
    const alerts = checkGeofences(deviceId, latitude, longitude);
    
    res.json({ 
      success: true, 
      locationId: locationData.id,
      geofenceAlerts: alerts
    });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/location/current/:deviceId - Última localização
router.get('/current/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    
    const deviceLocations = locations.filter(l => l.deviceId === deviceId);
    const lastLocation = deviceLocations[deviceLocations.length - 1];
    
    if (!lastLocation) {
      return res.status(404).json({ error: true, message: 'Localização não encontrada' });
    }
    
    res.json(lastLocation);
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/location/history/:deviceId - Histórico de localizações
router.get('/history/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { hours = 24 } = req.query;
    
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const history = locations
      .filter(l => l.deviceId === deviceId && new Date(l.timestamp) > cutoff)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    res.json({
      deviceId,
      count: history.length,
      locations: history
    });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// POST /api/location/geofence - Criar geofence
router.post('/geofence', authenticateToken, async (req, res) => {
  try {
    const { deviceId, name, latitude, longitude, radius, type } = req.body;
    // type: 'safe' (alerta ao sair) ou 'danger' (alerta ao entrar)
    
    const geofence = {
      id: Date.now().toString(),
      deviceId,
      name,
      latitude,
      longitude,
      radius: radius || 100, // metros
      type: type || 'safe',
      active: true,
      createdAt: new Date().toISOString()
    };
    
    geofences.push(geofence);
    
    res.json({ success: true, geofence });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/location/geofences/:deviceId - Listar geofences
router.get('/geofences/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const deviceGeofences = geofences.filter(g => g.deviceId === deviceId && g.active);
    res.json(deviceGeofences);
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// DELETE /api/location/geofence/:id - Remover geofence
router.delete('/geofence/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const index = geofences.findIndex(g => g.id === id);
    
    if (index === -1) {
      return res.status(404).json({ error: true, message: 'Geofence não encontrado' });
    }
    
    geofences[index].active = false;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Função auxiliar para verificar geofences
function checkGeofences(deviceId, lat, lng) {
  const alerts = [];
  const deviceGeofences = geofences.filter(g => g.deviceId === deviceId && g.active);
  
  for (const fence of deviceGeofences) {
    const distance = calculateDistance(lat, lng, fence.latitude, fence.longitude);
    const isInside = distance <= fence.radius;
    
    if (fence.type === 'safe' && !isInside) {
      alerts.push({
        type: 'geofence_exit',
        geofenceId: fence.id,
        geofenceName: fence.name,
        message: `Saiu da zona segura: ${fence.name}`,
        level: 'high'
      });
    } else if (fence.type === 'danger' && isInside) {
      alerts.push({
        type: 'geofence_enter',
        geofenceId: fence.id,
        geofenceName: fence.name,
        message: `Entrou em zona de risco: ${fence.name}`,
        level: 'critical'
      });
    }
  }
  
  return alerts;
}

// Calcular distância em metros (fórmula Haversine)
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Raio da Terra em metros
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

module.exports = router;
