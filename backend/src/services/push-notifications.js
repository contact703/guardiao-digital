/**
 * Serviço de Push Notifications - Firebase Cloud Messaging
 */

const admin = require('firebase-admin');
const db = require('../database/connection');

// Inicializar Firebase Admin (se configurado)
let firebaseInitialized = false;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firebaseInitialized = true;
    console.log('✅ Firebase Admin inicializado');
  } catch (error) {
    console.warn('⚠️ Firebase não configurado:', error.message);
  }
}

// Enviar alerta para os pais
async function sendAlertToParents(childId, alerts) {
  if (!firebaseInitialized) {
    console.log('Firebase não configurado, pulando push notification');
    return;
  }

  try {
    // Buscar tokens FCM dos pais
    const result = await db.query(
      `SELECT u.fcm_token, u.name, c.name as child_name
       FROM users u
       JOIN family_members fm ON fm.user_id = u.id
       JOIN children c ON c.family_id = fm.family_id
       WHERE c.id = $1 AND u.fcm_token IS NOT NULL`,
      [childId]
    );

    if (result.rows.length === 0) {
      console.log('Nenhum token FCM encontrado para os pais');
      return;
    }

    const childName = result.rows[0].child_name;

    // Preparar mensagem baseada na severidade mais alta
    const mostSevere = alerts.reduce((prev, curr) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return severityOrder[curr.severity] > severityOrder[prev.severity] ? curr : prev;
    });

    const message = {
      notification: {
        title: mostSevere.severity === 'critical' 
          ? `🚨 ALERTA CRÍTICO - ${childName}`
          : `⚠️ Alerta - ${childName}`,
        body: mostSevere.title
      },
      data: {
        type: 'alert',
        childId: childId,
        alertId: mostSevere.id,
        severity: mostSevere.severity,
        click_action: 'OPEN_ALERTS'
      },
      android: {
        priority: mostSevere.severity === 'critical' ? 'high' : 'normal',
        notification: {
          channelId: mostSevere.severity === 'critical' ? 'critical_alerts' : 'alerts',
          priority: mostSevere.severity === 'critical' ? 'max' : 'high',
          sound: 'default',
          color: mostSevere.severity === 'critical' ? '#FF0000' : '#FFA500'
        }
      },
      apns: {
        payload: {
          aps: {
            badge: alerts.length,
            sound: 'default',
            'content-available': 1
          }
        }
      }
    };

    // Enviar para cada pai
    const tokens = result.rows.map(r => r.fcm_token);
    
    const response = await admin.messaging().sendMulticast({
      tokens,
      ...message
    });

    console.log(`Push enviado: ${response.successCount} sucesso, ${response.failureCount} falha`);

    // Remover tokens inválidos
    if (response.failureCount > 0) {
      const failedTokens = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success && resp.error?.code === 'messaging/invalid-registration-token') {
          failedTokens.push(tokens[idx]);
        }
      });

      if (failedTokens.length > 0) {
        await db.query(
          `UPDATE users SET fcm_token = NULL WHERE fcm_token = ANY($1)`,
          [failedTokens]
        );
      }
    }

    return response;

  } catch (error) {
    console.error('Erro ao enviar push notification:', error);
  }
}

// Enviar notificação de relatório diário
async function sendDailyReportNotification(userId, childName, summary) {
  if (!firebaseInitialized) return;

  try {
    const result = await db.query(
      'SELECT fcm_token FROM users WHERE id = $1 AND fcm_token IS NOT NULL',
      [userId]
    );

    if (result.rows.length === 0) return;

    const message = {
      token: result.rows[0].fcm_token,
      notification: {
        title: `📊 Relatório diário - ${childName}`,
        body: `Tempo de tela: ${summary.screenTime}. ${summary.alerts} alertas.`
      },
      data: {
        type: 'daily_report',
        click_action: 'OPEN_REPORTS'
      }
    };

    await admin.messaging().send(message);

  } catch (error) {
    console.error('Erro ao enviar relatório diário:', error);
  }
}

module.exports = {
  sendAlertToParents,
  sendDailyReportNotification
};
