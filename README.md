# 🏥 RuralCare - AI-Powered Telemedicine for Rural Healthcare

A final-year engineering project: **AI-Enabled Offline-Supported Symptom Assessment and Teleconsultation Web System for Rural Healthcare**.

![Status](https://img.shields.io/badge/Status-Development-yellow)
![License](https://img.shields.io/badge/License-MIT-blue)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Technology Stack](#-technology-stack)
- [Setup Instructions](#-setup-instructions)
- [Academic Explanation](#-academic-explanation)
- [Project Structure](#-project-structure)
- [API Documentation](#-api-documentation)
- [Deployment](#-deployment)

---

## 🎯 Overview

RuralCare is a telemedicine web application designed specifically for rural communities with limited internet connectivity. It features:

- **AI-powered symptom assessment** that works entirely offline
- **PWA (Progressive Web App)** capabilities for installation on devices
- **Offline-first architecture** using Service Workers and IndexedDB
- **Teleconsultation system** for connecting patients with doctors

### The Problem

Rural areas often lack access to healthcare professionals and reliable internet connectivity. This creates a gap in healthcare accessibility.

### Our Solution

RuralCare allows users to:
1. Describe symptoms and get AI-based health guidance (works offline!)
2. Queue assessments and appointments that sync when online
3. Consult with doctors through text-based teleconsultation
4. Track their health history

---

## ✨ Features

### 🤖 AI Symptom Assessment
- Natural language symptom input
- Common symptom checkboxes
- Machine Learning prediction using TF-IDF + Naive Bayes
- Urgency level detection (Low/Medium/High)
- Recommended specialist suggestions
- **Explainable AI** - shows which symptoms influenced the prediction

### 📡 Offline-First PWA
- Service Worker caching for offline access
- IndexedDB for local data storage
- Automatic sync when connectivity is restored
- Background sync for queued operations
- Offline indicator UI

### 👨‍⚕️ Teleconsultation
- Doctor listing by specialization
- Appointment booking system
- Patient and Doctor dashboards
- Status tracking (pending/confirmed/completed)

### 🔐 Authentication
- JWT-based secure authentication
- Role-based access (Patient/Doctor)
- Cookie-based session management

---

## 🛠 Technology Stack

### Frontend
- **Next.js 15** - App Router, Server Components
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling with glassmorphism design
- **React Hooks** - State management

### Backend
- **Next.js API Routes** - REST API endpoints
- **MongoDB Atlas** - Cloud database
- **Mongoose** - ODM for MongoDB
- **jose** - JWT implementation

### AI/ML
- **Python + scikit-learn** - Model training
- **TF-IDF + Naive Bayes** - Classification algorithm
- **JSON Export** - Model runs in browser

### Offline/PWA
- **Service Worker** - Caching strategies
- **IndexedDB (idb)** - Local storage
- **PWA Manifest** - Installable app

---

## 🚀 Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Python 3.8+ (for AI model training)
- MongoDB Atlas account (free tier works)

### 1. Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Install Python dependencies (for AI training)
cd ml
pip install -r requirements.txt
cd ..
```

### 2. Configure Environment

Create a `.env.local` file in the project root:

```env
# MongoDB Connection (get from MongoDB Atlas)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ruralcare?retryWrites=true&w=majority

# JWT Secret (min 32 characters)
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Train AI Model (Optional)

The project includes a pre-trained model. To retrain:

```bash
cd ml
python train_model.py
```

This downloads the Symptom2Disease dataset from Kaggle and exports the model to `src/lib/ai-model.json`.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Test Offline Functionality

1. Open the app in Chrome
2. Open DevTools → Application → Service Workers
3. Check "Offline" to simulate offline mode
4. Try the symptom assessment - it still works!

---

## 📚 Academic Explanation

### AI Architecture

```
User Input → Preprocessing → TF-IDF Vectorization → Naive Bayes → Prediction
```

#### TF-IDF (Term Frequency-Inverse Document Frequency)
Converts text into numerical vectors:
- **TF**: How often a word appears in a document
- **IDF**: How rare a word is across all documents
- **TF-IDF** = TF × IDF (prioritizes important, rare words)

#### Multinomial Naive Bayes
Based on Bayes' Theorem:
```
P(disease|symptoms) ∝ P(symptoms|disease) × P(disease)
```

Key characteristics:
- **Naive**: Assumes symptoms are independent
- **Multinomial**: Suitable for word counts
- **Fast & Interpretable**: Perfect for real-time predictions

#### Why This Approach?
1. **Explainable**: Can show which words influenced prediction
2. **Lightweight**: ~100KB model runs in browser
3. **Offline-capable**: No server needed for prediction
4. **Academically solid**: Well-documented classical ML

### Offline Architecture

```
┌─────────────┐     ┌──────────────┐     ┌────────────┐
│   Browser   │────▶│Service Worker│────▶│IndexedDB   │
└─────────────┘     └──────────────┘     └────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │    Cache     │
                    │   Storage    │
                    └──────────────┘
```

**Caching Strategies:**
- **Cache First**: Static assets (JS, CSS, images)
- **Network First**: API calls (with cache fallback)
- **Stale While Revalidate**: HTML pages

---

## 📁 Project Structure

```
RuralCare/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Auth pages (login, signup)
│   │   ├── api/               # API routes
│   │   ├── assessment/        # Symptom assessment
│   │   ├── appointments/      # Booking page
│   │   └── dashboard/         # User dashboards
│   ├── components/            # React components
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # Utilities
│   │   ├── ai-engine.ts      # AI prediction engine
│   │   ├── ai-model.json     # Trained model
│   │   ├── auth.ts           # JWT utilities
│   │   ├── mongodb.ts        # DB connection
│   │   ├── indexeddb.ts      # Offline storage
│   │   └── sync.ts           # Sync manager
│   ├── models/               # Mongoose models
│   └── types/                # TypeScript types
├── ml/                        # Python ML code
│   ├── train_model.py        # Training script
│   └── requirements.txt      # Python deps
├── public/                    # Static assets
│   ├── sw.js                 # Service Worker
│   ├── manifest.json         # PWA manifest
│   └── offline.html          # Offline page
└── package.json              # Node deps
```

---

## 📡 API Documentation

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/signup` | POST | Create new account |
| `/api/auth/login` | POST | Login user |
| `/api/auth/me` | GET | Get current user |
| `/api/auth/me` | DELETE | Logout |

### Assessments

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/assessments` | GET | Get user's assessments |
| `/api/assessments` | POST | Create assessment |
| `/api/assessments/sync` | POST | Sync offline assessments |

### Appointments

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/appointments` | GET | Get appointments |
| `/api/appointments` | POST | Book appointment |
| `/api/doctors` | GET | List doctors |

---

## 🚢 Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables
4. Deploy!

### Environment Variables for Production

```env
MONGODB_URI=your-production-mongodb-uri
JWT_SECRET=your-production-secret
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
```

---

## ⚠️ Medical Disclaimer

**RuralCare provides AI-based health guidance for informational purposes only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional for medical concerns.**

---

## 📄 License

This project is developed as a final-year engineering project for educational purposes.

---

## 👨‍💻 Author

Developed with ❤️ for rural healthcare accessibility.
