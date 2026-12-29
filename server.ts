import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_MODES = new Set(['product', 'purity']);
const ALLOWED_PRODUCT_CATEGORIES = new Set(['auto', 'food', 'medicine', 'cosmetic']);
const ALLOWED_PURITY_TESTS = new Set([
  'turmeric_metanil',
  'milk_starch',
  'milk_detergent',
  'chilli_dye',
  'honey_syrup',
]);
const MAX_BASE64_BYTES = 10 * 1024 * 1024;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function cleanBase64(raw: string): string {
  const trimmed = raw.trim();
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    return trimmed.slice(commaIdx + 1);
  }
  return trimmed;
}

function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  if (message.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: 'Server API key is not configured. Please check Settings > Secrets.' };
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || message.includes('403')) {
    return { status: 403, message: 'Gemini API key was rejected. Please verify it in Settings > Secrets.' };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return { status: 429, message: 'Service quota reached temporarily. Please wait a moment and try again.' };
  }
  return { status: 502, message: 'Could not complete analysis right now. Please try again with a clearer photo.' };
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    photoQuality: {
      type: 'string',
      enum: ['CLEAR', 'BLURRY', 'DARK', 'IRRELEVANT'],
      description: 'Be STRICT. If the photo is blurry, out of focus, too dark, heavily glared, tiny/cropped so key text or color reaction cannot be verified, or does not show a product/medicine/kitchen test, set BLURRY, DARK, or IRRELEVANT and NEVER guess.',
    },
    verdict: {
      type: 'string',
      enum: ['SAFE', 'CAUTION', 'ALERT', 'UNCLEAR_PHOTO'],
      description: 'Must be UNCLEAR_PHOTO if photoQuality is not CLEAR. Otherwise SAFE (score ~75-100), CAUTION (score ~45-74), or ALERT (score ~0-44). Use non-defamatory neutral wording.',
    },
    safetyScore: {
      type: ['integer', 'null'],
      description: '0 to 100 visual awareness score when photoQuality is CLEAR. Must be null if UNCLEAR_PHOTO.',
    },
    itemCategory: {
      type: 'string',
      enum: ['food', 'drink', 'medicine', 'cosmetic', 'chemical_test', 'unknown'],
    },
    verdictTitleEn: { type: 'string' },
    verdictTitleHi: { type: 'string' },
    itemDetected: { type: 'string' },
    summaryEn: { type: 'string' },
    summaryHi: { type: 'string' },
    packagingDetails: {
      type: 'object',
      properties: {
        brandOrLabel: { type: 'string' },
        fssaiNumber: { type: 'string' },
        fssaiFormatValid: {
          type: 'string',
          enum: ['valid', 'invalid', 'missing', 'not_applicable'],
        },
        batchNumber: { type: 'string' },
        expiryDate: { type: 'string' },
        mrpText: { type: 'string' },
        hologramOrSpellingNotes: { type: 'string' },
      },
      required: [
        'brandOrLabel',
        'fssaiNumber',
        'fssaiFormatValid',
        'batchNumber',
        'expiryDate',
        'mrpText',
        'hologramOrSpellingNotes',
      ],
    },
    ingredientsOrSalts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          roleEn: { type: 'string' },
          roleHi: { type: 'string' },
          concern: { type: 'string', enum: ['low', 'moderate', 'high'] },
        },
        required: ['name', 'roleEn', 'roleHi', 'concern'],
      },
    },
    dietaryStatus: {
      type: 'object',
      properties: {
        vegStatus: {
          type: 'string',
          enum: ['Veg', 'Non-Veg', 'Vegan', 'Unknown', 'N/A'],
        },
        jainFriendly: {
          type: 'string',
          enum: ['Yes', 'No', 'Check Label', 'N/A'],
        },
        halalStatus: {
          type: 'string',
          enum: ['Certified', 'Unclear', 'Check Label', 'N/A'],
        },
        noteEn: { type: 'string' },
        noteHi: { type: 'string' },
      },
      required: ['vegStatus', 'jainFriendly', 'halalStatus', 'noteEn', 'noteHi'],
    },
    healthAlerts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          condition: { type: 'string', enum: ['diabetes', 'blood_pressure', 'allergy'] },
          labelEn: { type: 'string' },
          labelHi: { type: 'string' },
          status: { type: 'string', enum: ['safe', 'caution', 'alert', 'unknown'] },
          detailEn: { type: 'string' },
          detailHi: { type: 'string' },
        },
        required: ['condition', 'labelEn', 'labelHi', 'status', 'detailEn', 'detailHi'],
      },
    },
    checks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          labelEn: { type: 'string' },
          labelHi: { type: 'string' },
          status: { type: 'string', enum: ['pass', 'fail', 'warn'] },
          detailEn: { type: 'string' },
          detailHi: { type: 'string' },
        },
        required: ['labelEn', 'labelHi', 'status', 'detailEn', 'detailHi'],
      },
    },
    evidenceBox: {
      type: 'object',
      properties: {
        exactObservations: {
          type: 'array',
          items: { type: 'string' },
          description: 'List the EXACT words, numbers, license codes, dates, symbols, or color/foam cues directly observed in the photo.',
        },
        guidelineSource: {
          type: 'string',
          description: 'Official guideline source name, e.g., FSSAI Labelling & Display Regulations 2020 / FSSAI DART Manual / CDSCO Packaging Guidance.',
        },
        guidelineRefEn: { type: 'string' },
        guidelineRefHi: { type: 'string' },
        verificationTipEn: { type: 'string' },
        verificationTipHi: { type: 'string' },
      },
      required: [
        'exactObservations',
        'guidelineSource',
        'guidelineRefEn',
        'guidelineRefHi',
        'verificationTipEn',
        'verificationTipHi',
      ],
    },
    redFlags: {
      type: 'array',
      items: { type: 'string' },
    },
    nextStepsEn: {
      type: 'array',
      items: { type: 'string' },
    },
    nextStepsHi: {
      type: 'array',
      items: { type: 'string' },
    },
    shouldReport: { type: 'boolean' },
    authorityType: { type: 'string', enum: ['FSSAI', 'CDSCO', 'BOTH'] },
  },
  required: [
    'photoQuality',
    'verdict',
    'safetyScore',
    'itemCategory',
    'verdictTitleEn',
    'verdictTitleHi',
    'itemDetected',
    'summaryEn',
    'summaryHi',
    'packagingDetails',
    'ingredientsOrSalts',
    'dietaryStatus',
    'healthAlerts',
    'checks',
    'evidenceBox',
    'redFlags',
    'nextStepsEn',
    'nextStepsHi',
    'shouldReport',
    'authorityType',
  ],
};

