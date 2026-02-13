const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/connection');
const { verifyDeviceToken, verifyToken } = require('../middleware/auth');
const aiService = require('../services/ai-analysis');
const pushService = require('../services/push-notifications');

const router = express.Router();

// POST /api/notifications/batch - Receber lote de notificações do dispositivo filho
router.post('/batch', verifyDeviceToken, async (req, res) => {
  try {
    const { notifications } = req.body;
    const deviceId = req.device.id;

    if (!Array.isArray(notifications) || notifications.length === 0) {
      return res.status(400).json({ error: true, message: 'Nenhuma notificação enviada' });
    }

    const results = [];
    const alertsToSend = [];

    for (const notif of notifications) {
      const notifId = uuidv4();
      
      // Salvar notificação
      await db.query(
        `INSERT INTO captured_notifications 
         (id, device_id, app_package, app_name, title, content, sender, received_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          notifId,
          deviceId,
          notif.appPackage,
          notif.appName,
          notif.title,
          notif.content,
          notif.sender,
          new Date(notif.receivedAt)
        ]
      );

      // Analisar com IA se for de apps de mensagem
      const messagingApps = [
        'com.whatsapp',
        'com.instagram.android',
        'com.facebook.orca', // Messenger
        'org.telegram.messenger',
        'com.twitter.android',
        'com.snapchat.android',
        'com.tiktok.video'
      ];

      if (messagingApps.includes(notif.appPackage) && notif.content) {
        const analysis = await aiService.analyzeMessage({
          sender: notif.sender,
          content: notif.content,
          app: notif.appName,
          time: notif.receivedAt
        });

        // Atualizar notificação com análise
        await db.query(
          `UPDATE captured_notifications 
           SET analyzed = true, risk_level = $1, risk_categories = $2
           WHERE id = $3`,
          [analysis.riskLevel, analysis.categories, notifId]
        );

        // Se for risco alto ou crítico, criar alerta
        if (['critical', 'high'].includes(analysis.riskLevel)) {
          const alertId = uuidv4();
          
          await db.query(
            `INSERT INTO alerts 
             (id, device_id, child_id, notification_id, alert_type, severity, title, description, data)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              alertId,
              deviceId,
              req.device.childId,
              notifId,
              'suspicious_message',
              analysis.riskLevel,
              analysis.alertTitle,
              analysis.alertDescription,
              JSON.stringify({
                app: notif.appName,
                sender: notif.sender,
                categories: analysis.categories,
                confidence: analysis.confidence
              })
            ]
          );

          alertsToSend.push({
            id: alertId,
            severity: analysis.riskLevel,
            title: analysis.alertTitle,
            description: analysis.alertDescription
          });
        }

        results.push({
          id: notifId,
          analyzed: true,
          riskLevel: analysis.riskLevel
        });
      } else {
        results.push({
          id: notifId,
          analyzed: false,
          riskLevel: 'normal'
        });
      }
    }

    // Enviar push notifications para os pais se houver alertas
    if (alertsToSend.length > 0) {
      await pushService.sendAlertToParents(req.device.childId, alertsToSend);
    }

    // Atualizar last_seen do dispositivo
    await db.query(
      'UPDATE devices SET last_seen_at = NOW() WHERE id = $1',
      [deviceId]
    );

    res.json({
      success: true,
      processed: results.length,
      alerts: alertsToSend.length,
      results
    });

  } catch (error) {
    console.error('Notification batch error:', error);
    res.status(500).json({ error: true, message: 'Erro ao processar notificações' });
  }
});

// GET /api/notifications - Listar notificações (para pais)
router.get('/', verifyToken, async (req, res) => {
  try {
    const { childId, riskLevel, app, startDate, endDate, limit = 50, offset = 0 } = req.query;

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

    let query = `
      SELECT cn.*, d.device_name
      FROM captured_notifications cn
      JOIN devices d ON d.id = cn.device_id
      WHERE d.child_id = $1
    `;
    const params = [childId];
    let paramIndex = 2;

    if (riskLevel) {
      query += ` AND cn.risk_level = $${paramIndex++}`;
      params.push(riskLevel);
    }

    if (app) {
      query += ` AND cn.app_package = $${paramIndex++}`;
      params.push(app);
    }

    if (startDate) {
      query += ` AND cn.received_at >= $${paramIndex++}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND cn.received_at <= $${paramIndex++}`;
      params.push(endDate);
    }

    query += ` ORDER BY cn.received_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await db.query(query, params);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: result.rows.length === parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: true, message: 'Erro ao buscar notificações' });
  }
});

// GET /api/notifications/stats - Estatísticas de notificações
router.get('/stats', verifyToken, async (req, res) => {
  try {
    const { childId, days = 7 } = req.query;

    // Verificar acesso
    const accessCheck = await db.query(
      `SELECT c.id FROM children c
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE c.id = $1 AND fm.user_id = $2`,
      [childId, req.user.id]
    );

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: true, message: 'Acesso negado' });
    }

    // Stats por nível de risco
    const riskStats = await db.query(
      `SELECT risk_level, COUNT(*) as count
       FROM captured_notifications cn
       JOIN devices d ON d.id = cn.device_id
       WHERE d.child_id = $1 
         AND cn.received_at >= NOW() - INTERVAL '${parseInt(days)} days'
         AND cn.analyzed = true
       GROUP BY risk_level`,
      [childId]
    );

    // Stats por app
    const appStats = await db.query(
      `SELECT app_name, app_package, COUNT(*) as count,
              COUNT(*) FILTER (WHERE risk_level IN ('critical', 'high')) as risky_count
       FROM captured_notifications cn
       JOIN devices d ON d.id = cn.device_id
       WHERE d.child_id = $1 
         AND cn.received_at >= NOW() - INTERVAL '${parseInt(days)} days'
       GROUP BY app_name, app_package
       ORDER BY count DESC
       LIMIT 10`,
      [childId]
    );

    // Contatos mais frequentes
    const contactStats = await db.query(
      `SELECT sender, app_name, COUNT(*) as message_count,
              COUNT(*) FILTER (WHERE risk_level IN ('critical', 'high')) as risky_count
       FROM captured_notifications cn
       JOIN devices d ON d.id = cn.device_id
       WHERE d.child_id = $1 
         AND cn.received_at >= NOW() - INTERVAL '${parseInt(days)} days'
         AND cn.sender IS NOT NULL
       GROUP BY sender, app_name
       ORDER BY message_count DESC
       LIMIT 20`,
      [childId]
    );

    res.json({
      success: true,
      data: {
        period: `${days} dias`,
        riskDistribution: riskStats.rows,
        topApps: appStats.rows,
        topContacts: contactStats.rows
      }
    });

  } catch (error) {
    console.error('Notification stats error:', error);
    res.status(500).json({ error: true, message: 'Erro ao buscar estatísticas' });
  }
});

module.exports = router;
