const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');

router.post('/chat', protect, async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'messages array required' });
    }

    if (!process.env.DEEPSEEK_API_KEY || process.env.DEEPSEEK_API_KEY.includes('PASTE_YOUR')) {
      return res.status(503).json({ message: 'DeepSeek API key not configured. Add DEEPSEEK_API_KEY to Backend/.env' });
    }

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(response.status).json({ message: 'DeepSeek error: ' + err });
    }

    const data = await response.json();
    res.json({ reply: data.choices?.[0]?.message?.content || 'No reply' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;