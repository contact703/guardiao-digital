const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/connection');
const { generateUserToken, verifyToken } = require('../middleware/auth');

const router = express.Router();

// Validações
const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 6 }).withMessage('Senha deve ter no mínimo 6 caracteres'),
  body('name').trim().notEmpty().withMessage('Nome é obrigatório')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Email inválido'),
  body('password').notEmpty().withMessage('Senha é obrigatória')
];

// POST /api/auth/register - Cadastro de novo usuário (pai/mãe)
router.post('/register', registerValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: true, errors: errors.array() });
    }

    const { email, password, name, phone } = req.body;

    // Verificar se email já existe
    const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: true, message: 'Email já cadastrado' });
    }

    // Hash da senha
    const passwordHash = await bcrypt.hash(password, 10);

    // Criar usuário
    const userId = uuidv4();
    await db.query(
      `INSERT INTO users (id, email, password_hash, name, phone) 
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, email, passwordHash, name, phone || null]
    );

    // Criar família automaticamente
    const familyId = uuidv4();
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    await db.query(
      `INSERT INTO families (id, name, owner_id, invite_code) 
       VALUES ($1, $2, $3, $4)`,
      [familyId, `Família de ${name.split(' ')[0]}`, userId, inviteCode]
    );

    // Adicionar como membro da família
    await db.query(
      `INSERT INTO family_members (family_id, user_id, role) 
       VALUES ($1, $2, 'parent')`,
      [familyId, userId]
    );

    // Gerar token
    const token = generateUserToken({ id: userId, email });

    res.status(201).json({
      success: true,
      message: 'Conta criada com sucesso!',
      data: {
        user: {
          id: userId,
          email,
          name,
          plan: 'free'
        },
        family: {
          id: familyId,
          inviteCode
        },
        token
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: true, message: 'Erro ao criar conta' });
  }
});

// POST /api/auth/login - Login
router.post('/login', loginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: true, errors: errors.array() });
    }

    const { email, password } = req.body;

    // Buscar usuário
    const result = await db.query(
      `SELECT u.*, f.id as family_id, f.name as family_name, f.invite_code
       FROM users u
       LEFT JOIN family_members fm ON fm.user_id = u.id
       LEFT JOIN families f ON f.id = fm.family_id
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: true, message: 'Email ou senha incorretos' });
    }

    const user = result.rows[0];

    // Verificar senha
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: true, message: 'Email ou senha incorretos' });
    }

    // Buscar filhos
    const childrenResult = await db.query(
      `SELECT c.id, c.name, c.birth_date, c.avatar_url,
              d.id as device_id, d.device_name, d.last_seen_at
       FROM children c
       LEFT JOIN devices d ON d.child_id = c.id AND d.is_active = true
       WHERE c.family_id = $1`,
      [user.family_id]
    );

    // Gerar token
    const token = generateUserToken({ id: user.id, email: user.email });

    // Atualizar last login
    await db.query('UPDATE users SET updated_at = NOW() WHERE id = $1', [user.id]);

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          plan: user.plan
        },
        family: {
          id: user.family_id,
          name: user.family_name,
          inviteCode: user.invite_code
        },
        children: childrenResult.rows,
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: true, message: 'Erro ao fazer login' });
  }
});

// GET /api/auth/me - Dados do usuário logado
router.get('/me', verifyToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.email, u.name, u.phone, u.plan, u.plan_expires_at,
              f.id as family_id, f.name as family_name, f.invite_code
       FROM users u
       LEFT JOIN family_members fm ON fm.user_id = u.id
       LEFT JOIN families f ON f.id = fm.family_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: true, message: 'Usuário não encontrado' });
    }

    const user = result.rows[0];

    // Buscar filhos com alertas não lidos
    const childrenResult = await db.query(
      `SELECT c.id, c.name, c.birth_date, c.avatar_url,
              d.id as device_id, d.device_name, d.last_seen_at,
              (SELECT COUNT(*) FROM alerts a WHERE a.child_id = c.id AND a.read_at IS NULL) as unread_alerts
       FROM children c
       LEFT JOIN devices d ON d.child_id = c.id AND d.is_active = true
       WHERE c.family_id = $1`,
      [user.family_id]
    );

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          plan: user.plan,
          planExpiresAt: user.plan_expires_at
        },
        family: {
          id: user.family_id,
          name: user.family_name,
          inviteCode: user.invite_code
        },
        children: childrenResult.rows
      }
    });

  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: true, message: 'Erro ao buscar dados' });
  }
});

// POST /api/auth/fcm-token - Atualizar token FCM para push notifications
router.post('/fcm-token', verifyToken, async (req, res) => {
  try {
    const { fcmToken } = req.body;
    
    if (!fcmToken) {
      return res.status(400).json({ error: true, message: 'Token FCM é obrigatório' });
    }

    await db.query(
      'UPDATE users SET fcm_token = $1, updated_at = NOW() WHERE id = $2',
      [fcmToken, req.user.id]
    );

    res.json({ success: true, message: 'Token FCM atualizado' });

  } catch (error) {
    console.error('FCM token error:', error);
    res.status(500).json({ error: true, message: 'Erro ao atualizar token' });
  }
});

module.exports = router;
