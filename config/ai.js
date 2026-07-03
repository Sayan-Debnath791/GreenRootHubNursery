require('dotenv').config();
const fetch = require('node-fetch');
const fs    = require('fs');

// ─── FAQ FALLBACK ────────────────────────────────────
const FAQ = {
  'watering':      'Most houseplants need watering every 7–10 days. Check the top inch of soil — if dry, water thoroughly. Succulents and cacti need even less.',
  'sunlight':      'Most flowering plants need 6+ hours of direct sun. Shade-lovers like ferns and peace lilies prefer indirect light. Always check the plant label.',
  'fertilizer':    'Feed most plants during the growing season (spring–summer) with a balanced fertiliser every 2–4 weeks. Avoid fertilising in winter.',
  'repotting':     'Repot when roots grow out of drainage holes or the plant becomes root-bound. Choose a pot 2 inches larger. Best done in spring.',
  'pests':         'Common pests include aphids, mealybugs, and spider mites. Treat with neem oil spray or insecticidal soap. Isolate affected plants immediately.',
  'yellow leaves': 'Yellow leaves often signal overwatering, underwatering, or nutrient deficiency. Check soil moisture and your feeding schedule first.',
  'money plant':   'Money plants are very easy to grow in water or soil. Water every 5–7 days, indirect light preferred.',
  'snake plant':   'Snake plants are nearly indestructible. Water every 2–3 weeks. They tolerate low light and neglect well.',
  'aloe vera':     'Aloe vera needs well-draining soil and bright indirect light. Water every 2–3 weeks. The leaf gel soothes skin burns.',
  'seeds':         'Sow seeds in moist seed-starting mix, cover lightly, and keep warm and moist. Most vegetable seeds germinate in 7–14 days.',
  'hello':         "Hello! 👋 I'm GreenRootHub's plant care assistant. Ask me anything about plants or gardening!",
  'hi':            "Hi there! 🌿 Welcome to GreenRootHub. How can I help with your plants today?",
  'help':          'I can help with: watering schedules, pest control, fertilising, repotting, and our product range. What do you need?',
  'products':      'GreenRootHub sells Indoor Plants, Outdoor Plants, Seeds, and Pots — 15+ varieties, all with care instructions. Browse the homepage!',
  'delivery':      'We deliver across India. Standard delivery is 3–7 business days. Orders above ₹499 get free shipping!',
  'payment':       'We currently accept Cash on Delivery (COD) only — pay when your order arrives at your doorstep.',
  'return':        'If your plant arrives damaged, contact us within 24 hours with a photo. We will replace or refund. Live plants cannot be returned after 48 hours.',
  'peace lily':    'Peace lilies thrive in low light. Water when the soil top is dry. They droop dramatically when thirsty — easy to read!',
  'tulsi':         'Water tulsi (holy basil) daily. It needs full sun and well-drained soil. Pinch off flowers to encourage leaf growth.',
  'rose':          'Roses need full sun (6+ hours) and regular watering. Prune dead flowers to encourage re-blooming. Watch for aphids.',
};

// In-memory response cache (up to 200 entries)
const chatCache = new Map();

// ─── CHATBOT ─────────────────────────────────────────
async function getChatbotReply(message, context = []) {
  const key = message.toLowerCase().trim();

  // 1. Memory cache
  if (chatCache.has(key)) {
    return { reply: chatCache.get(key), source: 'cache' };
  }

  // 2. FAQ keyword match
  for (const [kw, answer] of Object.entries(FAQ)) {
    if (key.includes(kw)) {
      return { reply: answer, source: 'faq' };
    }
  }

  // 3. OpenAI
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey && apiKey !== 'your_openai_key_here') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        signal: controller.signal,
        body: JSON.stringify({
          model:      'gpt-3.5-turbo',
          max_tokens: 150,
          temperature: 0.7,
          messages: [
            {
              role: 'system',
              content:
                'You are GreenRootHub\'s plant care assistant. Answer only questions about plants, ' +
                'gardening, and GreenRootHub products. Be helpful, friendly, and concise (under 100 words). ' +
                'GreenRootHub is an online nursery in India selling Indoor Plants, Outdoor Plants, Seeds, and Pots. ' +
                'For unrelated questions, politely redirect to plant topics.'
            },
            ...context.slice(-4),
            { role: 'user', content: message }
          ]
        })
      });

      clearTimeout(timeout);

      if (response.ok) {
        const data  = await response.json();
        const reply = data.choices?.[0]?.message?.content?.trim() || '';
        if (reply) {
          if (chatCache.size < 200) chatCache.set(key, reply);
          return { reply, source: 'openai' };
        }
      }
    } catch (err) {
      clearTimeout(timeout);
      if (err.name !== 'AbortError') console.warn('OpenAI error:', err.message);
    }
  }

  // 4. Fallback
  return {
    reply:  "🌱 I'm in free mode right now! Try asking about a specific plant like 'how to care for snake plant', or browse our plant pages — each one has detailed care instructions.",
    source: 'fallback'
  };
}

// ─── PLANT IDENTIFICATION ─────────────────────────────
async function identifyPlant(imagePath) {
  const apiKey = process.env.PLANTID_API_KEY;
  if (!apiKey || apiKey === 'your_plantid_key_here') {
    return { success: false, fallback: true };
  }

  let imageBuffer;
  try {
    imageBuffer = fs.readFileSync(imagePath);
  } catch (err) {
    console.error('Could not read image file:', err.message);
    return { success: false, fallback: true };
  }

  const base64Image = imageBuffer.toString('base64');
  const controller  = new AbortController();
  const timeout     = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch('https://api.plant.id/v2/identify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Key':      apiKey
      },
      signal: controller.signal,
      body: JSON.stringify({
        images:        [`data:image/jpeg;base64,${base64Image}`],
        plant_details: ['common_names', 'wiki_description', 'watering', 'propagation_methods']
      })
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.warn('Plant.id API error:', response.status);
      return { success: false, fallback: true };
    }

    const data       = await response.json();
    const suggestion = data.suggestions?.[0];

    if (suggestion && suggestion.probability > 0.1) {
      const commonName = suggestion.plant_details?.common_names?.[0] || suggestion.plant_name;
      const confidence = Math.round(suggestion.probability * 100);
      const careTips   = buildCareTips(suggestion.plant_details);
      const description = suggestion.plant_details?.wiki_description?.value
        ? suggestion.plant_details.wiki_description.value.substring(0, 250)
        : '';

      return {
        success:         true,
        plant_name:      commonName,
        scientific_name: suggestion.plant_name,
        confidence,
        care_tips:       careTips,
        description
      };
    }

    return { success: false, fallback: true };
  } catch (err) {
    clearTimeout(timeout);
    console.warn('Plant.id request failed:', err.message);
    return { success: false, fallback: true };
  }
}

function buildCareTips(details) {
  const parts = [];
  if (details?.watering?.max) {
    parts.push(`Water every ${details.watering.min || 1}–${details.watering.max} days.`);
  } else {
    parts.push('Water moderately — check soil moisture before watering.');
  }
  parts.push('Provide bright indirect light.');
  parts.push('Use well-draining potting mix.');
  parts.push('Feed with balanced fertiliser monthly during the growing season.');
  return parts.join(' ');
}

module.exports = { getChatbotReply, identifyPlant };
