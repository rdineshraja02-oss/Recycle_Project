const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Prediction = require('../models/Prediction');
const { auth } = require('./auth');
const { GoogleGenAI } = require('@google/genai');

// Make sure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Setup multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    cb(null, `img-${Date.now()}${path.extname(file.originalname)}`);
  }
});
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// AI classification logic using official SDK
const classifyWithGemini = async (base64Data, mimeType, cnnPrediction, cnnConfidence, languageCode) => {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY");

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

  const langMap = {
    'en': 'English',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'pt': 'Portuguese',
    'hi': 'Hindi',
    'zh': 'Chinese',
    'ja': 'Japanese',
    'ko': 'Korean',
    'ar': 'Arabic',
    'ru': 'Russian',
    'it': 'Italian',
    'nl': 'Dutch',
    'tr': 'Turkish',
    'id': 'Indonesian',
    'ta': 'Tamil',
    'te': 'Telugu',
    'ml': 'Malayalam'
  };

  let promptContext = "Analyze this image of waste and classify it for recycling.";
  if (languageCode && languageCode !== 'en') {
    const langName = langMap[languageCode] || languageCode;
    promptContext += `\nCRITICAL: You MUST natively translate the ENTIRE response securely into the specified language "${langName}". All JSON data outputs including titles, guidelines, descriptions, explanations, and steps MUST be strictly in "${langName}". Do NOT reply in English.`;
  }
  
  if (cnnPrediction) {
    promptContext += `\nA local CNN model has initially classified this image as "${cnnPrediction}" with ${cnnConfidence}% confidence. CRITICAL: the CNN model is often wrong for non-waste images. If the image is a person, face, scenery, or not waste, COMPLETELY IGNORE the CNN classification and output "Not Waste".`;
  }

  const prompt = `${promptContext}
CRITICAL INSTRUCTION: If the image clearly DOES NOT depict waste, garbage, or recyclable materials (e.g., a person, animal, scenery), OR if it depicts waste that DOES NOT strictly belong to one of the 7 allowed categories below (e.g., clothing, textiles, wood, rubber, construction debris), you MUST set "predicted_class" to exactly "Not Waste" and fill other string fields with "N/A" and arrays with empty arrays. Do NOT force clothing or textiles into "Plastic". You must still provide an "explanation" about why it is not in the allowed categories. Do NOT agree with the CNN if the image is not applicable.
Respond ONLY with a JSON object in this exact format, with no markdown code block wrappers:
{
  "predicted_class": "Not Waste" | "Plastic" | "Paper" | "Glass" | "Metal" | "Organic" | "E-Waste" | "Hazardous",
  "item_name": "<specific name of the object in the image, e.g. Battery, Phone, Banana Peel, Cardboard Box>",
  "confidence_score": <number between 0-100>,
  "recycling_bin": "<description of which bin to use>",
  "environmental_impact": "<brief description of environmental impact>",
  "safe_disposal_steps": ["1. <step 1>", "2. <step 2>"],
  "recycling_steps": ["1. <step 1>", "2. <step 2>"],
  "recycling_methods": [
    {"title": "<title of recycling method>", "explanation": "<simple explanation>"}
  ],
  "recommended_method": {
    "title": "<best recommended method title>",
    "reason": "<explanation of why this is the best method for the user>"
  },
  "explanation": "<brief conversational explanation of why it was classified this way>"
}
${(languageCode && languageCode !== 'en') ? `\nCRITICAL ENFORCEMENT: EVERY SINGLE TRANSLATABLE FIELD IN THE JSON ABOVE MUST BE WRITTEN IN ${langMap[languageCode] || languageCode}.` : ''}`;

  let attempt = 0;
  const maxAttempts = 3;
  let response;

  while (attempt < maxAttempts) {
    try {
      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          prompt,
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          }
        ]
      });
      break; // success
    } catch (error) {
      const errMsg = error.message || "";
      if (errMsg.includes('503') || errMsg.includes('429') || errMsg.includes('overloaded') || errMsg.includes('high demand')  || errMsg.includes('RESOURCE_EXHAUSTED')) {
        attempt++;
        if (attempt >= maxAttempts) throw error;
        console.log(`Gemini API high demand, retrying attempt ${attempt}...`);
        await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
      } else {
        throw error;
      }
    }
  }

  const msgContent = response.text;
  
  // Extract JSON from markdown if needed
  let jsonStr = msgContent;
  if (jsonStr.includes('```json')) {
    jsonStr = jsonStr.split('```json')[1].split('```')[0].trim();
  } else if (jsonStr.includes('```')) {
    jsonStr = jsonStr.split('```')[1].split('```')[0].trim();
  }
  
  let parsedResult = JSON.parse(jsonStr);
  
  // Safeguard: If the AI tried to say it's not waste but got stuck on the CNN's class
  const isNotWasteText = (text) => text && typeof text === 'string' && (text.includes('N/A') || text.toLowerCase().includes('not waste') || text.toLowerCase().includes('not of recyclable'));
  
  if (parsedResult.predicted_class !== "Not Waste") {
    if (parsedResult.confidence_score === 0 || isNotWasteText(parsedResult.recycling_bin)) {
      parsedResult.predicted_class = "Not Waste";
    }
  }

  return parsedResult;
};


