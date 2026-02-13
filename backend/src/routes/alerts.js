const express = require('express');
const db = require('../database/connection');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/alerts - Listar alertas
router.get('/', verifyToken, async (req, res) => {
  try {
    const { childId, severity, unreadOnly, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT a.*, c.name as child_name, d.device_name
      FROM alerts a
      JOIN children c ON c.id = a.child_id
      JOIN devices d ON d.id = a.device_id
      JOIN family_members fm ON fm.family_id = c.family_id
      WHERE fm.user_id = $1
    `;
    const params = [req.user.id];
    let paramIndex = 2;

    if (childId) {
      query += ` AND a.child_id = $${paramIndex++}`;
      params.push(childId);
    }

    if (severity) {
      query += ` AND a.severity = $${paramIndex++}`;
      params.push(severity);
    }

    if (unreadOnly === 'true') {
      query += ` AND a.read_at IS NULL`;
    }

    query += ` ORDER BY a.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await db.query(query, params);

    // Contar não lidos
    const unreadCount = await db.query(
      `SELECT COUNT(*) FROM alerts a
       JOIN children c ON c.id = a.child_id
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE fm.user_id = $1 AND a.read_at IS NULL`,
      [req.user.id]
    );

    res.json({
      success: true,
      data: result.rows,
      unreadCount: parseInt(unreadCount.rows[0].count),
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });

  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: true, message: 'Erro ao buscar alertas' });
  }
});

// PUT /api/alerts/:id/read - Marcar alerta como lido
router.put('/:id/read', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar acesso
    const check = await db.query(
      `SELECT a.id FROM alerts a
       JOIN children c ON c.id = a.child_id
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE a.id = $1 AND fm.user_id = $2`,
      [id, req.user.id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: true, message: 'Alerta não encontrado' });
    }

    await db.query(
      'UPDATE alerts SET read_at = NOW() WHERE id = $1',
      [id]
    );

    res.json({ success: true, message: 'Alerta marcado como lido' });

  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ error: true, message: 'Erro ao atualizar alerta' });
  }
});

// PUT /api/alerts/read-all - Marcar todos como lidos
router.put('/read-all', verifyToken, async (req, res) => {
  try {
    const { childId } = req.body;

    let query = `
      UPDATE alerts SET read_at = NOW()
      WHERE read_at IS NULL AND child_id IN (
        SELECT c.id FROM children c
        JOIN family_members fm ON fm.family_id = c.family_id
        WHERE fm.user_id = $1
    `;
    const params = [req.user.id];

    if (childId) {
      query += ` AND c.id = $2`;
      params.push(childId);
    }

    query += ')';

    const result = await db.query(query, params);

    res.json({ 
      success: true, 
      message: `${result.rowCount} alertas marcados como lidos` 
    });

  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ error: true, message: 'Erro ao atualizar alertas' });
  }
});

module.exports = router;
