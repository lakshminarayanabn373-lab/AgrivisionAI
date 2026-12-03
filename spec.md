# AgriVision AI
## Single Source of Truth – Project Specification (SPEC.md)

**Project Type:** Advanced AI + Machine Learning + Full Stack + IoT Simulation  
**Hackathon Duration:** 24 Hours  
**Project Category:** Smart Agriculture / AgriTech / Social Impact  
**Project Version:** 1.0.0  
**Development Approach:** Phase-by-Phase / Spec-Driven Development

---

# 1. PROJECT OVERVIEW

## 1.1 Project Title
AgriVision AI – Intelligent Agriculture and Farmer Empowerment Platform.

## 1.2 Problem Statement

Farmers face multiple challenges:

- Crop diseases are difficult to identify at an early stage.
- Lack of access to agricultural experts.
- Language barriers when using digital agriculture services.
- Difficulty understanding soil health and crop suitability.
- Unpredictable weather conditions.
- Lack of real-time market price information.
- Limited awareness of government agricultural schemes.
- Inefficient water and irrigation management.
- Lack of a centralized digital platform for agricultural support.

Existing platforms often provide separate services rather than an integrated intelligent solution.

## 1.3 Proposed Solution

AgriVision AI is an integrated smart agriculture platform that combines Artificial Intelligence, Machine Learning, IoT simulation, weather intelligence, market information, and community support.

The platform helps farmers:

1. Detect crop diseases using plant images.
2. Receive AI-generated treatment recommendations.
3. Communicate with an AI assistant in Kannada and English.
4. Monitor simulated IoT sensor readings.
5. Understand weather conditions.
6. Analyze soil information.
7. Discover suitable crops.
8. Access agricultural market prices.
9. Discover government schemes.
10. Connect with other farmers.
11. Receive intelligent irrigation recommendations.
12. Predict agricultural market price trends.

**Core principle:** Zero Hardware Investment, Free AI-Powered Smart Agriculture, Maximum Social Impact.

---

# 2. TECHNOLOGY STACK

## 2.1 Frontend

- React.js
- Vite
- TypeScript
- Tailwind CSS
- shadcn/ui
- React Router DOM
- Axios
- TanStack Query
- Recharts
- Lucide React

## 2.2 Backend

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
- Zod Validation
- Multer

## 2.3 AI / Machine Learning

- Python
- FastAPI
- TensorFlow / Keras
- OpenCV
- NumPy
- Pandas
- Scikit-learn
- Google Gemini API

## 2.4 External APIs and Services

- Gemini API – AI agricultural assistant.
- Open-Meteo – Weather information.
- AGMARKNET – Agricultural market price information.
- Government scheme official portals – Scheme information.
- Wokwi – ESP32 IoT simulation.
- PlantVillage – Crop disease image dataset.

## 2.5 Deployment

| Component | Deployment |
|---|---|
| React frontend | Vercel |
| Node.js backend | Free-tier Node hosting |
| Python AI service | Free-tier Python hosting |
| Database | MongoDB Atlas free tier |
| Image storage | Cloudinary free tier or equivalent |
| IoT simulation | Wokwi |
| Source code | GitHub |

Use free tiers only. Check current service limits and availability before deployment.

---

# 3. SYSTEM ARCHITECTURE

```text
                  FARMER / ADMIN
                        |
                        v
              REACT + TYPESCRIPT
                 FRONTEND (VITE)
                        |
                 HTTPS REST API
                        |
                        v
              NODE.JS + EXPRESS
                 MAIN BACKEND
                        |
          +-------------+-------------+
          |             |             |
          v             v             v
       MongoDB       Gemini API    External APIs
       compass          Assistant    Weather/Market
          |
          v
     Python FastAPI
       AI SERVICE
          |
    +-----+------+
    |            |
    v            v
 TensorFlow    OpenCV
 Disease      Image
 Model        Processing
    |
    v
 Disease Prediction
    |
    v
 Treatment Recommendations

 IoT Simulation:
 Wokwi ESP32 -> Simulated Sensor Data -> Backend -> Dashboard
```

