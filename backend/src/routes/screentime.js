const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Armazenamento em memória (em produção, usar PostgreSQL)
let usageData = [];
let appLimits = [];
let blockedApps = [];

// POST /api/screentime/sync - App filho envia dados de uso
router.post('/sync', async (req, res) => {
  try {
    const { deviceId, apps, date } = req.body;
    // apps = [{ packageName, appName, usageMs, openCount, lastUsed }]
    
    const syncData = {
      id: Date.now().toString(),
      deviceId,
      date: date || new Date().toISOString().split('T')[0],
      apps,
      syncedAt: new Date().toISOString()
    };
    
    // Atualizar ou adicionar dados do dia
    const existingIndex = usageData.findIndex(
      u => u.deviceId === deviceId && u.date === syncData.date
    );
    
    if (existingIndex >= 0) {
      usageData[existingIndex] = syncData;
    } else {
      usageData.push(syncData);
    }
    
    // Verificar limites e bloqueios
    const violations = checkLimits(deviceId, apps);
    const blocked = getBlockedApps(deviceId);
    
    res.json({ 
      success: true, 
      violations,
      blockedApps: blocked
    });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/screentime/today/:deviceId - Uso de hoje
router.get('/today/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const today = new Date().toISOString().split('T')[0];
    
    const todayData = usageData.find(u => u.deviceId === deviceId && u.date === today);
    
    if (!todayData) {
      return res.json({ deviceId, date: today, apps: [], totalMs: 0 });
    }
    
    const totalMs = todayData.apps.reduce((sum, app) => sum + app.usageMs, 0);
    const sortedApps = [...todayData.apps].sort((a, b) => b.usageMs - a.usageMs);
    
    res.json({
      deviceId,
      date: today,
      apps: sortedApps,
      totalMs,
      totalFormatted: formatDuration(totalMs)
    });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/screentime/week/:deviceId - Uso da semana
router.get('/week/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    
    // Últimos 7 dias
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push(date.toISOString().split('T')[0]);
    }
    
    const weekData = days.map(date => {
      const dayData = usageData.find(u => u.deviceId === deviceId && u.date === date);
      const totalMs = dayData ? dayData.apps.reduce((sum, app) => sum + app.usageMs, 0) : 0;
      return { date, totalMs, formatted: formatDuration(totalMs) };
    });
    
    const totalWeekMs = weekData.reduce((sum, day) => sum + day.totalMs, 0);
    const avgDayMs = Math.round(totalWeekMs / 7);
    
    // Top apps da semana
    const appTotals = {};
    for (const date of days) {
      const dayData = usageData.find(u => u.deviceId === deviceId && u.date === date);
      if (dayData) {
        for (const app of dayData.apps) {
          if (!appTotals[app.packageName]) {
            appTotals[app.packageName] = { ...app, usageMs: 0 };
          }
          appTotals[app.packageName].usageMs += app.usageMs;
        }
      }
    }
    
    const topApps = Object.values(appTotals)
      .sort((a, b) => b.usageMs - a.usageMs)
      .slice(0, 10)
      .map(app => ({ ...app, formatted: formatDuration(app.usageMs) }));
    
    res.json({
      deviceId,
      days: weekData,
      totalMs: totalWeekMs,
      totalFormatted: formatDuration(totalWeekMs),
      avgDayMs,
      avgDayFormatted: formatDuration(avgDayMs),
      topApps
    });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// POST /api/screentime/limit - Definir limite de tempo por app
router.post('/limit', authenticateToken, async (req, res) => {
  try {
    const { deviceId, packageName, appName, dailyLimitMs } = req.body;
    
    const limit = {
      id: Date.now().toString(),
      deviceId,
      packageName,
      appName,
      dailyLimitMs,
      active: true,
      createdAt: new Date().toISOString()
    };
    
    // Remover limite anterior do mesmo app
    appLimits = appLimits.filter(l => !(l.deviceId === deviceId && l.packageName === packageName));
    appLimits.push(limit);
    
    res.json({ success: true, limit });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/screentime/limits/:deviceId - Listar limites
router.get('/limits/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const limits = appLimits.filter(l => l.deviceId === deviceId && l.active);
    res.json(limits);
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// POST /api/screentime/block - Bloquear app
router.post('/block', authenticateToken, async (req, res) => {
  try {
    const { deviceId, packageName, appName, reason, schedule } = req.body;
    // schedule: { always: true } ou { days: [0,1,2,3,4], startHour: 8, endHour: 18 }
    
    const block = {
      id: Date.now().toString(),
      deviceId,
      packageName,
      appName,
      reason: reason || 'Bloqueado pelos pais',
      schedule: schedule || { always: true },
      active: true,
      createdAt: new Date().toISOString()
    };
    
    // Remover bloqueio anterior do mesmo app
    blockedApps = blockedApps.filter(b => !(b.deviceId === deviceId && b.packageName === packageName));
    blockedApps.push(block);
    
    res.json({ success: true, block });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// DELETE /api/screentime/block/:deviceId/:packageName - Desbloquear app
router.delete('/block/:deviceId/:packageName', authenticateToken, async (req, res) => {
  try {
    const { deviceId, packageName } = req.params;
    
    const index = blockedApps.findIndex(
      b => b.deviceId === deviceId && b.packageName === packageName
    );
    
    if (index >= 0) {
      blockedApps[index].active = false;
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET /api/screentime/blocked/:deviceId - Listar apps bloqueados
router.get('/blocked/:deviceId', authenticateToken, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const blocked = blockedApps.filter(b => b.deviceId === deviceId && b.active);
    res.json(blocked);
  } catch (error) {
    res.status(500).json({ error: true, message: error.message });
  }
});

// Verificar limites excedidos
function checkLimits(deviceId, apps) {
  const violations = [];
  const limits = appLimits.filter(l => l.deviceId === deviceId && l.active);
  
  for (const limit of limits) {
    const appUsage = apps.find(a => a.packageName === limit.packageName);
    if (appUsage && appUsage.usageMs > limit.dailyLimitMs) {
      violations.push({
        packageName: limit.packageName,
        appName: limit.appName,
        usageMs: appUsage.usageMs,
        limitMs: limit.dailyLimitMs,
        exceededBy: appUsage.usageMs - limit.dailyLimitMs
      });
    }
  }
  
  return violations;
}

// Obter lista de apps bloqueados ativos
function getBlockedApps(deviceId) {
  const now = new Date();
  const currentDay = now.getDay();
  const currentHour = now.getHours();
  
  return blockedApps
    .filter(b => {
      if (!b.active || b.deviceId !== deviceId) return false;
      
      if (b.schedule.always) return true;
      
      // Verificar agendamento
      const { days, startHour, endHour } = b.schedule;
      if (!days.includes(currentDay)) return false;
      if (currentHour < startHour || currentHour >= endHour) return false;
      
      return true;
    })
    .map(b => b.packageName);
}

// Formatar duração
function formatDuration(ms) {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  
  if (hours > 0) {
    return `${hours}h ${minutes}min`;
  }
  return `${minutes}min`;
}

module.exports = router;