// Main classify endpoint (handles upload + AI classification)
router.post('/classify', auth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image provided' });
    }

    // 1. Convert local file to base64 for the AI
    const fileBuffer = fs.readFileSync(req.file.path);
    const base64Image = fileBuffer.toString('base64');
    
    // 2. The public URL to access the image (served statically)
    const host = req.protocol + '://' + req.get('host');
    const imageUrl = `${host}/uploads/${req.file.filename}`;

    // 3. Classify with AI
    const cnnPrediction = req.body.cnnPrediction;
    const cnnConfidence = req.body.cnnConfidence;
    const language = req.body.language || 'en';
    console.log("Analyzing with language requested:", language);
    const predictionResult = await classifyWithGemini(base64Image, req.file.mimetype, cnnPrediction, cnnConfidence, language);
    
    // Sanitize prediction data before saving to MongoDB
    let sanitizedMethods = [];
    if (Array.isArray(predictionResult.recycling_methods)) {
      sanitizedMethods = predictionResult.recycling_methods.map(m => {
        if (typeof m === 'string') return { title: m, explanation: '' };
        return { title: m?.title || 'Method', explanation: m?.explanation || '' };
      });
    }

    let sanitizedRecommended = { title: '', reason: '' };
    if (typeof predictionResult.recommended_method === 'string') {
      sanitizedRecommended.title = predictionResult.recommended_method;
    } else if (predictionResult.recommended_method) {
      sanitizedRecommended.title = predictionResult.recommended_method.title || '';
      sanitizedRecommended.reason = predictionResult.recommended_method.reason || '';
    }

    // 4. Save Prediction to MongoDB
    const newPrediction = new Prediction({
      userId: req.user.id,
      image_url: imageUrl,
      predicted_class: predictionResult.predicted_class || 'Not Waste',
      item_name: predictionResult.item_name || 'N/A',
      confidence_score: Number(predictionResult.confidence_score) || 0,
      recycling_info: {
        recycling_bin: predictionResult.recycling_bin || '',
        environmental_impact: predictionResult.environmental_impact || '',
        safe_disposal_steps: Array.isArray(predictionResult.safe_disposal_steps) ? predictionResult.safe_disposal_steps : [],
        recycling_steps: Array.isArray(predictionResult.recycling_steps) ? predictionResult.recycling_steps : [],
        recycling_methods: sanitizedMethods,
        recommended_method: sanitizedRecommended,
      },
      chat_response: predictionResult.explanation || ''
    });
    
    await newPrediction.save();

    // Link to User
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user.id, { $push: { predictions: newPrediction._id } });

    // 5. Return success
    res.json({
      ...predictionResult,
      id: newPrediction._id,
      image_url: imageUrl
    });

  } catch (err) {
    console.error("Classification error:", err);
    let errorMsg = err.message || "Unknown error";
    
    try {
      if (typeof err.message === 'string' && err.message.includes('{')) {
        const parsed = JSON.parse(err.message.substring(err.message.indexOf('{')));
        if (parsed?.error?.code === 429 || parsed?.error?.status === 'RESOURCE_EXHAUSTED' || parsed?.error?.message?.includes('exceeded your current quota')) {
          errorMsg = "Gemini API Quota Exceeded. Please check your API key and billing details.";
        } else if (parsed?.error?.message) {
          errorMsg = parsed.error.message;
        }
      }
    } catch (e) {
      if (err.message && (err.message.includes('429') || err.message.includes('quota') || err.message.includes('RESOURCE_EXHAUSTED'))) {
        errorMsg = "Gemini API Quota Exceeded. Please check your API key and billing details.";
      }
    }

    res.status(500).json({ error: errorMsg });
  }
});

module.exports = router;
