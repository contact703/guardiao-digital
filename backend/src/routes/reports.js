const express = require('express');
const db = require('../database/connection');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/reports/daily - Relatório diário
router.get('/daily', verifyToken, async (req, res) => {
  try {
    const { childId, date } = req.query;
    const reportDate = date || new Date().toISOString().split('T')[0];

    // Verificar acesso
    const accessCheck = await db.query(
      `SELECT c.id, c.name FROM children c
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE c.id = $1 AND fm.user_id = $2`,
      [childId, req.user.id]
    );

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: true, message: 'Acesso negado' });
    }

    const child = accessCheck.rows[0];

    // Tempo de tela por app
    const screenTime = await db.query(
      `SELECT app_name, app_package, usage_minutes, open_count
       FROM app_usage au
       JOIN devices d ON d.id = au.device_id
       WHERE d.child_id = $1 AND au.date = $2
       ORDER BY usage_minutes DESC`,
      [childId, reportDate]
    );

    // Total de tempo de tela
    const totalScreenTime = screenTime.rows.reduce((sum, app) => sum + app.usage_minutes, 0);

    // Alertas do dia
    const alerts = await db.query(
      `SELECT severity, COUNT(*) as count
       FROM alerts
       WHERE child_id = $1 AND DATE(created_at) = $2
       GROUP BY severity`,
      [childId, reportDate]
    );

    // Mensagens analisadas
    const messages = await db.query(
      `SELECT risk_level, COUNT(*) as count
       FROM captured_notifications cn
       JOIN devices d ON d.id = cn.device_id
       WHERE d.child_id = $1 AND DATE(cn.received_at) = $2 AND cn.analyzed = true
       GROUP BY risk_level`,
      [childId, reportDate]
    );

    // Apps mais usados (top 5)
    const topApps = screenTime.rows.slice(0, 5);

    // Horário de maior atividade
    const activityByHour = await db.query(
      `SELECT EXTRACT(HOUR FROM received_at) as hour, COUNT(*) as count
       FROM captured_notifications cn
       JOIN devices d ON d.id = cn.device_id
       WHERE d.child_id = $1 AND DATE(cn.received_at) = $2
       GROUP BY EXTRACT(HOUR FROM received_at)
       ORDER BY hour`,
      [childId, reportDate]
    );

    res.json({
      success: true,
      data: {
        child: child.name,
        date: reportDate,
        summary: {
          totalScreenTimeMinutes: totalScreenTime,
          totalScreenTimeFormatted: `${Math.floor(totalScreenTime / 60)}h ${totalScreenTime % 60}m`,
          alertsCount: alerts.rows.reduce((sum, a) => sum + parseInt(a.count), 0),
          messagesAnalyzed: messages.rows.reduce((sum, m) => sum + parseInt(m.count), 0)
        },
        screenTime: {
          total: totalScreenTime,
          byApp: screenTime.rows
        },
        topApps,
        alerts: alerts.rows,
        messagesByRisk: messages.rows,
        activityByHour: activityByHour.rows
      }
    });

  } catch (error) {
    console.error('Daily report error:', error);
    res.status(500).json({ error: true, message: 'Erro ao gerar relatório' });
  }
});

// GET /api/reports/weekly - Relatório semanal
router.get('/weekly', verifyToken, async (req, res) => {
  try {
    const { childId } = req.query;

    // Verificar acesso
    const accessCheck = await db.query(
      `SELECT c.id, c.name FROM children c
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE c.id = $1 AND fm.user_id = $2`,
      [childId, req.user.id]
    );

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: true, message: 'Acesso negado' });
    }

    const child = accessCheck.rows[0];

    // Tempo de tela por dia (últimos 7 dias)
    const screenTimeByDay = await db.query(
      `SELECT au.date, SUM(au.usage_minutes) as total_minutes
       FROM app_usage au
       JOIN devices d ON d.id = au.device_id
       WHERE d.child_id = $1 AND au.date >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY au.date
       ORDER BY au.date`,
      [childId]
    );

    // Alertas por dia
    const alertsByDay = await db.query(
      `SELECT DATE(created_at) as date, severity, COUNT(*) as count
       FROM alerts
       WHERE child_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY DATE(created_at), severity
       ORDER BY date`,
      [childId]
    );

    // Apps mais usados na semana
    const topAppsWeek = await db.query(
      `SELECT app_name, app_package, SUM(usage_minutes) as total_minutes
       FROM app_usage au
       JOIN devices d ON d.id = au.device_id
       WHERE d.child_id = $1 AND au.date >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY app_name, app_package
       ORDER BY total_minutes DESC
       LIMIT 10`,
      [childId]
    );

    // Contatos mais frequentes
    const topContacts = await db.query(
      `SELECT sender, app_name, COUNT(*) as message_count,
              COUNT(*) FILTER (WHERE risk_level IN ('critical', 'high')) as risky_count
       FROM captured_notifications cn
       JOIN devices d ON d.id = cn.device_id
       WHERE d.child_id = $1 
         AND cn.received_at >= CURRENT_DATE - INTERVAL '7 days'
         AND cn.sender IS NOT NULL
       GROUP BY sender, app_name
       ORDER BY message_count DESC
       LIMIT 15`,
      [childId]
    );

    // Média de tempo de tela
    const avgScreenTime = screenTimeByDay.rows.length > 0
      ? Math.round(screenTimeByDay.rows.reduce((sum, d) => sum + parseInt(d.total_minutes), 0) / screenTimeByDay.rows.length)
      : 0;

    res.json({
      success: true,
      data: {
        child: child.name,
        period: 'Últimos 7 dias',
        summary: {
          avgScreenTimeMinutes: avgScreenTime,
          avgScreenTimeFormatted: `${Math.floor(avgScreenTime / 60)}h ${avgScreenTime % 60}m`,
          totalAlerts: alertsByDay.rows.reduce((sum, a) => sum + parseInt(a.count), 0)
        },
        screenTimeByDay: screenTimeByDay.rows,
        alertsByDay: alertsByDay.rows,
        topApps: topAppsWeek.rows,
        topContacts: topContacts.rows
      }
    });

  } catch (error) {
    console.error('Weekly report error:', error);
    res.status(500).json({ error: true, message: 'Erro ao gerar relatório' });
  }
});

module.exports = router;
