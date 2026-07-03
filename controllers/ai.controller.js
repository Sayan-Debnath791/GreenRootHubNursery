const { AISetting, Chat, AIPlantRequest } = require('../config/db');
const { getChatbotReply, identifyPlant } = require('../config/ai');

async function getAISettings() {
  const rows = await AISetting.find();
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}

async function getDailyChatCount(userId, ip) {
  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  const query    = { timestamp: { $gte: today, $lt: tomorrow } };
  if (userId) query.user_id = userId; else query.session_id = ip;
  return Chat.countDocuments(query);
}

async function getDailyIdentifyCount(userId, ip) {
  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  const query    = { timestamp: { $gte: today, $lt: tomorrow } };
  if (userId) query.user_id = userId; else query.session_id = ip;
  return AIPlantRequest.countDocuments(query);
}

async function chatHandler(req, res) {
  const { message, context } = req.body;
  if (!message || !message.trim())
    return res.status(400).json({ success: false, message: 'Message is required' });

  const settings = await getAISettings();
  if (settings.ai_enabled === 'false' || settings.chatbot_enabled === 'false') {
    return res.json({
      success: true,
      reply:  '🌿 The chatbot is temporarily unavailable. Browse our plant pages for care instructions!',
      source: 'disabled',
    });
  }

  const userId = req.session.userId || null;
  const ip     = req.ip;
  const limit  = parseInt(settings.daily_chat_limit || '10', 10);
  const count  = await getDailyChatCount(userId, ip);

  if (count >= limit) {
    return res.json({
      success: true,
      reply:  `🌿 You've reached today's chat limit (${limit} messages). Come back tomorrow! Meanwhile, browse our plant care tips on the product pages.`,
      source: 'limit',
    });
  }

  const result = await getChatbotReply(message.trim(), context || []);

  await Chat.create({ user_id: userId, session_id: ip, message: message.trim(), reply: result.reply });

  res.json({
    success:   true,
    reply:     result.reply,
    source:    result.source,
    remaining: Math.max(0, limit - count - 1),
  });
}

async function identifyHandler(req, res) {
  if (!req.file) return res.status(400).json({ success: false, message: 'Please upload a plant image' });

  const settings = await getAISettings();
  if (settings.ai_enabled === 'false' || settings.plant_id_enabled === 'false') {
    return res.json({ success: true, fallback: true, message: '🌱 Plant identification is temporarily unavailable.', questions: getFallbackQuestions() });
  }

  const userId = req.session.userId || null;
  const ip     = req.ip;
  const limit  = parseInt(settings.daily_identify_limit || '5', 10);
  const count  = await getDailyIdentifyCount(userId, ip);

  if (count >= limit) {
    return res.json({ success: true, fallback: true, message: `Daily plant identification limit (${limit}) reached. Come back tomorrow!`, questions: getFallbackQuestions() });
  }

  const result = await identifyPlant(req.file.path);

  if (result.success) {
    await AIPlantRequest.create({
      user_id: userId, session_id: ip, image_path: req.file.filename,
      plant_name: result.plant_name, confidence: (result.confidence || 0) / 100, care_tips: result.care_tips || '',
    });
    return res.json({
      success: true,
      plant_name:      result.plant_name,
      scientific_name: result.scientific_name,
      confidence:      result.confidence,
      care_tips:       result.care_tips,
      description:     result.description,
    });
  }

  await AIPlantRequest.create({ user_id: userId, session_id: ip, image_path: req.file.filename, plant_name: 'unknown', confidence: 0 });

  return res.json({
    success: true, fallback: true,
    message: "🌱 Our AI couldn't identify this plant. Answer a few questions and we'll estimate the type!",
    questions: getFallbackQuestions(),
  });
}

function getFallbackQuestions() {
  return [
    { id: 'leaf_shape',   question: 'What is the leaf shape?',                    options: ['Round/Oval', 'Long/Narrow', 'Heart-shaped', 'Spiky/Pointed', 'Compound (multiple leaflets)'] },
    { id: 'leaf_color',   question: 'What colour are the leaves?',                options: ['Solid green', 'Dark green', 'Light green', 'Variegated (mixed colours)', 'Purple/Red tones'] },
    { id: 'plant_height', question: 'How tall is the plant approximately?',       options: ['Under 20 cm', '20–50 cm', '50 cm–1 m', 'Over 1 m'] },
    { id: 'flowers',      question: 'Does it have flowers?',                      options: ['Yes, colourful flowers', 'Yes, white flowers', 'No flowers visible', 'Has berries/fruits'] },
  ];
}

function estimatePlantFromAnswers(req, res) {
  const { answers } = req.body;
  if (!answers) return res.status(400).json({ success: false, message: 'Answers are required' });

  const RULES = [
    { match: { leaf_shape: 'Long/Narrow', leaf_color: 'Solid green' }, suggestions: ['Snake Plant (Sansevieria)', 'Dracaena', 'Spider Plant'] },
    { match: { leaf_shape: 'Heart-shaped' },                           suggestions: ['Money Plant (Pothos)', 'Philodendron', 'Heart Leaf Plant'] },
    { match: { leaf_shape: 'Round/Oval', flowers: 'Yes, white flowers' }, suggestions: ['Peace Lily', 'Spathiphyllum', 'Anthurium'] },
    { match: { leaf_color: 'Variegated (mixed colours)' },             suggestions: ['Croton', 'Caladium', 'Golden Pothos'] },
    { match: { plant_height: 'Over 1 m' },                             suggestions: ['Fiddle Leaf Fig', 'Monstera', 'Rubber Plant'] },
    { match: { leaf_shape: 'Spiky/Pointed' },                          suggestions: ['Aloe Vera', 'Agave', 'Bromeliad'] },
    { match: { leaf_shape: 'Compound (multiple leaflets)' },           suggestions: ['Fern', 'Areca Palm', 'Bird of Paradise'] },
    { match: { flowers: 'Yes, colourful flowers' },                    suggestions: ['Hibiscus', 'Bougainvillea', 'Marigold'] },
    { match: { flowers: 'Has berries/fruits' },                        suggestions: ['Tomato Plant', 'Chilli Plant', 'Curry Leaf'] },
  ];

  const CARE = {
    'Snake Plant (Sansevieria)': 'Water every 2–3 weeks. Thrives in low light. Very drought tolerant.',
    'Money Plant (Pothos)':      'Water every 5–7 days. Indirect light. Can grow in water too!',
    'Peace Lily':                'Keep moist. Low-light tolerant. Droops when thirsty — easy to read!',
    'Fiddle Leaf Fig':           'Weekly watering. Bright indirect light. Wipe leaves monthly.',
    'Aloe Vera':                 'Water every 2–3 weeks. Well-draining soil. Bright indirect light.',
    'Fern':                      'Keep consistently moist. High humidity. Avoid direct sun.',
    default: 'Water when the top soil is dry. Provide indirect sunlight. Feed monthly during the growing season.',
  };

  let best = null; let bestScore = -1;
  for (const rule of RULES) {
    const score = Object.entries(rule.match).filter(([k, v]) => answers[k] === v).length;
    if (score > bestScore) { bestScore = score; best = rule; }
  }

  const suggestions = best ? best.suggestions : ['Pothos', 'Philodendron', 'Peace Lily'];
  const primary     = suggestions[0];

  res.json({
    success: true, estimated: true, suggestions, primary,
    care_tips:  CARE[primary] || CARE.default,
    confidence: Math.min(50 + bestScore * 15, 80),
  });
}

module.exports = { chatHandler, identifyHandler, estimatePlantFromAnswers };
