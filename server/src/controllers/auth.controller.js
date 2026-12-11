import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User.js';
import { env } from '../config/environment.js';
import { isDatabaseConnected } from '../config/database.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/error.middleware.js';

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email, role: user.role }, env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export async function register(req, res, next) {
  try {
    if (!isDatabaseConnected()) {
      throw new AppError('User registration requires an active database connection.', 503, 'DB_UNAVAILABLE');
    }
    const { name, email, password } = req.validatedBody;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash });
    const token = signToken(user);
    return sendSuccess(
      res,
      { token, user: { id: user._id, name: user.name, email: user.email, role: user.role } },
      'Account created',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    if (!isDatabaseConnected()) {
      throw new AppError('Authentication requires an active database connection.', 503, 'DB_UNAVAILABLE');
    }
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }
    const token = signToken(user);
    return sendSuccess(res, {
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    if (!isDatabaseConnected()) {
      throw new AppError('Database unavailable.', 503, 'DB_UNAVAILABLE');
    }
    const user = await User.findById(req.user.sub).lean();
    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');
    return sendSuccess(res, { user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    return next(err);
  }
}