All services must communicate through documented APIs.

---

# 4. THE 12 CORE MODULES

## MODULE 01 – AI CROP DOCTOR

**Priority:** P0 – Critical

Purpose: Identify crop diseases from uploaded plant images.

Features:
- Upload crop images.
- Image preview.
- Image validation.
- AI disease classification.
- Disease name.
- Prediction confidence.
- Crop identification.
- Symptoms and causes.
- Treatment recommendations.
- Prevention methods.
- Previous diagnosis history.

AI Model:
- TensorFlow / Keras
- MobileNetV2 or EfficientNetB0 transfer learning.
- OpenCV image preprocessing.
- PlantVillage dataset.

Dataset:
https://huggingface.co/datasets/mohanty/PlantVillage

Input:
Plant leaf image.

Output:
```json
{
  "crop": "Tomato",
  "disease": "Early Blight",
  "confidence": 0.94,
  "severity": "Moderate",
  "treatment": [
    "Remove infected leaves",
    "Avoid overhead irrigation"
  ],
  "prevention": [
    "Maintain proper plant spacing",
    "Monitor crop regularly"
  ]
}
```

Important:
- Confidence must come from the model.
- Never invent confidence values.
- Display an uncertainty warning for low-confidence predictions.
- PlantVillage performance does not guarantee accurate field diagnosis.
- Do not present AI output as a guaranteed agricultural treatment.

## MODULE 02 – KANNADA AI AGRICULTURE ASSISTANT

**Priority:** P0 – Critical

Purpose: Provide agricultural guidance in Kannada and English.

Features:
- Kannada chat interface.
- English chat interface.
- Text-based questions.
- Voice input where browser support is available.
- Text-to-speech response where supported.
- Conversation history.
- Context-aware crop advice.
- Disease explanation.
- Irrigation guidance.
- Soil and fertilizer guidance.
- Weather-related agricultural suggestions.

AI:
Google Gemini API.

Example:

Farmer:
"ಟೊಮೇಟೊ ಗಿಡದ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತಿವೆ. ಏನು ಮಾಡಬೇಕು?"

Assistant:
- Explain possible causes.
- Ask for a plant image or additional symptoms.
- Suggest safe initial checks.
- Recommend consulting a local agricultural expert where necessary.

Rules:
- Support Kannada Unicode.
- Never expose the Gemini API key in frontend code.
- Avoid unsupported chemical dosage recommendations.
- Do not guarantee disease diagnosis.

## MODULE 03 – IoT SMART FARM SIMULATION

**Priority:** P1 – High

Purpose: Demonstrate a smart farm without purchasing physical hardware.

Simulation:
Wokwi ESP32.

Simulated sensors:
- Soil moisture.
- Temperature.
- Humidity.
- Water level.
- Light intensity.

Features:
- Live or periodically refreshed sensor readings.
- Sensor status.
- Moisture level visualization.
- Irrigation status.
- Pump ON/OFF simulation.
- Threshold configuration.
- Sensor history charts.

Architecture:

Wokwi ESP32
    -> HTTP / MQTT integration
    -> Backend API
    -> MongoDB
    -> Dashboard

If live Wokwi integration cannot be completed, provide a clearly labelled deterministic simulation mode. Never present generated readings as real physical sensor measurements.

## MODULE 04 – AGRICULTURAL MARKET PRICES

**Priority:** P1 – High

Purpose: Help farmers understand agricultural commodity prices.

Data source:
AGMARKNET.

Features:
- Search commodity.
- Select state.
- Select district.
- Select market.
- Display minimum price.
- Display maximum price.
- Display modal price.
- Show historical prices when available.
- Compare markets.

Display:

