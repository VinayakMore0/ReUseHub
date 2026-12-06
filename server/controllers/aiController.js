const Item = require('../models/Item');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { generate, isConfigured } = require('../utils/gemini');

const CATEGORIES = ['Books', 'Electronics', 'Stationery', 'Lab Equipment', 'Clothing', 'Furniture', 'Sports', 'Hostel Essentials', 'Other'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

const clean = (value, max) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);

// GET /api/ai/status
const getStatus = (req, res) => res.json({ enabled: isConfigured() });

// POST /api/ai/listing-assist   (multipart: optional "image", optional "hint")
// Looks at the photo and/or the seller's note and drafts the listing fields.
const listingAssist = asyncHandler(async (req, res) => {
  const hint = clean(req.body.hint, 200);
  if (!req.file && !hint) throw new AppError('Add a photo or type a few words about the item first', 400);

  const parts = [{
    text: `Draft a second-hand listing for a college marketplace in India.
Return JSON with exactly these keys:
{"title": string (max 80 chars), "category": one of ${JSON.stringify(CATEGORIES)}, "condition": one of ${JSON.stringify(CONDITIONS)},
"author": string (the author if it is a book, otherwise ""), "description": string (2 to 4 plain sentences describing only what you can see or were told; never invent damage, specs or edition),
"suggestedPrice": integer (a fair used price in Indian rupees, or 0 if you cannot tell), "priceReason": string (one short sentence)}
${hint ? `The seller wrote: "${hint}"` : 'There is no seller note.'}`,
  }];
  if (req.file) parts.push({ inlineData: { mimeType: req.file.mimetype, data: req.file.buffer.toString('base64') } });

  const out = await generate({
    system: 'You write short, honest listings for students selling or giving away books, electronics, stationery, lab gear, clothing, furniture, sports gear and hostel items. Reply with JSON only.',
    parts,
    temperature: 0.3,
  });

  const price = Math.round(Number(out.suggestedPrice));
  res.json({
    title: clean(out.title, 100),
    category: CATEGORIES.includes(out.category) ? out.category : 'Other',
    condition: CONDITIONS.includes(out.condition) ? out.condition : 'Good',
    author: clean(out.author, 80),
    description: clean(out.description, 1000),
    suggestedPrice: Number.isFinite(price) ? Math.min(Math.max(price, 0), 100000) : 0,
    priceReason: clean(out.priceReason, 200),
  });
});

// POST /api/ai/search   { query }
// Turns "cheap first year physics book" into search filters.
const smartSearch = asyncHandler(async (req, res) => {
  const query = clean(req.body.query, 200);
  if (query.length < 3) throw new AppError('Type a little more so the AI can help', 400);

  const out = await generate({
    system: 'You convert a student\'s request into filters for a campus marketplace search. Reply with JSON only.',
    parts: [{
      text: `Request: "${query}"
Return JSON with exactly these keys:
{"search": string (at most 3 important keywords, or ""), "category": one of ${JSON.stringify(CATEGORIES)} or "",
"type": "donate" | "exchange" | "sell" | "" (use "donate" for free things, "sell" for buying, "exchange" for swapping),
"maxPrice": number (0 if no budget is mentioned), "summary": string (under 12 words describing what you looked for)}`,
    }],
    temperature: 0.1,
  });

  const maxPrice = Math.round(Number(out.maxPrice));
  res.json({
    search: clean(out.search, 60),
    category: CATEGORIES.includes(out.category) ? out.category : '',
    type: ['donate', 'exchange', 'sell'].includes(out.type) ? out.type : '',
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? Math.min(maxPrice, 1000000) : 0,
    summary: clean(out.summary, 100),
  });
});

// POST /api/ai/request-message   { itemId, mode }
const requestMessage = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.body.itemId).populate('owner', 'name');
  if (!item) throw new AppError('Item not found', 404);

  const mode = ['receive', 'buy', 'exchange'].includes(req.body.mode) ? req.body.mode : 'receive';
  const intent = {
    receive: 'asking if they can have it for free and explaining they would make good use of it',
    buy: 'saying they would like to buy it at the listed price and can pay in person',
    exchange: 'saying they would like to swap and will describe their offer separately',
  }[mode];

  const out = await generate({
    system: 'You write short, friendly messages between college students. Reply with JSON only.',
    parts: [{
      text: `Write a message from ${req.user.name} to ${item.owner.name} about the listing "${item.title}", ${intent}.
Keep it to 1 or 2 sentences, under 280 characters, polite and natural. Do not invent facts about the sender.
Return JSON: {"message": string}`,
    }],
    temperature: 0.7,
  });

  res.json({ message: clean(out.message, 480) });
});

module.exports = { getStatus, listingAssist, smartSearch, requestMessage };
