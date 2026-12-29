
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

    const prompt = `You are PureRay AI, an Indian food, medicine, and cosmetic safety scanner. Analyze this ${category || 'product'} image carefully. User question: ${userQuestion || 'Full safety check'}.
Return ONLY valid JSON (no markdown) with exact keys:
{
  "safetyScore": 85,
  "score": 85,
  "verdict": "SAFE",
  "status": "SAFE",
  "riskLevel": "LOW",
  "productName": "Detected Product Name",
  "brand": "Brand Name",
  "category": "${category || 'Medicine'}",
  "batchNumber": "Detected or Not visible",
  "expiryDate": "Detected or Not visible",
  "mfgDate": "Detected or Not visible",
  "fssaiNumber": "Detected or Not applicable",
  "summary": "Clear English safety summary",
  "hindiSummary": "सरल हिंदी में पूरी सुरक्षा रिपोर्ट और सलाह",
  "ingredients": ["item 1", "item 2"],
  "warnings": ["warning if any"],
  "alerts": ["alert if any"],
  "recommendations": ["practical advice"],
  "details": [{"label": "Expiry", "value": "Checked"}, {"label": "Batch", "value": "Checked"}]
}`;

    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
    try {
      const list = await ai.models.list();
      for await (const m of list) {
        const n = (m.name || '').replace('models/', '');
        if (n.includes('flash') && !n.includes('image') && !n.includes('audio') && !n.includes('2.5') && !n.includes('2.0')) {
          modelsToTry.unshift(n);
        }
      }
    } catch {}

    let response;
    let lastError: any;
    for (const model of [...new Set(modelsToTry)]) {
      try {
        response = await ai.models.generateContent({
          model,
          contents: [{ inlineData: { data: cleanBase64, mimeType: mimeType || 'image/jpeg' } }, prompt]
        });
        if (response?.text) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!response?.text) throw lastError || new Error('Model unavailable');
    const cleanJson = response.text.replace(/```json|```/g, '').trim();
    const data = JSON.parse(cleanJson);
    res.json(data);
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Analysis failed' });
  }
});

export default app;