| Commodity | Min Price | Max Price | Modal Price |
|---|---:|---:|---:|
| Tomato | Data-driven | Data-driven | Data-driven |
| Onion | Data-driven | Data-driven | Data-driven |

Requirements:
- Use an official accessible data source or documented API.
- Never fabricate market prices.
- Show last updated timestamp.
- If source is unavailable, display cached data with its date or an unavailable message.

## MODULE 05 – GOVERNMENT AGRICULTURAL SCHEMES

**Priority:** P2 – Medium

Purpose: Help farmers discover relevant government schemes.

Features:
- Search schemes.
- Filter by state.
- Scheme category.
- Eligibility.
- Benefits.
- Required documents.
- Application procedure.
- Official application link.
- Scheme updates.

Possible information sources:
- https://pmkisan.gov.in/
- https://pmfby.gov.in/
- https://agriwelfare.gov.in/

Requirements:
- Use verified official information.
- Display source and verification date.
- Do not guarantee eligibility or application approval.

## MODULE 06 – FARMER COMMUNITY

**Priority:** P2 – Medium

Purpose: Connect farmers and support knowledge sharing.

Features:
- Farmer registration.
- Create posts.
- Share crop images.
- Ask agricultural questions.
- Comment.
- Like posts.
- Search community posts.
- Report inappropriate content.

Example categories:
- Crop Diseases
- Organic Farming
- Irrigation
- Market Prices
- Government Schemes
- Fertilizers

## MODULE 07 – ADMIN PANEL

**Priority:** P1 – High

Admin dashboard features:
- Total registered farmers.
- Total crop diagnoses.
- Total community posts.
- Total AI queries.
- User management.
- Post moderation.
- Disease diagnosis history.
- Manage scheme information.
- Manage crop information.
- View platform activity.

Security:
- Role-based access control.
- Admin-only routes.
- Server-side authorization.
- Audit logging for important actions.

## MODULE 08 – SMART WEATHER INTELLIGENCE

**Priority:** P1 – High

Data source:
Open-Meteo.

Features:
- Current weather.
- Temperature.
- Humidity.
- Rainfall.
- Wind speed.
- Forecast information.
- Location-based weather.
- Rain alerts.
- Agricultural weather recommendations.

Provide a manual location option if browser geolocation is unavailable.

## MODULE 09 – SOIL INTELLIGENCE

**Priority:** P2 – Medium

Purpose: Understand soil conditions.

Features:
- Soil pH input.
- Nitrogen input.
- Phosphorus input.
- Potassium input.
- Soil moisture input.
- Soil condition summary.
- Nutrient deficiency warnings.
- Basic soil improvement suggestions.

Architecture:
Rule-based baseline initially, with an ML recommendation model as an optional extension.

Important:
Clearly distinguish manually entered values from actual laboratory or sensor measurements.

## MODULE 10 – AI CROP RECOMMENDATION

**Priority:** P2 – Medium

Purpose: Recommend crops based on soil and environmental conditions.

Input:
- Nitrogen.
- Phosphorus.
- Potassium.
- Temperature.
- Humidity.
- pH.
- Rainfall.

Model:
Scikit-learn classification model.

Possible algorithm:
Random Forest.

Dataset:
Crop Recommendation Dataset from Kaggle or another documented source.

Output:
- Recommended crop.
- Suitability score if calibrated.
- Reason for recommendation.
- Alternative crops.

Recommendations are indicative and should account for local agricultural conditions.

## MODULE 11 – SMART IRRIGATION

**Priority:** P2 – Medium

Purpose: Provide intelligent irrigation recommendations.

Input:
- Soil moisture.
- Temperature.
- Humidity.
- Crop type.
- Weather forecast.
- Rainfall forecast.

Features:
- Moisture threshold.
- Irrigation recommendation.
- Pump simulation.
- Water usage estimate.
- Irrigation history.

Logic:
IF soil moisture is below the crop-specific threshold
AND significant rainfall is not forecast
THEN recommend irrigation.

