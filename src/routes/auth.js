const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');
const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);
const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if fields are missing
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide name, email, and password.' });
    }

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email already in use.' });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: 'OWNER' }
    });

    // Generate token
    const token = jwt.sign(
      { userId: user.id, role: user.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error("REGISTRATION ERROR:", error); // <-- prints the real error to your terminal
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, attendantId, password } = req.body;

    let user;
    if (email) {
      user = await prisma.user.findUnique({ where: { email } });
    } else if (attendantId) {
      user = await prisma.user.findFirst({ where: { phone: attendantId } });
    } else {
      return res.status(400).json({ error: 'Please provide email or Attendant ID.' });
    }

    if (!user) return res.status(400).json({ error: 'Invalid credentials.' });

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials.' });

    const token = jwt.sign(
      { userId: user.id, role: user.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.json({ 
      token, 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        permanentId: user.phone, 
        role: user.role 
      } 
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/auth/me (Protected)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ 
      where: { id: req.user.userId },
      select: { id: true, name: true, email: true, phone: true, role: true }
    });
    res.json({
  id: user.id,
  name: user.name,
  email: user.email,
  permanentId: user.phone, 
  role: user.role,
  });
  } catch (error) {
    console.error("ME ERROR:", error);
    res.status(500).json({ error: 'Server error.' });
  }
});

const crypto = require('crypto');

// POST /api/v1/auth/forgot-password (Public)
// Generates a real, secure reset token stored in the DB with a 15-minute expiry.
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Please provide your email.' });

    const user = await prisma.user.findUnique({ where: { email } });

    // Security: always return 200 to prevent email enumeration attacks
    if (!user) {
      return res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    }

    // Generate a cryptographically secure 32-byte hex token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); 

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry },
    });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

    
    // Send the email
await resend.emails.send({
  from: 'onboarding@resend.dev', 
  to: user.email,
  subject: 'PoultryBook Password Reset',
  html: `<p>You requested a password reset. Click the link below:</p>
         <p><a href="${resetUrl}">Reset Password</a></p>
         <p>This link expires in 15 minutes.</p>`
});

res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });

  } catch (error) {
    console.error('FORGOT PASSWORD ERROR:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/v1/auth/reset-password (Public)
// Validates the token, checks expiry, updates the password, and clears the token.
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required.' });
    }

    const user = await prisma.user.findUnique({ where: { resetToken: token } });
    if (!user) {
      return res.status(400).json({ error: 'Invalid or already-used reset token.' });
    }

    if (user.resetTokenExpiry < new Date()) {
      return res.status(400).json({ error: 'Reset token has expired. Please request a new one.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    res.json({ success: true, message: 'Password reset successful. You can now log in.' });
  } catch (error) {
    console.error('RESET PASSWORD ERROR:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/v1/auth/me (Protected)
router.patch('/me', authMiddleware, async (req, res) => {
  try {
    const { name, phone } = req.body;
    
    const updatedUser = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        ...(name && { name }),
        ...(phone && { phone }),
      },
      select: { id: true, name: true, email: true, phone: true, role: true }
    });

    res.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error);
    res.status(500).json({ error: 'Server error during profile update.' });
  }
});

// POST /api/v1/auth/register-attendant
router.post('/register-attendant', async (req, res) => {
  try {
    const { code, name, email, password } = req.body;

    if (!code || !name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    // 1. Find and validate the code
    const invite = await prisma.invitationCode.findUnique({ where: { code } });

    if (!invite || invite.status === "USED") {
      return res.status(400).json({ error: 'Invalid or already used code.' });
    }

    if (new Date() > invite.expiresAt) {
      return res.status(400).json({ error: 'This code has expired.' });
    }

    // 2. Check if email is already taken
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already in use.' });
    }

    // 3. Hash password & Generate Permanent ID (e.g. ATT-1234)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const permanentId = `ATT-${randomId}`;

    // 4. Create the User and link to Farm using a transaction
    const newUser = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          name,
          email,
          phone: permanentId, // Saving permanent ID to phone field
          passwordHash,
          role: invite.roleOnFarm,
        },
      });

      // Link to farm
      await tx.farmMember.create({
        data: {
          farmId: invite.farmId,
          userId: user.id,
          roleOnFarm: invite.roleOnFarm,
          title: invite.title,              
          permissions: invite.permissions, 
        },
      });

      // Mark code as used
      await tx.invitationCode.update({
        where: { id: invite.id },
        data: { status: "USED" },
      });

      return user;
    });

    // 5. Generate JWT token so they are logged in immediately
    const token = jwt.sign(
      { userId: newUser.id, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        permanentId: newUser.phone, // The permanent ID
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("ATTENDANT REGISTER ERROR:", error);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

module.exports = router;