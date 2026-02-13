const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'guardiao-secret-key-change-in-production';

// Middleware para verificar token JWT
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ error: true, message: 'Token não fornecido' });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: true, message: 'Token mal formatado' });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: true, message: 'Token expirado' });
    }
    return res.status(401).json({ error: true, message: 'Token inválido' });
  }
};

// Middleware para verificar token de dispositivo (app filho)
const verifyDeviceToken = (req, res, next) => {
  const deviceToken = req.headers['x-device-token'];
  
  if (!deviceToken) {
    return res.status(401).json({ error: true, message: 'Token de dispositivo não fornecido' });
  }

  try {
    const decoded = jwt.verify(deviceToken, JWT_SECRET);
    if (decoded.type !== 'device') {
      return res.status(401).json({ error: true, message: 'Token inválido para dispositivo' });
    }
    req.device = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: true, message: 'Token de dispositivo inválido' });
  }
};

// Gerar token de usuário
const generateUserToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email,
      type: 'user'
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// Gerar token de dispositivo
const generateDeviceToken = (device) => {
  return jwt.sign(
    { 
      id: device.id,
      deviceId: device.device_id,
      childId: device.child_id,
      type: 'device'
    },
    JWT_SECRET,
    { expiresIn: '365d' } // Token longo para dispositivos
  );
};

module.exports = {
  verifyToken,
  verifyDeviceToken,
  generateUserToken,
  generateDeviceToken,
  JWT_SECRET
};
