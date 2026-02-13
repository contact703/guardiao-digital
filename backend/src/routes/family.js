const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/connection');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/family/child - Adicionar filho
router.post('/child', verifyToken, async (req, res) => {
  try {
    const { name, birthDate } = req.body;

    // Buscar família do usuário
    const familyResult = await db.query(
      `SELECT f.id FROM families f
       JOIN family_members fm ON fm.family_id = f.id
       WHERE fm.user_id = $1`,
      [req.user.id]
    );

    if (familyResult.rows.length === 0) {
      return res.status(400).json({ error: true, message: 'Família não encontrada' });
    }

    const familyId = familyResult.rows[0].id;
    const childId = uuidv4();

    await db.query(
      `INSERT INTO children (id, family_id, name, birth_date)
       VALUES ($1, $2, $3, $4)`,
      [childId, familyId, name, birthDate || null]
    );

    res.status(201).json({
      success: true,
      data: {
        id: childId,
        name,
        birthDate
      }
    });

  } catch (error) {
    console.error('Add child error:', error);
    res.status(500).json({ error: true, message: 'Erro ao adicionar filho' });
  }
});

// GET /api/family/children - Listar filhos
router.get('/children', verifyToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.*, 
              d.id as device_id, d.device_name, d.last_seen_at,
              (SELECT COUNT(*) FROM alerts WHERE child_id = c.id AND read_at IS NULL) as unread_alerts
       FROM children c
       JOIN family_members fm ON fm.family_id = c.family_id
       LEFT JOIN devices d ON d.child_id = c.id AND d.is_active = true
       WHERE fm.user_id = $1`,
      [req.user.id]
    );

    res.json({ success: true, data: result.rows });

  } catch (error) {
    console.error('Get children error:', error);
    res.status(500).json({ error: true, message: 'Erro ao buscar filhos' });
  }
});

// DELETE /api/family/child/:id - Remover filho
router.delete('/child/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar acesso
    const check = await db.query(
      `SELECT c.id FROM children c
       JOIN family_members fm ON fm.family_id = c.family_id
       WHERE c.id = $1 AND fm.user_id = $2`,
      [id, req.user.id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: true, message: 'Filho não encontrado' });
    }

    await db.query('DELETE FROM children WHERE id = $1', [id]);

    res.json({ success: true, message: 'Filho removido' });

  } catch (error) {
    console.error('Delete child error:', error);
    res.status(500).json({ error: true, message: 'Erro ao remover filho' });
  }
});

// POST /api/family/invite - Convidar outro responsável
router.post('/invite', verifyToken, async (req, res) => {
  try {
    const familyResult = await db.query(
      `SELECT f.invite_code FROM families f
       JOIN family_members fm ON fm.family_id = f.id
       WHERE fm.user_id = $1`,
      [req.user.id]
    );

    if (familyResult.rows.length === 0) {
      return res.status(400).json({ error: true, message: 'Família não encontrada' });
    }

    res.json({
      success: true,
      inviteCode: familyResult.rows[0].invite_code,
      message: 'Compartilhe este código com outro responsável'
    });

  } catch (error) {
    console.error('Get invite error:', error);
    res.status(500).json({ error: true, message: 'Erro ao gerar convite' });
  }
});

// POST /api/family/join - Entrar em família com código
router.post('/join', verifyToken, async (req, res) => {
  try {
    const { inviteCode } = req.body;

    const familyResult = await db.query(
      'SELECT id, name FROM families WHERE invite_code = $1',
      [inviteCode.toUpperCase()]
    );

    if (familyResult.rows.length === 0) {
      return res.status(400).json({ error: true, message: 'Código inválido' });
    }

    const family = familyResult.rows[0];

    // Verificar se já é membro
    const memberCheck = await db.query(
      'SELECT id FROM family_members WHERE family_id = $1 AND user_id = $2',
      [family.id, req.user.id]
    );

    if (memberCheck.rows.length > 0) {
      return res.status(400).json({ error: true, message: 'Você já faz parte desta família' });
    }

    await db.query(
      `INSERT INTO family_members (family_id, user_id, role)
       VALUES ($1, $2, 'guardian')`,
      [family.id, req.user.id]
    );

    res.json({
      success: true,
      message: `Você entrou na família "${family.name}"`,
      family: { id: family.id, name: family.name }
    });

  } catch (error) {
    console.error('Join family error:', error);
    res.status(500).json({ error: true, message: 'Erro ao entrar na família' });
  }
});

module.exports = router;
