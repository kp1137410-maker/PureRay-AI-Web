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
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { inlineData: { data: imageBase64.replace(/^data:[^;]+;base64,/, ''), mimeType: mimeType || 'image/jpeg' } },
        `Analyze this ${category || 'product'} image for safety, expiry, batch/FSSAI, ingredients, and adulteration cues. Question: ${userQuestion || 'Full check'}. Mode: ${mode || 'scan'}. Return clear JSON.`
      ]
    });
    res.json({ result: response.text });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Analysis failed' });
  }
});

export default app;
