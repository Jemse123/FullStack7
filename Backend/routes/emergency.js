const router = require('express').Router();
const Emergency = require('../models/Emergency');
const { protect, adminOnly } = require('../middleware/auth');

function getIP(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
}

// --- type coercion helpers (undefined = skip field) ---
const asStr = (v) => (v === undefined || v === null || v === '') ? undefined : String(v);
const asNum = (v) => { const n = Number(v); return Number.isFinite(n) ? n : undefined; };
const asBool = (v) => {
  if (v === true  || v === 'true'  || v === 1 || v === '1') return true;
  if (v === false || v === 'false' || v === 0 || v === '0') return false;
  return undefined;
};
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

// FIX: schema declares evidence.videoFile / screenFile as { url: String } subdocuments.
// Frontend sends plain URL strings â€” wrap them so Mongoose can cast them.
const asFile = (v) => {
  if (!v) return null;
  if (typeof v === 'string') return v.trim() ? { url: v } : null;
  if (typeof v === 'object' && v.url) return { url: String(v.url) };
  return null;
};

// User creates an alert
router.post('/', protect, async (req, res) => {
  try {
    const {
      type, reason, severity,
      snapshotUrls = [], audioFiles = [], videoFile, screenFile,
      location, device, network, fingerprint, timeline,
    } = req.body || {};

    // snapshots: strings -> { url, timestamp, label }
    const snapshots = (Array.isArray(snapshotUrls) ? snapshotUrls : [])
      .filter(u => typeof u === 'string' && u.trim())
      .map(url => ({ url, timestamp: new Date(), label: 'Auto-capture' }));

    // audio: accept strings OR { url, duration }
    const safeAudio = (Array.isArray(audioFiles) ? audioFiles : [])
      .filter(a => a && (typeof a === 'string' || a.url))
      .map(a => typeof a === 'string'
        ? { url: a, duration: 0 }
        : { url: String(a.url), duration: asNum(a.duration) ?? 0 });

    // location: only persist if lat & lng are real numbers
    let safeLocation;
    if (location) {
      const lat = asNum(location.lat);
      const lng = asNum(location.lng);
      if (lat !== undefined && lng !== undefined) {
        safeLocation = clean({
          lat, lng,
          accuracy: asNum(location.accuracy),
          address: asStr(location.address),
          timestamp: location.timestamp ? new Date(location.timestamp) : new Date(),
        });
      }
    }

    // timeline: ensure action exists on every entry
    const safeTimeline = (Array.isArray(timeline) && timeline.length
      ? timeline
      : [{ action: 'emergency_triggered', timestamp: new Date() }]
    ).filter(t => t && t.action).map(t => ({
      action: String(t.action),
      timestamp: t.timestamp ? new Date(t.timestamp) : new Date(),
    }));

    // device: coerce to schema types (Number / String)
    const safeDevice = device ? clean({
      userAgent: asStr(device.userAgent),
      platform:  asStr(device.platform),
      language:  asStr(device.language),
      timezone:  asStr(device.timezone),
      screen:    asStr(device.screen),
      pixelRatio:  asNum(device.pixelRatio),
      touchPoints: asNum(device.touchPoints),
      battery:     asStr(device.battery),
      cores:       asNum(device.cores),
      memory:      asStr(device.memory),
    }) : undefined;

    // network: coerce (Number / Boolean / String)
    const safeNetwork = clean({
      ...(network ? {
        isp:           asStr(network.isp),
        effectiveType: asStr(network.effectiveType),
        downlink:      asNum(network.downlink),
        rtt:           asNum(network.rtt),
        online:        asBool(network.online),
        vpnDetected:   asBool(network.vpnDetected),
      } : {}),
      ip: getIP(req),
    });

    // fingerprint: all strings
    const safeFingerprint = fingerprint ? clean({
      canvasHash:    asStr(fingerprint.canvasHash),
      webglVendor:   asStr(fingerprint.webglVendor),
      webglRenderer: asStr(fingerprint.webglRenderer),
      fonts:         asNum(fingerprint.fonts),
    }) : undefined;

    const alert = await Emergency.create({
      user: req.user ? req.user._id : undefined,
      user: req.user._id,
      type: type || 'sos',
      reason: reason || '',
      severity: severity || 'high',
      evidence: {
        snapshots,
        audioFiles: safeAudio,
        videoFile:  asFile(videoFile),   // string -> { url }  (fix)
        screenFile: asFile(screenFile),  // string -> { url }  (fix)
        location:   safeLocation,
        device:     safeDevice,
        network:    safeNetwork,
        fingerprint: safeFingerprint,
        timeline:   safeTimeline,
      },
    });
    res.status(201).json(alert);
  } catch (e) {
    if (e.name === 'ValidationError') {
      return res.status(400).json({
        message: e.message,
        errors: Object.fromEntries(
          Object.entries(e.errors).map(([k, v]) => [k, v.message])
        ),
      });
    }
    console.error('[emergency POST]', e);
    res.status(400).json({ message: e.message });
  }
});