This is a simulated advisory system, not an automatically controlled physical irrigation system.

## MODULE 12 – MARKET PRICE PREDICTION

**Priority:** P3 – Advanced Extension

Purpose: Estimate future commodity price trends.

Technology:
- Python.
- Pandas.
- Scikit-learn.
- Random Forest Regression or suitable time-series baseline.

Input:
- Historical commodity prices.
- Commodity.
- Market.
- Date.

Output:
- Estimated price trend.
- Forecast horizon.
- Historical price graph.
- Model evaluation metrics.

Important:
Do not claim accurate future prices without sufficient historical data and proper model evaluation. If there is insufficient data, display a trend-analysis demonstration instead.

---

# 5. DATABASE DESIGN

Database: MongoDB Atlas.

Use Mongoose schemas and timestamps.

## Required Collections

### 1. users
```json
{
  "_id": "ObjectId",
  "name": "Farmer Name",
  "email": "farmer@example.com",
  "password": "HASHED_PASSWORD",
  "phone": "optional",
  "role": "farmer",
  "language": "kn",
  "location": {
    "state": "Karnataka",
    "district": "Kolar",
    "village": "Example Village"
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 2. cropDiagnoses
```json
{
  "userId": "ObjectId",
  "imageUrl": "string",
  "crop": "Tomato",
  "disease": "Early Blight",
  "confidence": 0.94,
  "severity": "Moderate",
  "treatment": [],
  "prevention": [],
  "modelVersion": "v1",
  "createdAt": "Date"
}
```

### 3. aiConversations
```json
{
  "userId": "ObjectId",
  "messages": [
    {
      "role": "user",
      "content": "string",
      "language": "kn"
    },
    {
      "role": "assistant",
      "content": "string",
      "language": "kn"
    }
  ],
  "createdAt": "Date"
}
```

### 4. sensorReadings
```json
{
  "deviceId": "ESP32-001",
  "soilMoisture": 45,
  "temperature": 29,
  "humidity": 70,
  "waterLevel": 65,
  "lightIntensity": 500,
  "source": "simulation",
  "createdAt": "Date"
}
```

### 5. weatherRecords
```json
{
  "userId": "ObjectId",
  "latitude": 0,
  "longitude": 0,
  "temperature": 29,
  "humidity": 70,
  "rainfall": 0,
  "source": "Open-Meteo",
  "updatedAt": "Date"
}
```

### 6. marketPrices
```json
{
  "commodity": "Tomato",
  "state": "Karnataka",
  "district": "Kolar",
  "market": "Example Market",
  "minPrice": 0,
  "maxPrice": 0,
  "modalPrice": 0,
  "priceUnit": "INR per quintal",
  "source": "AGMARKNET",
  "date": "Date"
}
```

### 7. governmentSchemes
```json
{
  "name": "Scheme Name",
  "description": "Description",
  "eligibility": [],
  "benefits": [],
  "documents": [],
  "officialUrl": "https://example.gov.in",
  "state": "All India",
  "verifiedAt": "Date"
}
```

### 8. communityPosts
```json
{
  "userId": "ObjectId",
  "title": "Post Title",
  "content": "Post Content",
  "images": [],
  "category": "Crop Diseases",
  "likes": [],
  "comments": [],
  "status": "published",
  "createdAt": "Date"
}
```

### 9. soilAnalyses
```json
{
  "userId": "ObjectId",
  "nitrogen": 0,
  "phosphorus": 0,
  "potassium": 0,
  "ph": 7,
  "moisture": 45,
  "recommendation": {},
  "createdAt": "Date"
}
```

### 10. cropRecommendations
```json
{
  "userId": "ObjectId",
  "inputParameters": {},
  "recommendedCrop": "Rice",
  "alternatives": [],
  "modelVersion": "v1",
  "createdAt": "Date"
}
```

### 11. irrigationRecords
```json
{
  "userId": "ObjectId",
  "deviceId": "ESP32-001",
  "soilMoisture": 30,
  "recommendedAction": "IRRIGATE",
  "pumpStatus": "SIMULATED_ON",
  "createdAt": "Date"
}
```

### 12. pricePredictions
```json
{
  "commodity": "Tomato",
  "market": "Example Market",
  "historicalData": [],
  "predictedPrices": [],
  "modelVersion": "v1",
  "createdAt": "Date"
}
```

### 13. notifications
```json
{
  "userId": "ObjectId",
  "title": "Weather Alert",
  "message": "Rain forecast available",
  "type": "weather",
  "isRead": false,
  "createdAt": "Date"
}
```

### 14. auditLogs
```json
{
  "actorId": "ObjectId",
  "action": "USER_UPDATED",
  "resource": "user",
  "resourceId": "ObjectId",
  "createdAt": "Date"
}
```

Database requirements:
- Create indexes for userId, date, commodity, and other frequently queried fields.
- Use references where appropriate.
- Validate all input.
- Never store plaintext passwords.
- Use pagination for community posts and history.
- Do not store large binary image data directly in MongoDB.

---

# 6. BACKEND API SPECIFICATION

Base URL:
`/api/v1`

## Authentication
- POST `/auth/register`
- POST `/auth/login`
- GET `/auth/me`
- POST `/auth/logout`

## Crop Doctor
- POST `/crop-disease/predict`
- GET `/crop-disease/history`
- GET `/crop-disease/:id`

## AI Assistant
- POST `/assistant/chat`
- GET `/assistant/conversations`
- GET `/assistant/conversations/:id`

## IoT
- POST `/iot/readings`
- GET `/iot/readings/latest`
- GET `/iot/readings/history`
- POST `/iot/pump/simulate`

## Weather
- GET `/weather/current`
- GET `/weather/forecast`

## Market
- GET `/market/prices`
- GET `/market/commodities`
- GET `/market/history`

## Schemes
- GET `/schemes`
- GET `/schemes/:id`

## Community
- POST `/community/posts`
- GET `/community/posts`
- GET `/community/posts/:id`
- POST `/community/posts/:id/comments`
- POST `/community/posts/:id/like`
- POST `/community/posts/:id/report`

## Soil
- POST `/soil/analyze`
- GET `/soil/history`

## Crop Recommendation
- POST `/crop-recommendation/predict`

## Irrigation
- POST `/irrigation/recommend`
- GET `/irrigation/history`

## Price Prediction
- POST `/price-prediction/forecast`
- GET `/price-prediction/history`

## Admin
- GET `/admin/dashboard`
- GET `/admin/users`
- PATCH `/admin/users/:id/status`
- GET `/admin/diagnoses`
- GET `/admin/reports`
- PATCH `/admin/community/posts/:id/moderate`

All protected endpoints must enforce authentication and role-based authorization on the server.

---

# 7. FRONTEND PAGE STRUCTURE

## Public Pages
- Landing Page
- About
- Features
- Login
- Register

## Farmer Dashboard
- Dashboard Overview
- AI Crop Doctor
- Kannada AI Assistant
- Weather Intelligence
- IoT Farm Monitor
- Market Prices
- Government Schemes
- Farmer Community
- Soil Intelligence
- Crop Recommendation
- Smart Irrigation
- Price Prediction
- Profile
- Notifications

## Admin Dashboard
- Admin Overview
- User Management
- Disease Diagnosis Management
- Community Moderation
- Scheme Management
- Reports and Analytics

## UI/UX REQUIREMENTS

Design direction:
Modern Agriculture SaaS Dashboard.

Visual style:
- Deep green primary color.
- Light background.
- White cards.
- Green gradients used sparingly.
- Responsive layouts.
- Clear charts and metrics.
- Accessible typography.
- Kannada font support.

Requirements:
- Desktop, tablet, and mobile responsive.
- Sidebar navigation.
- Top navigation.
- Dashboard summary cards.
- Loading states.
- Error states.
- Empty states.
- Toast notifications.
- Form validation.
- Image upload preview.
- Protected routes.

Do not use dummy buttons that appear functional but have no action.

---

# 8. SECURITY REQUIREMENTS

1. Password hashing using bcrypt.
2. JWT-based authentication.
3. Secure HTTP-only cookie strategy or properly managed bearer tokens.
4. Role-based authorization.
5. Zod request validation.
6. API rate limiting.
7. CORS configuration.
8. Image upload validation.
9. File size restrictions.
10. Environment variable protection.
11. MongoDB injection protection.
12. Error handling middleware.
13. Do not expose API keys.
14. Validate ownership before returning or modifying private resources.
15. Use HTTPS in production.

---

# 9. PROJECT FOLDER STRUCTURE

```text
agrivision-ai/
|
|-- client/
|   |-- src/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- layouts/
|   |   |-- hooks/
|   |   |-- services/
|   |   |-- context/
|   |   |-- types/
|   |   |-- utils/
|   |   |-- App.tsx
|   |   |-- main.tsx
|   |-- public/
|   |-- package.json
|
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- services/
|   |   |-- validators/
|   |   |-- utils/
|   |   |-- app.ts
|   |   |-- server.ts
|   |-- package.json
|
|-- ai-service/
|   |-- app/
|   |   |-- main.py
|   |   |-- routes/
|   |   |-- models/
|   |   |-- services/
|   |   |-- schemas/
|   |   |-- utils/
|   |-- training/
|   |-- requirements.txt
|   |-- Dockerfile
|
|-- iot/
|   |-- wokwi/
|   |-- README.md
|
|-- docs/
|   |-- API.md
|   |-- DATABASE.md
|   |-- ARCHITECTURE.md
|
|-- .gitignore
|-- README.md
|-- SPEC.md
```

---

# 10. 24-HOUR DEVELOPMENT ROADMAP

## PHASE 0 – PROJECT INITIALIZATION
**Time: Hour 0–1**

Tasks:
- Create GitHub repository.
- Initialize React + Vite + TypeScript.
- Initialize Express + TypeScript.
- Initialize Python FastAPI.
- Configure MongoDB Atlas.
- Create environment files.
- Set up frontend and backend communication.

Deliverable:
Working project structure.

## PHASE 1 – UI + AUTHENTICATION + DASHBOARD
**Time: Hour 1–5**

Tasks:
- Create landing page.
- Create responsive farmer dashboard.
- Create sidebar and navigation.
- Create login and registration.
- Implement JWT authentication.
- Implement farmer/admin roles.
- Connect MongoDB.
- Create dashboard summary API.
- Implement protected routes.

Acceptance criteria:
- Farmer can register.
- Farmer can log in.
- Farmer can access dashboard.
- Admin can access admin dashboard.
- Unauthorized users cannot access protected pages.

**Milestone 1: Working full-stack foundation.**

## PHASE 2 – AI CROP DOCTOR
**Time: Hour 5–9**

Tasks:
- Prepare PlantVillage dataset.
- Inspect image classes.
- Prepare image preprocessing.
- Use an existing compatible trained model or train a small transfer-learning baseline.
- Create FastAPI prediction endpoint.
- Connect React image upload.
- Save diagnosis results in MongoDB.
- Display disease, confidence, and treatment information.

Acceptance criteria:
- Upload an image.
- Receive a real model prediction.
- Display result.
- Save diagnosis history.

**Milestone 2: Working AI disease detection.**

Note: Dataset downloading and complete model training may exceed the available time. Prepare a compatible model checkpoint before the hackathon if possible. Do not fake predictions.

## PHASE 3 – KANNADA AI ASSISTANT
**Time: Hour 9–12**

Tasks:
- Integrate Gemini.
- Create chat interface.
- Support Kannada and English.
- Create agricultural system instructions.
- Store conversation history.
- Add contextual crop information.

Acceptance criteria:
- Farmer can ask a question.
- Assistant responds in the selected language.
- Conversation is saved.

**Milestone 3: Functional AI agricultural assistant.**

## PHASE 4 – WEATHER + MARKET + GOVERNMENT SCHEMES
**Time: Hour 12–15**

Tasks:
- Integrate Open-Meteo.
- Create current weather card.
- Create forecast display.
- Connect market data source.
- Display commodity price table.
- Add government scheme directory.
- Add source and update timestamps.

Acceptance criteria:
- Weather information loads.
- Market information is sourced and timestamped.
- Schemes can be searched.

**Milestone 4: Agricultural information services.**

## PHASE 5 – IoT + SOIL + IRRIGATION
**Time: Hour 15–18**

Tasks:
- Build Wokwi ESP32 simulation.
- Configure simulated sensor values.
- Connect sensor data to backend.
- Display sensor charts.
- Create soil analysis form.
- Implement irrigation recommendation logic.
- Add pump simulation.

Acceptance criteria:
- Sensor readings are visible.
- Values are labelled as simulated.
- Irrigation recommendations respond to sensor inputs.

**Milestone 5: Smart farming demonstration.**

## PHASE 6 – COMMUNITY + CROP RECOMMENDATION + PRICE ANALYSIS
**Time: Hour 18–20**

Tasks:
- Create community posts.
- Implement comments and likes.
- Add crop recommendation baseline.
- Add historical market chart.
- Add a basic price trend analysis where sufficient data exists.

Acceptance criteria:
- Farmers can create posts.
- Farmers can comment.
- Crop recommendation works.
- Market trend display uses actual available data.

**Milestone 6: Connected farmer ecosystem.**

## PHASE 7 – ADMIN + INTEGRATION + TESTING
**Time: Hour 20–22**

Tasks:
- Complete admin dashboard.
- Add user management.
- Add moderation.
- Test API integration.
- Fix authentication issues.
- Fix frontend errors.
- Test mobile responsiveness.
- Verify all important buttons.

Acceptance criteria:
- Admin-only routes work.
- Community moderation works.
- Core flows pass end-to-end testing.

**Milestone 7: Integrated working prototype.**

## PHASE 8 – DEPLOYMENT + DEMO PREPARATION
**Time: Hour 22–24**

Tasks:
- Deploy frontend to Vercel.
- Deploy Node backend.
- Deploy FastAPI service if supported by available free hosting.
- Configure production environment variables.
- Configure CORS.
- Connect production database.
- Test deployed application.
- Prepare presentation.
- Prepare backup demo video and screenshots.

Acceptance criteria:
- Public frontend URL works.
- Backend responds.
- Database connection works.
- AI service works or clearly displays its service status.
- Critical demonstration flows work.

**Final milestone: Hackathon-ready AgriVision AI prototype.**

---

# 11. PRIORITY MANAGEMENT

When the 24-hour deadline becomes tight, use this priority order.

### Must Complete – P0
- Project foundation.
- Authentication.
- Farmer dashboard.
- AI Crop Doctor.
- Kannada AI Assistant.

### High Priority – P1
- Weather.
- IoT simulation.
- Market prices.
- Admin dashboard.

### Medium Priority – P2
- Government schemes.
- Community.
- Soil intelligence.
- Crop recommendation.
- Smart irrigation.

### Advanced Extension – P3
- Price prediction.

All 12 modules should have a navigable UI and documented implementation status. However, do not sacrifice the quality of the core end-to-end workflows just to claim every feature is complete.

---

# 12. ENVIRONMENT VARIABLES

Frontend:
```env
VITE_API_BASE_URL=
```

Node backend:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
JWT_SECRET=
GEMINI_API_KEY=
AI_SERVICE_URL=
CLIENT