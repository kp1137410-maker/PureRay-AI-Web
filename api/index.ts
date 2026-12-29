
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '15mb' }));

app.post('/api/analyze', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'API key missing' });
    const ai = new GoogleGenAI({ apiKey });
    const { imageBase64, mimeType, category, userQuestion, mode } = req.body;
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const prompt = `Analyze this ${category || 'product'} image for safety, expiry date, batch number, FSSAI/drug license, ingredients, and adulteration cues. Question: ${userQuestion || 'Full safety check'}. Mode: ${mode || 'scan'}. Respond strictly in clean JSON with fields: score (0-100), status ("SAFE" | "CAUTION" | "AVOID"), title, summary, hindiSummary, alerts (array of strings), details (array of {label, value}).`;

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ inlineData: { data: cleanBase64, mimeType: mimeType || 'image/jpeg' } }, prompt]
      });
    } catch {
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-lite',
        contents: [{ inlineData: { data: cleanBase64, mimeType: mimeType || 'image/jpeg' } }, prompt]
      });
    }

    const raw = (response.text || '').replace(/```json|```/g, '').trim();
    try {
      res.json(JSON.parse(raw));
    } catch {
      res.json({ score: 75, status: 'CAUTION', title: 'Scan Complete', summary: raw, hindiSummary: raw, alerts: [], details: [] });
    }
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Analysis failed' });
  }
});

export default app;