// Admin: stats â€” MUST come before /:id
router.get('/stats/overview', protect, adminOnly, async (_, res) => {
  const [total, newAlerts, critical, acknowledged, resolved] = await Promise.all([
    Emergency.countDocuments(),
    Emergency.countDocuments({ status: 'new' }),
    Emergency.countDocuments({ severity: 'critical' }),
    Emergency.countDocuments({ status: 'acknowledged' }),
    Emergency.countDocuments({ status: 'resolved' }),
  ]);
  res.json({ total, newAlerts, critical, acknowledged, resolved });
});

// Admin: list
router.get('/', protect, adminOnly, async (req, res) => {
  const { status, severity } = req.query;
  const q = {};
  if (status) q.status = status;
  if (severity) q.severity = severity;
  const list = await Emergency.find(q)
    .populate('user', 'name email phone avatar plan status')
    .sort('-createdAt')
    .limit(300);
  res.json(list);
});

// Admin: single alert
router.get('/:id', protect, adminOnly, async (req, res) => {
  const alert = await Emergency.findById(req.params.id)
    .populate('user', 'name email phone avatar plan status bio createdAt')
    .populate('resolvedBy', 'name');
  if (!alert) return res.status(404).json({ message: 'Not found' });
  res.json(alert);
});

// Admin: update
router.patch('/:id', protect, adminOnly, async (req, res) => {
  const { status, adminNote, reviewNotes, flagged, tags } = req.body;
  const update = {};
  if (status) {
    update.status = status;
    if (status === 'resolved') {
      update.resolvedAt = new Date();
      update.resolvedBy = req.user._id;
    }
  }
  if (adminNote !== undefined) update.adminNote = adminNote;
  if (reviewNotes !== undefined) update.reviewNotes = reviewNotes;
  if (flagged !== undefined) update.flagged = flagged;
  if (tags) update.tags = tags;

  const alert = await Emergency.findByIdAndUpdate(req.params.id, update, { new: true })
    .populate('user', 'name email phone avatar plan status');
  res.json(alert);
});

// Admin: delete
router.delete('/:id', protect, adminOnly, async (req, res) => {
  await Emergency.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});


// ðŸš¨ GUEST ROUTE (No login required)
router.post('/guest', async (req, res) => {
  try {
    const Emergency = require('../models/Emergency');
    
    // Map the flat frontend data into the nested 'evidence' structure the DB expects
    const evidenceData = {
      snapshots: req.body.snapshots || (req.body.snapshotUrls || []).map(url => ({ url })),
      audioFiles: req.body.audioFiles || [],
      videoFile: req.body.videoFile || null,
      screenFile: req.body.screenFile || null,
      location: req.body.location || null,
      device: req.body.device || {},
      network: req.body.network || {},
      fingerprint: req.body.fingerprint || {},
      timeline: req.body.timeline || []
    };

    const em = await Emergency.create({
      type: req.body.type,
      reason: req.body.reason,
      severity: req.body.severity,
      user: null, // Guest
      evidence: evidenceData // Nested correctly!
    });
    
    res.status(201).json(em);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

module.exports = router;
