const router = require('express').Router();
const jwt = require('jsonwebtoken');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const User = require('../models/User');
const WebAuthnCredential = require('../models/WebAuthnCredential');
const { protect } = require('../middleware/auth');

// In-memory challenge store (resets on restart — fine for local dev)
const challenges = new Map();

const RP_NAME = 'Nexfolio';

// 🚨 CRITICAL FIX: Hardcode the production domains as the ultimate fallback.
// This ensures that even if Render is missing the environment variables, 
// the WebAuthn check won't fail on Vercel.
const RP_ID = process.env.WEBAUTHN_RP_ID || process.env.RP_ID || 'full-stack7.vercel.app';
const ORIGIN = process.env.CLIENT_ORIGIN || 'https://full-stack7.vercel.app';

// ─────────────────────────────────────────────────
// REGISTRATION (authenticated user registers their fingerprint)
// ─────────────────────────────────────────────────

router.post('/register/start', protect, async (req, res) => {
  try {
    // Premium/Admin gate
    if (req.user.plan !== 'premium' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Premium required to enable biometric login' });
    }

    const existingCreds = await WebAuthnCredential.find({ user: req.user._id });

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: RP_ID,
      userID: Buffer.from(String(req.user._id)),
      userName: req.user.email,
      userDisplayName: req.user.name,
      attestationType: 'none',
      excludeCredentials: existingCreds.map(c => ({
        id: c.credentialId,
        type: 'public-key',
        transports: c.transports,
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
        // Allow both platform (fingerprint) and cross-platform (security key)
        authenticatorAttachment: 'platform',
      },
    });

    challenges.set('reg:' + String(req.user._id), options.challenge);
    res.json(options);
  } catch (e) {
    console.error('register/start error:', e);
    res.status(500).json({ message: e.message });
  }
});

router.post('/register/finish', protect, async (req, res) => {
  try {
    const key = 'reg:' + String(req.user._id);
    const expectedChallenge = challenges.get(key);
    if (!expectedChallenge) {
      return res.status(400).json({ message: 'No registration challenge found. Try again.' });
    }

    const verification = await verifyRegistrationResponse({
      response: req.body,
      expectedChallenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: false,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return res.status(400).json({ message: 'Verification failed' });
    }

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;

    await WebAuthnCredential.create({
      user: req.user._id,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString('base64'),
      counter: credential.counter,
      transports: req.body.response?.transports || [],
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      deviceLabel: req.headers['user-agent']?.slice(0, 80) || 'Unknown device',
    });

    await User.findByIdAndUpdate(req.user._id, { webauthnEnabled: true });
    challenges.delete(key);

    res.json({ ok: true });
  } catch (e) {
    console.error('register/finish error:', e);
    res.status(400).json({ message: e.message });
  }
});

// ─────────────────────────────────────────────────
// AUTHENTICATION (public — user logs in with fingerprint)
// ─────────────────────────────────────────────────

router.post('/auth/start', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email required' });

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.webauthnEnabled) return res.status(400).json({ message: 'Biometric login not enabled for this account' });
    if (user.status === 'blocked') return res.status(403).json({ message: 'Account blocked' });

    const creds = await WebAuthnCredential.find({ user: user._id });
    if (creds.length === 0) return res.status(400).json({ message: 'No registered credentials' });

    const options = await generateAuthenticationOptions({
      rpID: RP_ID,
      allowCredentials: creds.map(c => ({
        id: c.credentialId,
        type: 'public-key',
        transports: c.transports,
      })),
      userVerification: 'preferred',
    });

    challenges.set('auth:' + String(user._id), options.challenge);
    res.json({ ...options, userId: String(user._id) });
  } catch (e) {
    console.error('auth/start error:', e);
    res.status(500).json({ message: e.message });
  }
});

router.post('/auth/finish', async (req, res) => {
  try {
    const { userId, ...credentialResponse } = req.body;
    if (!userId) return res.status(400).json({ message: 'Missing userId' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const expectedChallenge = challenges.get('auth:' + String(userId));
    if (!expectedChallenge) return res.status(400).json({ message: 'No challenge found' });

    const dbCred = await WebAuthnCredential.findOne({
      user: userId,
      credentialId: credentialResponse.id,
    });
    if (!dbCred) return res.status(404).json({ message: 'Credential not registered' });

    const verification = await verifyAuthenticationResponse({
      response: credentialResponse,
      expectedChallenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      credential: {
        id: dbCred.credentialId,
        publicKey: Buffer.from(dbCred.publicKey, 'base64'),
        counter: dbCred.counter,
        transports: dbCred.transports,
      },
      requireUserVerification: false,
    });

    if (!verification.verified) return res.status(400).json({ message: 'Authentication failed' });

    // Update counter
    dbCred.counter = verification.authenticationInfo.newCounter;
    await dbCred.save();
    challenges.delete('auth:' + String(userId));

    // Gates
    if (user.status === 'blocked') return res.status(403).json({ message: 'Account blocked' });
    if (user.status === 'pending') return res.status(403).json({ message: 'Your National ID is pending admin approval' });
    if (user.status === 'rejected') return res.status(403).json({ message: 'Your account was rejected' });

    // Issue JWT
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        _id: user._id, name: user.name, email: user.email, phone: user.phone,
        role: user.role, plan: user.plan, status: user.status,
        bio: user.bio, avatar: user.avatar, nationalIdUrl: user.nationalIdUrl,
        webauthnEnabled: user.webauthnEnabled,
      },
    });
  } catch (e) {
    console.error('auth/finish error:', e);
    res.status(400).json({ message: e.message });
  }
});

// ─────────────────────────────────────────────────
// MANAGEMENT: list & delete registered devices
// ─────────────────────────────────────────────────

router.get('/devices', protect, async (req, res) => {
  const devices = await WebAuthnCredential.find({ user: req.user._id })
    .select('credentialId deviceLabel createdAt')
    .sort({ createdAt: -1 });
  res.json(devices);
});

router.delete('/devices/:id', protect, async (req, res) => {
  await WebAuthnCredential.deleteOne({ _id: req.params.id, user: req.user._id });
  const remaining = await WebAuthnCredential.countDocuments({ user: req.user._id });
  if (remaining === 0) {
    await User.findByIdAndUpdate(req.user._id, { webauthnEnabled: false });
  }
  res.json({ ok: true });
});

module.exports = router;