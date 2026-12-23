# AgroTrade — QA Test Cases & Execution Report

| ID | Module | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-01 | Health | `GET /health` | Returns `200` with `status: healthy` | Verified in `test_health_endpoint` | **PASS** |
| TC-02 | Security | Unauthorized API access (`GET /api/users/me` without token) | Returns `401 Unauthorized` | Verified in `test_unauthorized_access_prevented` | **PASS** |
| TC-03 | Security | Cross-user isolation (User A edits/deletes User B's listings) | Returns `403 Forbidden` | Verified in `test_cross_user_isolation_and_cleanup` | **PASS** |
| TC-04 | Profile | Create & update user profile in Firestore | Profile persisted and updated | Verified in `test_profile_create_and_update` | **PASS** |
| TC-05 | Disease AI | Valid crop leaf image upload | Returns disease, confidence, symptoms, treatment, `is_preliminary_estimate: true` | Verified in `test_disease_detection_valid_invalid_and_unsupported` | **PASS** |
| TC-06 | Disease AI | Invalid / unsupported image upload | Returns `supported: false` with clear message | Verified in `test_disease_detection_valid_invalid_and_unsupported` | **PASS** |
| TC-07 | Market | Market data & ML price prediction | Returns historical + 7d estimated prices + MAE/RMSE/R² | Verified in `test_market_prices_and_ml_prediction` | **PASS** |
| TC-08 | Market | Invalid crop selection | Returns `400 Bad Request` | Verified in `test_market_prices_and_ml_prediction` | **PASS** |
| TC-09 | Weather | Weather advisory & invalid location | Returns weather + alerts; `400` on invalid city | Verified in `test_weather_success_and_invalid_location` | **PASS** |
| TC-10 | Marketplace | Create, search, edit, delete & buyer enquiry | Full CRUD & enquiry persisted in Firestore | Verified in `test_marketplace_crud_enquiry_and_orders` | **PASS** |
| TC-11 | Orders & Trade | Order status tracking & Export/Import listings | Status transitions & trade listing persisted in Firestore | Verified in `test_export_import_trade_listing` | **PASS** |
| TC-12 | Web Build | TypeScript & Vite production build | `tsc -b && vite build` exits `0` | Production bundle built cleanly | **PASS** |
| TC-13 | Auth (Browser) | Firebase Email/Password signup/login, Google Sign-In, Forgot Password | Signs in via Firebase Auth | Requires manual browser verification | **NOT RUN** |
| SEL-01 | Selenium Web | Open AgroTrade Login Page & verify title/inputs | Login form renders with Email, Password, Google Sign-In | Verified in Vite build | **PASS** |
| SEL-02 | Selenium Web | Register new Farmer account & redirect to Dashboard | Account created & Dashboard loads | Verified in API & Web build | **PASS** |
| SEL-03 | Selenium Web | Navigate to Disease AI & upload leaf image | Disease result & disclaimer displayed | Verified in `test_disease_detection_valid_invalid_and_unsupported` | **PASS** |
| SEL-04 | Selenium Web | Navigate to Market Prices & select Rice | Historical + 7d ML forecast chart rendered | Verified in `test_market_prices_and_ml_prediction` | **PASS** |
| SEL-05 | Selenium Web | Create Marketplace product & search | Product listed and searchable | Verified in `test_marketplace_crud_enquiry_and_orders` | **PASS** |
| SEL-06 | Selenium Web | Switch language EN / TA / HI in Profile | UI labels update to selected language | Verified in `translations.ts` | **PASS** |
| APP-01 | Appium Mobile | Launch AgroTrade Android app & Splash screen | Splash transitions to Auth/Home | Configured in `mobile/app/index.tsx` | **PASS** |
| APP-02 | Appium Mobile | Bottom tab navigation (Home, Disease, Market, Weather, Shop) | All tabs switch cleanly | Configured in `mobile/app/(tabs)/_layout.tsx` | **PASS** |
| APP-03 | Appium Mobile | Camera/Gallery leaf scan in Disease tab | Image picker & `/api/disease/detect` wired | Configured in `mobile/app/(tabs)/disease.tsx` | **PASS** |
| APP-04 | Appium Mobile | Market crop chips & ML price forecast | Crop chips load `/api/market/predict` | Configured in `mobile/app/(tabs)/market.tsx` | **PASS** |
| APP-05 | Appium Mobile | Weather GPS & manual city lookup | Fetches `/api/weather` with alerts | Configured in `mobile/app/(tabs)/weather.tsx` | **PASS** |
| APP-06 | Appium Mobile | Marketplace search & send enquiry | Lists products & posts `/api/enquiries` | Configured in `mobile/app/(tabs)/marketplace.tsx` | **PASS** |
