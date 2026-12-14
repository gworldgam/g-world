# G-WORLD Football Starter

A small Expo + React Native + Supabase starter for Android and iOS.

## What is included
- Luxury black-and-gold app shell
- Email/password sign-up and sign-in
- Username and phone number collected during registration
- Player profile with starter demo coins
- Football room creation and waiting-room list
- Supabase Realtime listener for room changes

## Important limits
This is a starter scaffold, not a finished football game. It does NOT yet include:
- SMS phone-number verification
- A playable football engine or 3D graphics
- Secure joining/match assignment or real-time ball/player state
- Coin purchases, payment processing, cash-outs or prize payouts
- Admin dashboard, anti-cheat, moderation or production security review

Phone numbers are stored as profile data but are not verified in this version. Add an SMS OTP provider before public launch. Keep coins non-transferable and with no cash value until legal, payment and fraud controls are designed.

## 1. Install prerequisites
Install Node.js LTS and Expo Go on your test phone.

## 2. Create the Expo project
```bash
npx create-expo-app@latest GWorld --template blank-typescript
cd GWorld
```

## 3. Install packages
```bash
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
```

## 4. Copy starter files
Copy `App.tsx`, `lib/supabase.ts`, and the `.env.example` contents into the project. Rename `.env.example` to `.env`.

## 5. Create Supabase backend
Create a project at https://supabase.com, copy the project URL and publishable key into `.env`, then run `supabase/schema.sql` in Dashboard > SQL Editor.

In Supabase Authentication settings, configure email confirmation and your email templates. For a first local test you can use the default email confirmation flow.

## 6. Enable room realtime
In Supabase Dashboard, enable Realtime/replication for `public.football_rooms`.

## 7. Run it
```bash
npx expo start
```
Scan the QR code with Expo Go. Android and iOS can both run the same project.

## Next development milestones
1. Verify phone numbers with an SMS OTP service.
2. Implement room membership with a separate `room_players` table and strict RLS.
3. Build a small 2D penalty-shootout game loop.
4. Move all authoritative match results and coin awards to trusted server-side functions.
5. Add in-app purchases using Apple/Google compliant billing for digital goods.
6. Add moderation, anti-cheat, rate limits, privacy policy and terms before public release.
7. Build store releases with Expo Application Services (EAS).