const COMPLAINT_SCHEMA = {
  type: 'object',
  properties: {
    subjectEn: { type: 'string' },
    subjectHi: { type: 'string' },
    authorityName: { type: 'string' },
    bodyEn: { type: 'string' },
    bodyHi: { type: 'string' },
    checklistItems: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['subjectEn', 'subjectHi', 'authorityName', 'bodyEn', 'bodyHi', 'checklistItems'],
};

const PURITY_PROMPTS: Record<string, string> = {
  turmeric_metanil: `FSSAI DART Turmeric & Spices Test (Water + optional Lemon Juice).
Look for:
- Pure: powder settles cleanly to the bottom; water above stays pale light yellow and clear.
- Adulteration indicator (Metanil Yellow / chalk / starch): vivid neon-yellow opaque/cloudy water, trailing dye streaks, sudden pink/magenta change with lemon/acid, or thick foamy scum.
Cite "FSSAI DART Manual — Spices & Condiments (Metanil Yellow Test)" in evidenceBox.guidelineSource.`,

  milk_starch: `FSSAI DART Milk / Paneer / Khoya Starch Test (Betadine / Iodine drops).
Look for:
- Pure: stays pale brownish-yellow or creamy tint.
- Adulteration indicator (added starch): shifts distinctly blue, purple/violet, or blue-black.
Cite "FSSAI DART Manual — Milk & Milk Products (Test for Starch)" in evidenceBox.guidelineSource.`,

  milk_detergent: `FSSAI DART Milk Detergent Foam & Slanted Plate Dilution Test.
Look for:
- Pure: milk drop on slanted surface leaves a smooth white trail; bottle foam is thin and settles down rapidly.
- Adulteration indicator: thick, persistent soapy lather after 30s (detergent indicator) or watery drop running straight down with almost no white trail (added water).
Cite "FSSAI DART Manual — Milk & Milk Products (Detergent & Dilution Check)" in evidenceBox.guidelineSource.`,

  chilli_dye: `FSSAI DART Red Chilli / Sweets Artificial Dye Test (Rhodamine-B / Sudan dye / brick powder).
Look for:
- Pure: chilli powder mostly floats gently on top while water underneath stays clear with very faint tint.
- Adulteration indicator: vivid pink/red dye streaks falling downward, neon-red stained water, or heavy gritty brick/sand sediment at bottom.
Cite "FSSAI DART Manual — Artificial Colours & Brick Powder Check" in evidenceBox.guidelineSource.`,

  honey_syrup: `FSSAI DART Honey Added Sugar Syrup Test (Cool Water Glass).
Look for:
- Pure: sinks straight down as a dense unbroken amber lump/ribbon without dissolving immediately.
- Adulteration indicator: dissolves fast, clouds water, or spreads milky/hazy filaments while sinking.
Cite "FSSAI DART Manual — Sugar & Honey (Added Syrup Screening)" in evidenceBox.guidelineSource.`,
};

function buildAnalysisInstruction(mode: string, subType?: string): string {
  const legalRules = `
CRITICAL LEGAL & SAFETY RULES:
1. NEVER guess on blurry, dark, glared, heavily cropped, or irrelevant photos! If you cannot clearly read the packaging or observe the color/foam test, set photoQuality="BLURRY"|"DARK"|"IRRELEVANT", verdict="UNCLEAR_PHOTO", safetyScore=null, and politely ask the user to retake in bright daylight.
2. NEVER make defamatory accusations against any brand or manufacturer (do NOT say "Brand X is a fraud/criminal/fake company"). Use objective, legally safe phrasing: "visual indicator suggests...", "printed format differs from standard...", "worth verifying on FoSCoS portal / with pharmacist".
3. Always state clearly that this is a visual awareness screening and NOT a certified laboratory test or medical diagnosis.
4. Populate evidenceBox.exactObservations ONLY with words, digits, codes, symbols, or colors truly visible in the image. Never fabricate FSSAI numbers, batch codes, or ingredients.
5. Write simple, warm, easy-to-understand English and everyday Hindi (Devanagari).`;

  if (mode === 'purity' && subType && PURITY_PROMPTS[subType]) {
    return `You are PureRay AI, a trustworthy Indian household food purity guide based on official FSSAI DART home screening procedures.
${PURITY_PROMPTS[subType]}
${legalRules}
Set itemCategory="chemical_test", dietaryStatus vegStatus="N/A", jainFriendly="N/A", halalStatus="N/A", and leave ingredientsOrSalts as an empty array (or list the tested item + reagent). Provide 3 concise healthAlerts marked "unknown" with brief practical context (or food-safety note). Give a fair 0–100 safetyScore ONLY when the test glass/bowl reaction is clearly visible.`;
  }

  return `You are PureRay AI, an objective Indian household Product & Medicine X-Ray visual screening assistant (inspired by Google Lens & Yuka).
Target focus: ${subType === 'medicine' ? 'Medicine strip / blister / bottle / box' : subType === 'cosmetic' ? 'Cosmetic / personal care label' : subType === 'food' ? 'Packaged food / drink / spice' : 'Auto-detect food, drink, cosmetic, or medicine strip'}.
Inspect carefully:
1. **0–100 Safety Score**: Evaluate packaging trust cues (clarity, FSSAI/CDSCO license format, spelling, expiry/batch legibility) + visible ingredient profile (sugar/salt/palm oil/artificial colors/preservatives) when visible. High score (75–100) for clean transparent labels with no concerning visual cues; Caution (45–74) for moderate sugar/sodium/additives or missing cues; Alert (0–44) for strong visual red flags (expired, tampered/overwritten date, malformed 14-digit FSSAI format, suspicious misspellings, severe additive load).
2. **Packaging & Codes**: Brand/label name, exact 14-digit FSSAI license check (count digits if visible — valid format is strictly 14 digits; mark fssaiFormatValid="valid"|"invalid"|"missing"|"not_applicable" for medicines/cosmetics), Batch No., Expiry/Best Before, MRP, and hologram/embossing/spelling notes.
3. **Ingredients / Active Salts**: List up to 8 key ingredients or medicine salts visible with plain-language roleEn/roleHi and concern level ("low" | "moderate" | "high").
4. **Dietary Status**: Check Veg (green dot), Non-Veg (brown triangle/dot), Vegan, Jain-friendly (check onion/garlic/root veg/gelatin/honey/animal enzymes if readable), and Halal certification logo if printed.
5. **Health Alerts (EXACTLY 3 items)**: Always return 3 concise alerts covering:
   - condition: "diabetes" (sugar / refined carbs / syrups / medicine sugar base)
   - condition: "blood_pressure" (sodium / salt / preservatives / NSAID/decongestant caution for medicines)
   - condition: "allergy" (nuts, milk/dairy, gluten/wheat, soy, sulfites, artificial colors, or common drug allergies / Rx warning)
   Set status to "unknown" if ingredient list is not visible in this photo.
6. **Evidence Box**: Quote exact visible text, license digits, batch/expiry strings, and cite the matching guideline source ("FSSAI Labelling & Display Regulations 2020", "CDSCO Drugs & Cosmetics Labelling Rules", or "FSSAI Packaging & Hygiene Guidance").
${legalRules}`;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '14mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { mode, productCategory, testType, imageBase64, mimeType, notes } = req.body ?? {};

      if (typeof mode !== 'string' || !ALLOWED_MODES.has(mode)) {
        return res.status(400).json({ error: 'Invalid scan mode.' });
      }
      if (mode === 'purity' && (typeof testType !== 'string' || !ALLOWED_PURITY_TESTS.has(testType))) {
        return res.status(400).json({ error: 'Invalid kitchen reaction test selected.' });
      }
      const safeProdCat =
        typeof productCategory === 'string' && ALLOWED_PRODUCT_CATEGORIES.has(productCategory)
          ? productCategory
          : 'auto';

      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        return res.status(400).json({ error: 'Please capture or upload a photo first.' });
      }
      if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
        return res.status(400).json({ error: 'Unsupported image format. Please use JPG, PNG, or WebP.' });
      }

      const cleanData = cleanBase64(imageBase64);
      if (estimateBase64Bytes(cleanData) > MAX_BASE64_BYTES) {
        return res.status(413).json({ error: 'Image is too large. Please upload a photo smaller than 10 MB.' });
      }

      const extraNotes =
        typeof notes === 'string' && notes.trim()
          ? `\nUser note: ${notes.trim().slice(0, 400)}`
          : '';
      const systemInstruction = buildAnalysisInstruction(
        mode,
        mode === 'purity' ? testType : safeProdCat
      );
      const ai = getAiClient();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanData,
          },
          {
            type: 'text',
            text: `Inspect this image thoroughly and return structured JSON matching the schema. Be strict about photo clarity—if blurry/dark/irrelevant, return UNCLEAR_PHOTO with safetyScore null.${extraNotes}`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'No analysis was returned. Please try again with a clearer photo.' });
      }

      const parsed = JSON.parse(rawText);
      return res.json({ result: parsed });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/complaint', async (req, res) => {
    try {
      const {
        itemName,
        authorityType,
        verdict,
        summaryEn,
        redFlags,
        packagingDetails,
        shopName,
        cityState,
        purchaseDate,
        additionalDetails,
        complainantName,
      } = req.body ?? {};

      const safeItem =
        typeof itemName === 'string' && itemName.trim()
          ? itemName.trim().slice(0, 150)
          : 'Suspected food or medicine item';
      const safeAuthority =
        authorityType === 'CDSCO' || authorityType === 'BOTH' ? authorityType : 'FSSAI';
      const safeShop = typeof shopName === 'string' ? shopName.trim().slice(0, 150) : '';
      const safeCity = typeof cityState === 'string' ? cityState.trim().slice(0, 150) : '';
      const safeDate = typeof purchaseDate === 'string' ? purchaseDate.trim().slice(0, 40) : '';
      const safeName = typeof complainantName === 'string' ? complainantName.trim().slice(0, 100) : '';
      const safeExtra = typeof additionalDetails === 'string' ? additionalDetails.trim().slice(0, 600) : '';
      const safeSummary = typeof summaryEn === 'string' ? summaryEn.trim().slice(0, 500) : '';
      const safeFlags = Array.isArray(redFlags)
        ? redFlags.filter((f): f is string => typeof f === 'string').slice(0, 8)
        : [];
      const safePack = packagingDetails && typeof packagingDetails === 'object' ? packagingDetails : {};

      const prompt = `Draft an official, polite, factual, non-defamatory consumer inspection request / complaint for India.
Target Authority: ${
        safeAuthority === 'CDSCO'
          ? 'Central Drugs Standard Control Organization (CDSCO) / State Drug Controller'
          : safeAuthority === 'BOTH'
            ? 'Food Safety and Standards Authority of India (FSSAI) & State Drug Controller (CDSCO)'
            : 'Food Safety and Standards Authority of India (FSSAI - Food Safety Connect)'
      }
Item: ${safeItem}
Initial Visual Screening: ${typeof verdict === 'string' ? verdict : 'ALERT'}
Observations: ${safeSummary || safeExtra || 'Observed packaging/purity indicator requiring official inspection'}
Specific Indicators: ${safeFlags.length ? safeFlags.join('; ') : 'User-reported concern'}
Packaging Details: Label=${safePack.brandOrLabel || 'N/A'}, FSSAI=${safePack.fssaiNumber || 'N/A'}, Batch=${safePack.batchNumber || 'N/A'}, Expiry=${safePack.expiryDate || 'N/A'}, MRP=${safePack.mrpText || 'N/A'}
Seller: ${safeShop || '[Insert Shop Name / Online Seller]'}
City/State: ${safeCity || '[Insert City, State, Pincode]'}
Purchase Date: ${safeDate || '[Insert Date of Purchase]'}
Name: ${safeName || '[Your Full Name]'}
Extra Notes: ${safeExtra || 'None'}

Frame the complaint as a polite request for official sampling and verification (never state unproven criminal guilt). Include both English (bodyEn) and formal Hindi (bodyHi) referencing foscos.fssai.gov.in / helpline 1800-11-2100 (or cdsco.gov.in for medicines) plus an evidence checklist.`;

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Draft factual, polite, legally safe Indian consumer safety complaints in English and Hindi (Devanagari). Use square brackets for missing user info. Never invent license numbers or defamatory accusations.',
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: COMPLAINT_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Could not generate the complaint draft. Please try again.' });
      }

      const draft = JSON.parse(rawText);
      return res.json({ draft });
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PureRay AI v1.0 server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
