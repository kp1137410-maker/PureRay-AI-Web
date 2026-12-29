import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '20mb' }));

app.post('/api/analyze', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'API key missing' });
    const ai = new GoogleGenAI({ apiKey });

    const body = req.body || {};
    const rawImg = body.imageBase64 || body.image || body.base64 || body.data || body.file || '';
    if (!rawImg || typeof rawImg !== 'string') {
      return res.status(400).json({ error: 'No image received: keys=' + Object.keys(body).join(',') });
    }

    const mimeMatch = rawImg.match(/^data:([^;]+);base64,/);
    const mimeType = body.mimeType || (mimeMatch ? mimeMatch[1] : 'image/jpeg');
    const cleanBase64 = rawImg.replace(/^data:[^;]+;base64,/, '');

    const prompt = `You are PureRay AI, an Indian food, drink, medicine, and cosmetic safety scanner. Analyze this ${body.category || body.itemCategory || 'product'} image carefully. Question: ${body.userQuestion || body.question || 'Full safety check'}.
Return ONLY valid JSON matching this exact schema:
{
  "photoQuality": "CLEAR",
  "verdict": "SAFE",
  "safetyScore": 85,
  "itemCategory": "medicine",
  "verdictTitleEn": "Safe to Use - Valid Label",
  "verdictTitleHi": "सुरक्षित - लेबल और विवरण सही हैं",
  "itemDetected": "Product Name",
  "summaryEn": "Detailed English analysis of label, expiry, batch, and safety.",
  "summaryHi": "सरल हिंदी में पूरी सुरक्षा जांच, एक्सपायरी और सलाह।",
  "packagingDetails": {
    "brandOrLabel": "Brand Name",
    "fssaiNumber": "Not applicable or number",
    "fssaiFormatValid": "not applicable",
    "batchNumber": "Batch number or Not visible",
    "expiryDate": "Expiry date or Not visible",
    "mrpText": "MRP or Not visible",
    "hologramOrSpellingNotes": "Packaging print and spelling look authentic."
  },
  "ingredientsOrSalts": [
    { "name": "Active Ingredient", "roleEn": "Primary role", "roleHi": "मुख्य कार्य", "concern": "low" }
  ],
  "dietaryStatus": {
    "vegStatus": "Unknown",
    "jainFriendly": "Check Label",
    "halalStatus": "Unclear",
    "noteEn": "Dietary note",
    "noteHi": "आहार संबंधी जानकारी"
  },
  "healthAlerts": [
    { "condition": "general", "labelEn": "Usage Note", "labelHi": "उपयोग निर्देश", "status": "safe", "detailEn": "Follow dosage.", "detailHi": "निर्देशानुसार उपयोग करें।" }
  ],
  "checks": [
    { "labelEn": "Expiry & Batch", "labelHi": "एक्सपायरी और बैच", "status": "pass", "detailEn": "Checked from image.", "detailHi": "फोटो से जांच की गई।" }
  ],
  "evidenceBox": {
    "exactObservations": ["Clear text visible on strip/pack"]
  }
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      config: { responseMimeType: 'application/json' },
      contents: [{ inlineData: { data: cleanBase64, mimeType } }, prompt]
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json(parsed);
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Analysis failed' });
  }
});

export default app;
