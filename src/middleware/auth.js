const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.header('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.user = decoded; // { userId, role }
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
  
};

const decoded = jwt.verify(token, process.env.JWT_SECRET);

// For attendants, verify they're still active on their farm
if (decoded.role !== "OWNER" && decoded.farmId) {
  const membership = await prisma.farmMember.findFirst({
    where: { userId: decoded.userId, farmId: decoded.farmId, active: false },
  });
  if (membership) {
    return res.status(403).json({ error: 'Account deactivated.' });
  }
}

req.user = decoded;
next();