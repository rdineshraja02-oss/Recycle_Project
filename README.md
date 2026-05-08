# ♻️ RecycAI - Smart Waste Classification & Sustainability Assistant

RecycAI is a full-stack, AI-powered web application designed to help users correctly classify waste, learn recycling best practices, and understand the environmental impact of their disposal habits. By uploading a photo of an item, the integrated Google Gemini AI engine instantly analyzes the image and provides actionable sustainability advice.

---

## 🏗️ System Architecture Overview

RecycAI follows a modern client-server architecture, leveraging AI to power its core functionality.

1. **Frontend (Client)**: A React Single Page Application (SPA) built with Vite and TypeScript. It handles the UI, user state (via Context API), and direct integration with mapping libraries (Leaflet) and camera APIs.
2. **Backend (Server)**: A Node.js/Express REST API that securely manages user authentication, stores historical data, and acts as a gateway to the AI provider.
3. **Database Layer**: MongoDB (via Mongoose) stores user profiles, encrypted passwords, scan histories, and chat logs.
4. **AI Layer**: Google's Gemini-2.5-flash model provides multi-modal (vision + text) inference for classification and conversational assistance.

---

## 🔄 End-to-End User Journey

The following diagram illustrates a typical user interacting with RecycAI from start to finish.

```mermaid
journey
    title A User's Journey through RecycAI
    section 1. Onboarding
      Visits Homepage: 5: User
      Views Persistent Login Prompt (every 15s): 3: Frontend
      Creates Account or Uses Google Login: 5: User
    section 2. Core Interaction
      Navigates to /upload: 5: User
      Captures/Uploads Waste Photo: 5: Frontend
      Waits for AI Analysis: 4: System
      Views Classification & Tips: 5: User
    section 3. Education & Tools
      Asks Chatbot follow-up questions: 4: User
      Views nearby Recycling Hubs on Map: 4: User
    section 4. History
      Visits Dashboard: 5: User
      Reviews past scans & statistics: 5: User
```

---

## ⚙️ Technical Workflow Detailed Explanation

### 1. Authentication Flow
- **Registration/Login**: Users can sign up using traditional email/password (hashed via `bcrypt`) or OAuth (Google).
- **Session Management**: Upon successful login, the Express backend generates a JSON Web Token (JWT). The frontend stores this token in `localStorage` and attaches it as a `Bearer` token in the `Authorization` header for all subsequent protected API requests.
- **Persistent Prompting**: Unauthenticated users exploring the public pages will encounter a repeating dialog every 15 seconds, gently enforcing the value of logging in to access all features.

### 2. The Image Classification Pipeline
This is the core functional loop of the application: from camera to AI results.

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant E as Express API
    participant M as MongoDB
    participant G as Gemini API

    U->>E: POST /api/classify (FormData: Image + JWT)
    activate E
    
    note over E: 1. Multer saves image to /uploads/
    E->>E: 2. Convert saved image to Base64
    
    E->>G: 3. Send Base64 Image + Strict Classification Prompt
    activate G
    note over G: gemini-2.5-flash visual analysis
    G-->>E: 4. Returns structured JSON format
    deactivate G
    
    E->>E: 5. Parse JSON & construct public image URL
    
    E->>M: 6. Save Prediction Record (UserID, ImageURL, AI Result)
    activate M
    M-->>E: 7. Acknowledge Save
    deactivate M
    
    E-->>U: 8. Return final JSON payload to UI
    deactivate E
    note over U: React updates UI with Class, Confidence, & Tips
```

**Step Breakdown:**
1. The user uploads an image. React packages this into a `FormData` object.
2. The Express server receives the request. The `multer` middleware securely saves the binary file to the local disk.
3. To communicate with Google Gemini, the backend reads the file from disk and encodes it into a `Base64` string.
4. The backend sends the Base64 string alongside a highly-engineered system prompt to Gemini. The prompt forces the AI to reply *only* in a specific JSON structure.
5. Gemini processes the image and returns the JSON string. The backend parses this string into a JavaScript object.
6. A record of the scan (including a link to the locally hosted image) is tied to the logged-in User's MongoDB document.
7. The data is sent back to the client, where React components aggressively re-render to display the results dynamically.

### 3. Interactive Chatbot Loop
If a user has follow-up questions about their waste, they can use the Chatbot:

- The frontend maintains the conversation history in state.
- During a message submission, the entire history is sent to `POST /api/chat`.
- The backend streams the request to Gemini, instructing it to act as an environmental expert.
- The response is streamed back to the user via Server-Sent Events (SSE) or chunked HTTP responses, allowing the frontend UI to type out the answer in real-time (`react-markdown` handles the formatting).

### 4. Geolocation & Mapping
To help users physically dispose of items correctly:
- The frontend requests the HTML5 Geolocation API from the user's browser.
- Once coordinates (latitude/longitude) are obtained, they are passed to the frontend Map component.
- `react-leaflet` renders an interactive map centered on the user, displaying mock or queried recycling centers nearby.

---

## 🛠️ Technology Stack Breakdown

**Frontend (Client)**
*   **React (Vite) & TypeScript**: Fast, strictly-typed UI development.
*   **Tailwind CSS & Shadcn UI**: Modern, responsive styling and pre-built accessible components.
*   **React Router**: Seamless, single-page application navigation.
*   **Leaflet**: Interactive mapping.

**Backend (Server)**
*   **Node.js & Express.js**: Robust server environment and API routing.
*   **Multer**: Middleware for securely handling and storing user image uploads.
*   **JWT & Bcrypt**: Secure token-based user authentication and password hashing.

**Database & AI**
*   **MongoDB & Mongoose**: Flexible NoSQL database for storing user profiles, scan histories, and chat logs.
*   **Google Gemini API**: Uses the incredibly fast multimodal `gemini-2.5-flash` model for both visual image classification and conversational chatbot generation.

---

## 🚀 Getting Started

### Prerequisites
- Node.js installed
- MongoDB installed and running locally
- A Google Gemini API Key

### Installation

1. Clone the repository and navigate into the project directory.
2. Open two terminal windows.

**Backend Setup**
1. Navigate to the backend folder: `cd backend`
2. Install dependencies: `npm install`
3. Create a `.env` file based on `.env.example` and add your `MONGODB_URI` and `GEMINI_API_KEY`.
4. Start the server: `npm start` (Runs on port 5000)

**Frontend Setup**
1. Navigate to the frontend folder: `cd frontend`
2. Install dependencies: `npm install`
3. Start the Vite development server: `npm run dev` (Usually runs on port 5173)

Open the frontend URL in your browser to start recycling smarter!
