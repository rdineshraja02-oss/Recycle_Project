# Waste Recycling AI: Enhancing Waste Management with MobileNetV2 and Gemini Integration

**Abstract—** This paper presents a modular architecture for intelligent waste management and classification. It integrates a computer vision model, MobileNetV2 developed via Teachable Machine, with the advanced language inferences provided by Google's Gemini API. The system automates the identification of recyclable materials, suggests appropriate disposal methods, assesses environmental impact, and provides context-aware conversational AI for user queries.

## I. Introduction
Effective waste management relies heavily on the correct segregation of materials at the source. Conventional methods are prone to human error, resulting in contaminated recycling streams. We propose a hybrid AI approach that pairs lightweight image classification with deep semantic language generation.

## II. Methodology

### A. System Architecture
The application features a modern web-based frontend built with React, TypeScript, and Tailwind CSS. The backend utilizes a Node.js Express server to handle image uploads, predictions, and communication with the Gemini API.

### B. Image Classification (MobileNetV2)
The first layer of inference is run on the client side using a pre-trained `MobileNetV2` Convolutional Neural Network (CNN) exported from Google's Teachable Machine. MobileNetV2 acts as a fast, lightweight feature extractor. Once an image is captured via device camera or file upload, the model outputs a predicted class (e.g., Plastic, E-Waste, Organic) and a confidence score.

### C. Context Enrichment (Gemini API)
Because simple classification lacks actionable real-world context, the CNN's output and the image itself are transmitted to the backend, which queries the Gemini generative AI model. A structured prompt is configured to return:
- **Recycling Bin Designation** (e.g., proper bin color/type)
- **Environmental Impact Analysis**
- **Actionable Sustainability Tips**
- **Recycling Methods & Recommendations**

This hybrid structure ensures low-latency image detection (via localized CNN execution) backed by rich, dynamic knowledge generation (via Gemini).

## III. Conversational Agent (Recycle AI)
The system embeds a specialized conversational AI, initialized with the detailed classification context of the uploaded waste. When a user asks follow-up questions about the material, the agent references the generated explanation, sustainability tips, and detection confidence to provide highly relevant and localized advice. History state management isolates individual conversations associated with separate image uploads for a clean UX.

## IV. Conclusion
By fusing real-time computer vision from MobileNetV2 and generative advice from the Gemini API, this project serves as a highly effective, context-aware digital assistant for sustainable decision-making. Future enhancements aim to expand language localization and integrate routing algorithms to map users to their nearest verified waste recovery hubs.
