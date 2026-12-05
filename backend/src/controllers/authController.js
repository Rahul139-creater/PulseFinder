import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User, Hospital } from '../models/index.js';
import { signToken, setAuthCookies, clearAuthCookies } from '../middleware/authMiddleware.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(4),
  newPassword: z.string().min(6).max(100),
});

export async function loginHandler(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email and password are required' });
    }
    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.active) {
      return res.status(401).json({ error: 'Invalid credentials or inactive account' });
    }
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken(user);
    const csrfToken = setAuthCookies(res, token);

    let hospital = null;
    if (user.hospital_id) {
      hospital = await Hospital.findById(user.hospital_id).select('name slug status').lean();
    }

    res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        hospital_id: user.hospital_id,
        hospital,
      },
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(_req, res) {
  clearAuthCookies(res);
  res.json({ ok: true });
}

export async function meHandler(req, res, next) {
  try {
    let hospital = null;
    if (req.user.hospital_id) {
      hospital = await Hospital.findById(req.user.hospital_id).select('name slug status').lean();
    }
    res.json({
      user: {
        ...req.user,
        hospital,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePasswordHandler(req, res, next) {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const match = await bcrypt.compare(parsed.data.currentPassword, user.password_hash);
    if (!match) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.password_hash = await bcrypt.hash(parsed.data.newPassword, 10);
    await user.save();
    res.json({ ok: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}
