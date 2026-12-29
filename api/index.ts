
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
    const prompt = `Analyze this ${category || 'product'} image for safety, expiry date, batch number, FSSAI/drug license, ingredients, and adulteration cues. Question: ${userQuestion || 'Full check'}. Return strictly valid JSON with: safetyScore (0-100), riskLevel ("LOW"|"MEDIUM"|"HIGH"), productName, summaryEn, summaryHi, findings (array of strings), warnings (array of strings), fssaiOrLicense, expiryStatus, batchNumber.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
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
