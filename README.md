# AgroTrade — Smart Farming Export & Import Management System

AgroTrade is a full-stack agricultural technology platform connecting farmers, buyers, traders, and exporters.

## Project Structure

- `backend/` — Python FastAPI REST API, Scikit-learn price prediction, Pillow/NumPy crop disease CV pipeline, OpenWeatherMap integration, and Firebase Admin / Firestore client.
- `web/` — React + Vite + TypeScript responsive web dashboard (ready for Vercel).
- `mobile/` — React Native + Expo + Expo Router + TypeScript mobile application (ready for EAS Android APK).
- `docs/` — Test report and setup documentation.

## 1. Backend Setup (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

Health check: `GET http://localhost:8000/health`

## 2. Web App Setup (`web/`)

```powershell
cd web
npm install
copy .env.example .env
npm run dev
```

Build for Vercel: `npm run build` (output in `web/dist/`).

## 3. Mobile App Setup (`mobile/`)

```powershell
cd mobile
npm install
copy .env.example .env
npx expo start
```

Build Android APK with Expo EAS:
```powershell
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

## 4. Required External Credentials

1. **Firebase Project** (Auth + Google Sign-In + Firestore):
   - Web keys in `web/.env` (`VITE_FIREBASE_*`)
   - Mobile keys in `mobile/.env` (`EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`)
   - Backend service account JSON at `backend/firebase-service-account.json` (git-ignored)
2. **OpenWeatherMap API Key**:
   - Set `OPENWEATHER_API_KEY` in `backend/.env`
3. **Resend Email OTP Delivery**:
   - Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `backend/.env`

## 5. GitHub & Vercel Ownership Note

- Target GitHub Repository (friend's account): `https://github.com/yugandhark2354sse-spec/PDD-APP`
- Configure local git author to the repository owner's name and email before committing:
  ```powershell
  git config user.name "Owner Name"
  git config user.email "owner@gmail.com"
  ```
- Never commit `.env` files or `firebase-service-account.json`.
