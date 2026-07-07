import jwt from 'jsonwebtoken';
import { dbAdapter } from '../models/dbAdapter.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_order_punchlist_key';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);

      // Find user from database or mock DB
      const user = await dbAdapter.findUserById(decoded.id);
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }

      // Convert to plain object if mongoose document to prevent destructuring data loss
      const userObj = user.toObject ? user.toObject() : user;

      // Strip password
      const { password, ...userWithoutPassword } = userObj;
      req.user = userWithoutPassword;
      next();
    } catch (error) {
      console.error('JWT authorization error:', error.message);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: role '${req.user?.role || 'none'}' does not have access`
      });
    }
    next();
  };
};

export { JWT_SECRET };
