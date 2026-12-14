# FieldOps Android

Mobilni odjemalec uporablja Expo SDK 54 in iste REST poti kot spletna aplikacija. Privzeti API je `https://fieldops-is.onrender.com`; za lokalni API nastavi `EXPO_PUBLIC_API_BASE_URL` v `mobile/.env.local` (Android emulator za lokalni računalnik uporablja `http://10.0.2.2:3000`). V datoteko ne zapisuj gesel ali JWT.

```powershell
cd mobile
npm ci
npm run typecheck
npm test
npx expo start --android
```

Za fizični Android telefon zaženi `npx expo start` in odpri QR v Expo Go za SDK 54. Telefon potrebuje internet za Render API, računalnik in telefon pa dostop do razvojnega strežnika Expo. Kamera mora imeti dovoljenje. QR na opremi vsebuje samo UUID naprave, na primer `123e4567-e89b-42d3-a456-426614174000`; isti UUID lahko vpišeš ročno.

Po prijavi aplikacija preveri JWT prek `/api/auth/me`, nato prebere opremo in dovoljene prijave. Žeton je v `expo-secure-store`; ob 401 se izbriše in uporabnik se prijavi znova. Tehnik lahko ustvari prijavo, uredi svojo odprto prijavo in kot dodeljeni tehnik spremeni status. Strežnik ostane vir pravic in pravil. Po negotovem izidu pisanja zaradi prekinitve povezave aplikacija ne pošlje zahteve ponovno; uporabnik naj se vrne na pregled in osveži seznam.

Lokalno preverjeno: TypeScript, šest testov API/QR in Android Metro export. Delovanje kamere, SecureStore in celotnega toka na fizični napravi še zahteva Android preizkus.
