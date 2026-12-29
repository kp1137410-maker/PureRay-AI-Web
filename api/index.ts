import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '15mb' }));

app.post('/api/analyze', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'API key missing' });
    const ai = new GoogleGenAI({ apiKey });
    const { imageBase64, mimeType, category, userQuestion } = req.body;
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');

    const prompt = `You are PureRay AI, an Indian food, drink, medicine, and cosmetic safety scanner. Analyze this ${category || 'product'} image carefully. Question: ${userQuestion || 'Full safety check'}.
Return ONLY valid JSON (no markdown) matching this exact schema:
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
      contents: [{ inlineData: { data: cleanBase64, mimeType: mimeType || 'image/jpeg' } }, prompt]
    });

    const raw = (response.text || '').replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Analysis failed' });
  }
});

export default app;
