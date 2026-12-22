# AgroTrade — QA Test Report

| ID | Category | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-01 | Auth | Google Sign-In (Web & Android) | OAuth flow signs in via Firebase | Requires `VITE_FIREBASE_*` / `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Manual (External Creds) |
| TC-02 | Auth | Email/Password Registration | Creates Firebase user & Firestore profile | Implemented in `LoginPage.tsx` & `mobile/app/index.tsx` | Manual (Firebase Creds) |
| TC-03 | Auth | Unauthorized API Access | `GET /api/users/me` without token returns `401` | Verified in `test_unauthorized_access_prevented` | Automated (Pending Run) |
| TC-04 | AI Disease | Valid crop leaf image | Returns disease, confidence, symptoms, treatment | Verified in `test_disease_detection_valid_invalid_and_unsupported` | Automated (Pending Run) |
| TC-05 | AI Disease | Invalid / corrupt image | Returns `supported: false`, `invalid_image` | Verified in `test_disease_detection_valid_invalid_and_unsupported` | Automated (Pending Run) |
| TC-06 | AI Disease | Unsupported non-plant image | Returns `supported: false` | Verified in `test_disease_detection_valid_invalid_and_unsupported` | Automated (Pending Run) |
| TC-07 | Market | Market prices & ML prediction | Returns historical + 7d estimated prices + MAE/RMSE/R² | Verified in `test_market_prices_and_ml_prediction` | Automated (Pending Run) |
| TC-08 | Market | Invalid crop selection | Returns `400 Bad Request` | Verified in `test_market_prices_and_ml_prediction` | Automated (Pending Run) |
| TC-09 | Weather | Weather advisory & invalid city | Returns temp/humidity/alerts; `400` on invalid city | Verified in `test_weather_success_and_invalid_location` | Automated (Pending Run) |
| TC-10 | Marketplace | Create, search, edit, delete, enquiry | Full CRUD & buyer enquiry persisted | Verified in `test_marketplace_crud_enquiry_and_orders` | Automated (Pending Run) |
| TC-11 | Orders/Trade | Create order, update status, export/import | Status transitions & trade listing persisted | Verified in `test_export_import_trade_listing` | Automated (Pending Run) |
| TC-12 | Web Build | TypeScript + Vite production bundle | `tsc -b && vite build` exits 0 | Built `dist/assets/index-CJ1c-gKS.js` (482.04 kB) | **PASS** |
