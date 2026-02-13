const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/connection');
const { verifyToken, verifyDeviceToken, generateDeviceToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/device/register - Registrar novo dispositivo (chamado do app filho)
router.post('/register', verifyToken, async (req, res) => {
  try {
    const { childId, deviceId, deviceName, deviceModel, androidVersion, appVersion } = req.body;

    // Verificar se o usuário tem acesso à criança
    const accessCheck = await db.query(
      `SELECT c.id FROM children c
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE c.id = $1 AND fm.user_id = $2`,
      [childId, req.user.id]
    );

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: true, message: 'Acesso negado' });
    }

    // Verificar se dispositivo já existe
    const existingDevice = await db.query(
      'SELECT id FROM devices WHERE device_id = $1',
      [deviceId]
    );

    let device;
    if (existingDevice.rows.length > 0) {
      // Atualizar dispositivo existente
      await db.query(
        `UPDATE devices SET 
         child_id = $1, device_name = $2, device_model = $3, 
         android_version = $4, app_version = $5, last_seen_at = NOW(), is_active = true
         WHERE device_id = $6`,
        [childId, deviceName, deviceModel, androidVersion, appVersion, deviceId]
      );
      device = existingDevice.rows[0];
    } else {
      // Criar novo dispositivo
      const newId = uuidv4();
      await db.query(
        `INSERT INTO devices (id, child_id, device_id, device_name, device_model, android_version, app_version, last_seen_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [newId, childId, deviceId, deviceName, deviceModel, androidVersion, appVersion]
      );
      
      // Criar configurações padrão
      await db.query(
        `INSERT INTO device_settings (device_id) VALUES ($1)`,
        [newId]
      );
      
      device = { id: newId, device_id: deviceId, child_id: childId };
    }

    // Gerar token do dispositivo
    const deviceToken = generateDeviceToken(device);

    res.json({
      success: true,
      message: 'Dispositivo registrado com sucesso',
      deviceToken,
      deviceId: device.id
    });

  } catch (error) {
    console.error('Register device error:', error);
    res.status(500).json({ error: true, message: 'Erro ao registrar dispositivo' });
  }
});

// GET /api/device/settings - Obter configurações (app filho)
router.get('/settings', verifyDeviceToken, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM device_settings WHERE device_id = $1',
      [req.device.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: true, message: 'Configurações não encontradas' });
    }

    res.json({ success: true, data: result.rows[0] });

  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: true, message: 'Erro ao buscar configurações' });
  }
});

// PUT /api/device/:id/settings - Atualizar configurações (app pai)
router.put('/:id/settings', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const settings = req.body;

    // Verificar acesso
    const accessCheck = await db.query(
      `SELECT d.id FROM devices d
       JOIN children c ON c.id = d.child_id
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE d.id = $1 AND fm.user_id = $2`,
      [id, req.user.id]
    );

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: true, message: 'Acesso negado' });
    }

    const allowedFields = [
      'screen_time_limit_minutes', 'bedtime_start', 'bedtime_end',
      'blocked_apps', 'blocked_websites', 'location_tracking_enabled',
      'notification_monitoring_enabled', 'web_filter_enabled', 'web_filter_level'
    ];

    const updates = [];
    const values = [];
    let paramIndex = 1;

    for (const field of allowedFields) {
      if (settings[field] !== undefined) {
        updates.push(`${field} = $${paramIndex++}`);
        values.push(settings[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: true, message: 'Nenhuma configuração para atualizar' });
    }

    values.push(id);
    await db.query(
      `UPDATE device_settings SET ${updates.join(', ')}, updated_at = NOW() 
       WHERE device_id = $${paramIndex}`,
      values
    );

    res.json({ success: true, message: 'Configurações atualizadas' });

  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: true, message: 'Erro ao atualizar configurações' });
  }
});

// POST /api/device/heartbeat - Heartbeat do dispositivo
router.post('/heartbeat', verifyDeviceToken, async (req, res) => {
  try {
    const { batteryLevel, isCharging, location } = req.body;

    // Atualizar last_seen
    await db.query(
      'UPDATE devices SET last_seen_at = NOW() WHERE id = $1',
      [req.device.id]
    );

    // Salvar localização se fornecida
    if (location && location.latitude && location.longitude) {
      await db.query(
        `INSERT INTO location_history (device_id, latitude, longitude, accuracy, recorded_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [req.device.id, location.latitude, location.longitude, location.accuracy]
      );
    }

    // Retornar configurações atualizadas
    const settings = await db.query(
      'SELECT * FROM device_settings WHERE device_id = $1',
      [req.device.id]
    );

    res.json({
      success: true,
      settings: settings.rows[0] || {},
      serverTime: new Date().toISOString()
    });

  } catch (error) {
    console.error('Heartbeat error:', error);
    res.status(500).json({ error: true, message: 'Erro no heartbeat' });
  }
});

// POST /api/device/app-usage - Enviar dados de uso de apps
router.post('/app-usage', verifyDeviceToken, async (req, res) => {
  try {
    const { date, apps } = req.body;

    for (const app of apps) {
      await db.query(
        `INSERT INTO app_usage (device_id, date, app_package, app_name, usage_minutes, open_count)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (device_id, date, app_package) 
         DO UPDATE SET usage_minutes = $5, open_count = $6`,
        [req.device.id, date, app.package, app.name, app.usageMinutes, app.openCount]
      );
    }

    res.json({ success: true, processed: apps.length });

  } catch (error) {
    console.error('App usage error:', error);
    res.status(500).json({ error: true, message: 'Erro ao salvar uso de apps' });
  }
});

module.exports = router;
