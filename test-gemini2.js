const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: __dirname + '/backend/.env' });

async function test() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  
  const prompt = `Information about the waste:
Detected Class: Plastic
Confidence: 95%

Based on this, classify the waste and provide the following details:
1. Which specific recycling bin it belongs to
2. Its environmental impact if not disposed of properly
3. Safe disposal steps
4. Recycling steps
5. Alternative recycling methods
6. A brief conversational explanation

Respond ONLY with a JSON object in this exact format, with no markdown code block wrappers:
{
  "predicted_class": "Plastic" | "Paper" | "Glass" | "Metal" | "Organic" | "E-Waste" | "Hazardous",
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
}`;

  try {
    const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
            responseMimeType: "application/json"
        }
    });
    console.log("Raw Response:");
    console.log(result.response.text());
  } catch (e) {
    console.error(e);
  }
}
test();
