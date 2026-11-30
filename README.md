# Dhvani (ಧ್ವನಿ)

**Voice-first calling for Indian senior citizens.** Speak in Kannada, English or Kanglish, and Dhvani finds the contact, shows a photo confirmation, and only then calls.

Built for the **Scaler x Wispr Flow Hackathon** by **Team Elite 3**: TEJUSHREE B M, CHAITRA M, SHRUSTI R V.


## The problem

Seniors struggle with small English menus and dialpads, and fear calling the wrong person by mistake. Dhvani replaces them with one big mic button, natural speech, and a mandatory confirmation step.

## Features

- **Voice calling:** "Call my son", "Maganige call maadu", "Doctor-ge phone maadi".
- **Confirmation before every call:** large photo, name and relationship, spoken prompt, tap green or say Yes.
- **Medicine reminders:** spoken alerts with pill photo; reply "Taken" or "Later".
- **Daily answers by voice:** time, date, weather, recent calls.
- **Practice Mode:** try everything with no real calls.
- **Caregiver Mode:** 3-second long-press plus PIN to manage contacts and medicines.
- **Voice input:** browser microphone (Web Speech API) or Wispr Flow dictation. `[CHECK: describe how your build uses Wispr Flow]`

Languages: Kannada, English and Kanglish.

## Run with Docker

Requires Docker Desktop.

```bash
git clone https://github.com/T92-max/Dhvani.git
cd Dhvani/dhvani
cp .env.example .env
docker compose up --build
```

Open **http://localhost:3000** in Chrome. Stop with `Ctrl + C`, then `docker compose down`.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Gemini key for AI-assisted features. `[CHECK: match your code]` |
| `PORT` | Optional | Server port, default `3000` |

## Run without Docker

Requires Node.js 22+.

```bash
cd Dhvani/dhvani
npm install --legacy-peer-deps
npm run dev
```

## Try it

Use Chrome and allow the microphone. Tap the mic and say "Call my son" or "Maganige call maadu", then tap green or say Yes. Caregiver Mode: hold the caregiver link for 3 seconds, PIN `1234` `[CHECK]`.

## Limitations

- Kannada speech recognition varies by device; the confirmation step keeps mistakes safe.
- Data is stored in the browser, not synced to a server.
- Microphone needs `localhost` or HTTPS. Calls open the phone's dialler, so test on a phone.
