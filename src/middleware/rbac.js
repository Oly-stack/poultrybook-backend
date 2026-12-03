// Middleware to check if the logged-in user has the required role
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    // req.user comes from your authMiddleware
    if (!req.user || !req.user.role) {
      return res.status(401).json({ 
        success: false, 
        message: "Unauthorized. No role found." 
      });
    }

    // Check if the user's role is in the allowed roles array
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: `Forbidden. This route requires one of these roles: ${allowedRoles.join(", ")}` 
      });
    }

    // If they have the role, let them pass
    next();
  };
};

module.exports = requireRole;