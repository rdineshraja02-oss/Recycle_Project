const express = require('express');
const router = express.Router();
const ChatHistory = require('../models/Chat');

const { GoogleGenAI } = require('@google/genai');

// Setup for Google Gemini
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Get user chat history
router.get('/history/:userId', async (req, res) => {
  try {
    const chat = await ChatHistory.findOne({ userId: req.params.userId });
    res.json({ messages: chat ? chat.messages : [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Add message and stream response from Lovable AI Gateway
router.post('/', async (req, res) => {
  const { messages, language, userId } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Messages are required' });
  }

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
  const langName = langMap[language] || language;

  const langInstruction = language && language !== "en"
    ? `IMPORTANT: Always respond in ${langName} language.`
    : "";

  const systemMessage = {
    role: "system",
    content: `You are RecycAI, a friendly and knowledgeable sustainability assistant. You help users understand waste classification, recycling best practices, environmental impact, and sustainable living tips. Keep responses concise, educational, and actionable. Use markdown formatting for clarity. ${langInstruction}`
  };

  const aiMessages = [systemMessage, ...messages];

  try {
    // 1. If user is authenticated, save the user message to DB
    if (userId) {
      const userMessage = messages[messages.length - 1]; 
      await ChatHistory.findOneAndUpdate(
        { userId },
        { 
          $push: { 
            messages: { role: userMessage.role, content: userMessage.content, timestamp: new Date() } 
          } 
        },
        { upsert: true, new: true }
      );
    }

    // 2. Init Google Gen AI Client
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: "Missing GEMINI_API_KEY in backend/.env" });
    }
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

    // Format messages for google sdk
    // Google expects { role: 'user'|'model', parts: [{text: '...'}] }
    // our history is 'user' | 'assistant'
    const formattedMessages = aiMessages.map(m => ({
      role: m.role === 'assistant' ? 'model' : m.role === 'system' ? 'user' : m.role,
      parts: [{ text: m.content }]
    }));

    // The system prompt must be passed via systemInstruction or as the first user message if systemInstruction isn't used
    // We already prepended it as a 'system' (mapped to 'user') message above, but let's shift it and use systemInstruction for better reliability with Gemini 3.
    const sysMsg = formattedMessages.shift();
    
    // 3. Setup Response Stream for frontend SSE (Server Sent Events)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // 4. Call Google Gemini SDK with stream
    let assistantResponse = '';
    
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash", // updated to a stable/current model string
      contents: formattedMessages,
      config: {
        systemInstruction: sysMsg.parts[0].text,
        temperature: 0.7,
      }
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        assistantResponse += chunk.text;
        // The frontend expects Lovable/OpenAI format: `data: {"choices":[{"delta":{"content":"..."}}]}`
        const payload = {
            choices: [{
                delta: { content: chunk.text }
            }]
        };
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();

    // 5. Save the complete assistant response to DB
    if (userId && assistantResponse) {
      const chatDoc = await ChatHistory.findOneAndUpdate(
        { userId },
        { 
          $push: { 
            messages: { role: 'assistant', content: assistantResponse, timestamp: new Date() } 
          } 
        },
        { new: true }
      );
      
      const User = require('../models/User');
      await User.findByIdAndUpdate(userId, { chatHistory: chatDoc._id });
    }

  } catch (err) {
    console.error("chat error:", err);
    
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
    
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
      res.end();
    } else {
      res.status(500).json({ error: errorMsg });
    }
  }
});

module.exports = router;
