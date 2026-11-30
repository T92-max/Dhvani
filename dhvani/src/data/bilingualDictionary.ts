export interface BilingualPair {
  en: string;
  kn: string;
}

export const BILINGUAL_DICT = {
  // Home secondary row (3 large buttons)
  nav: {
    medicines: { en: 'Medicines', kn: 'ಔಷಧಿ' },
    recentCalls: { en: 'Recent Calls', kn: 'ಇತ್ತೀಚಿನ ಕರೆ' },
    practice: { en: 'Practice', kn: 'ಅಭ್ಯಾಸ' },
    home: { en: 'Home', kn: 'ಮುಖಪುಟ' },
    contacts: { en: 'Contacts', kn: 'ಸಂಪರ್ಕಗಳು' },
    caregiverHold: { en: 'Hold 3s · Caregiver', kn: '3 ಸೆ. ಒತ್ತಿ · ಪಾಲಕರು' },
  },

  // Generic warm buttons & messages
  common: {
    ok: { en: 'OK', kn: 'ಸರಿ' },
    hearAgain: { en: 'Hear Again', kn: 'ಮತ್ತೆ ಕೇಳಿ' },
    cancel: { en: 'Cancel', kn: 'ರದ್ದು' },
    save: { en: 'Save', kn: 'ಉಳಿಸಿ' },
    skip: { en: 'Skip', kn: 'ಮುಂದಕ್ಕೆ' },
    close: { en: 'Close', kn: 'ಮುಚ್ಚಿ' },
    didntCatch: {
      en: "I didn't catch that. Please try speaking again, or tap one of the big buttons.",
      kn: 'ಕ್ಷಮಿಸಿ, ನಿಮ್ಮ ಮಾತು ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ, ಅಥವಾ ದೊಡ್ಡ ಬಟನ್ ಒತ್ತಿ.',
    },
    wellDone: {
      en: 'Well done!',
      kn: 'ಚೆನ್ನಾಗಿದೆ!',
    },
  },

  // 1. Medicine Reminders
  medicine: {
    screenTitle: { en: 'My Medicines Today', kn: 'ಇಂದಿನ ಔಷಧಿಗಳು' },
    screenSubtitle: {
      en: 'Tap green when you have taken a tablet.',
      kn: 'ಮಾತ್ರೆ ತೆಗೆದುಕೊಂಡ ನಂತರ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.',
    },
    takenBtn: { en: 'Taken', kn: 'ತೆಗೆದುಕೊಂಡೆ' },
    laterBtn: { en: 'Remind me later', kn: 'ನಂತರ' },
    snoozeNote: { en: 'Reminds again in 10 minutes', kn: '10 ನಿಮಿಷಗಳ ನಂತರ ಮತ್ತೆ ನೆನಪಿಸುತ್ತದೆ' },
    voiceReplyPrompt: {
      en: 'Say "Taken" or "Later"',
      kn: '“ತೆಗೆದುಕೊಂಡೆ” ಅಥವಾ “ನಂತರ” ಎಂದು ಹೇಳಿ',
    },
    statusTaken: { en: 'Taken', kn: 'ತೆಗೆದುಕೊಂಡಾಗಿದೆ' },
    statusPending: { en: 'Upcoming', kn: 'ಬಾಕಿ ಇದೆ' },
    statusDue: { en: 'Time Now', kn: 'ಈಗ ಸಮಯ' },
    statusSnoozed: { en: 'Snoozed 10m', kn: '10 ನಿಮಿಷ ಮುಂದೂಡಲಾಗಿದೆ' },
    statusMissed: { en: 'Missed', kn: 'ತಪ್ಪಿಹೋಗಿದೆ' },
    takenSpoken: {
      en: 'Great job! Marked as taken.',
      kn: 'ತುಂಬಾ ಒಳ್ಳೆಯದು! ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.',
    },
    snoozedSpoken: {
      en: 'Okay, I will remind you again in 10 minutes.',
      kn: 'ಸರಿ, 10 ನಿಮಿಷಗಳ ನಂತರ ಮತ್ತೆ ನೆನಪಿಸುತ್ತೇನೆ.',
    },
    missedSpoken: {
      en: 'Reminder marked as missed. You can still take it from the Medicines screen.',
      kn: 'ಈ ಔಷಧಿ ತಪ್ಪಿಹೋಗಿದೆ ಎಂದು ದಾಖಲಾಗಿದೆ. ನೀವು ಇನ್ನೂ ಔಷಧಿ ಪುಟದಿಂದ ತೆಗೆದುಕೊಳ್ಳಬಹುದು.',
    },
    allDoneToday: {
      en: 'You have taken all your medicines for today. Well done!',
      kn: 'ನೀವು ಇಂದಿನ ಎಲ್ಲಾ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ. ತುಂಬಾ ಒಳ್ಳೆಯದು!',
    },
    noRemindersConfigured: {
      en: 'No medicines are scheduled yet. Ask a family member to add them in Caregiver Mode.',
      kn: 'ಇನ್ನೂ ಯಾವುದೇ ಔಷಧಿ ಸೇರಿಸಲಾಗಿಲ್ಲ. ಪಾಲಕರ ವಿಭಾಗದಲ್ಲಿ ಕುಟುಂಬದವರು ಸೇರಿಸಬಹುದು.',
    },
    hearTodayBtn: { en: 'Read Today’s Medicines', kn: 'ಇಂದಿನ ಔಷಧಿ ಕೇಳಿ' },
  },

  // 2. Time, Date & Weather
  info: {
    timeTitle: { en: 'Current Time', kn: 'ಈಗಿನ ಸಮಯ' },
    dateTitle: { en: 'Today’s Day & Date', kn: 'ಇಂದಿನ ವಾರ ಮತ್ತು ದಿನಾಂಕ' },
    weatherTitle: { en: 'Today’s Weather', kn: 'ಇಂದಿನ ಹವಾಮಾನ' },
    loadingWeather: {
      en: 'Checking today’s weather...',
      kn: 'ಇಂದಿನ ಹವಾಮಾನ ನೋಡುತ್ತಿದ್ದೇನೆ...',
    },
    locationDeniedNote: {
      en: 'Location was not shared, so showing weather for your home city.',
      kn: 'ಸ್ಥಳ ಅನುಮತಿ ಇಲ್ಲದ ಕಾರಣ ನಿಮ್ಮ ಊರಿನ ಹವಾಮಾನ ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
    },
    offlineWeatherNote: {
      en: 'You seem to be offline right now, so I cannot fetch live weather. Please check again when connected.',
      kn: 'ಈಗ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ. ಸಂಪರ್ಕ ಬಂದ ನಂತರ ಮತ್ತೆ ಹವಾಮಾನ ಕೇಳಿ.',
    },
  },

  // 3. Call Log with Photos
  callLog: {
    title: { en: 'Recent Calls', kn: 'ಇತ್ತೀಚಿನ ಕರೆ' },
    subtitle: {
      en: 'Tap any person to confirm and call again.',
      kn: 'ಮತ್ತೆ ಕರೆ ಮಾಡಲು ಯಾರ ಚಿತ್ರವನ್ನಾದರೂ ಒತ್ತಿ.',
    },
    today: { en: 'Today', kn: 'ಇಂದು' },
    yesterday: { en: 'Yesterday', kn: 'ನಿನ್ನೆ' },
    earlier: { en: 'Earlier', kn: 'ಹಿಂದಿನವು' },
    emptyTitle: {
      en: "You haven't called anyone yet today.",
      kn: 'ನೀವು ಇಂದು ಇನ್ನೂ ಯಾರಿಗೂ ಕರೆ ಮಾಡಿಲ್ಲ.',
    },
    emptySubtitle: {
      en: 'Tap the microphone or a family photo whenever you want to call.',
      kn: 'ಕರೆ ಮಾಡಲು ಮೈಕ್ ಬಟನ್ ಅಥವಾ ಕುಟುಂಬದ ಚಿತ್ರ ಒತ್ತಿ.',
    },
    whoCalledTodayTitle: { en: 'Who You Called Today', kn: 'ಇಂದು ನೀವು ಮಾಡಿದ ಕರೆಗಳು' },
  },

  // 4. Practice Mode
  practice: {
    bannerText: {
      en: 'PRACTICE – no real calls',
      kn: 'ಅಭ್ಯಾಸ – ನಿಜವಾದ ಕರೆ ಇಲ್ಲ',
    },
    exitBtn: { en: 'Exit Practice', kn: 'ಅಭ್ಯಾಸ ನಿಲ್ಲಿಸಿ' },
    pretendConnectedTitle: {
      en: 'Pretend call connected',
      kn: 'ಅಭ್ಯಾಸ ಕರೆ ಸಂಪರ್ಕವಾಗಿದೆ',
    },
    pretendConnectedSubtitle: {
      en: 'This is only practice. No real phone call was placed.',
      kn: 'ಇದು ಕೇವಲ ಅಭ್ಯಾಸ. ನಿಜವಾದ ಕರೆ ಹೋಗಿಲ್ಲ.',
    },
    endPretendBtn: {
      en: 'End Practice Call',
      kn: 'ಅಭ್ಯಾಸ ಕರೆ ಮುಗಿಸಿ',
    },
    emergencyPracticeNote: {
      en: 'In a real emergency, tapping the red button helps you call 108 / 112 after confirming. In Practice Mode, no real emergency call is made.',
      kn: 'ನಿಜವಾದ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ ದೃಢೀಕರಿಸಿದರೆ 108 / 112 ಗೆ ಕರೆ ಹೋಗುತ್ತದೆ. ಅಭ್ಯಾಸದಲ್ಲಿ ನಿಜವಾದ ಕರೆ ಹೋಗುವುದಿಲ್ಲ.',
    },
    completionTitle: {
      en: 'Well done! Practice Complete!',
      kn: 'ಚೆನ್ನಾಗಿದೆ! ಅಭ್ಯಾಸ ಪೂರ್ಣವಾಗಿದೆ!',
    },
    completionBody: {
      en: 'You now know how to call by voice, confirm or cancel safely, use Emergency, and ask the time.',
      kn: 'ಈಗ ನೀವು ಧ್ವನಿಯಿಂದ ಕರೆ ಮಾಡಲು, ದೃಢೀಕರಿಸಲು, ರದ್ದು ಮಾಡಲು, ತುರ್ತು ಬಟನ್ ಬಳಸಲು ಮತ್ತು ಸಮಯ ಕೇಳಲು ಕಲಿತಿದ್ದೀರಿ.',
    },
    completionSpoken: {
      en: 'Well done! You completed Dhvani practice. You are ready to make calls safely anytime.',
      kn: 'ಚೆನ್ನಾಗಿದೆ! ನೀವು ಧ್ವನಿ ಅಭ್ಯಾಸವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದೀರಿ. ಈಗ ನೀವು ಸುಲಭವಾಗಿ ಕರೆ ಮಾಡಬಹುದು.',
    },
    backHomeBtn: { en: 'Go to Home Screen', kn: 'ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ' },
    runAgainBtn: { en: 'Practice Again', kn: 'ಮತ್ತೆ ಅಭ್ಯಾಸ ಮಾಡಿ' },
  },

  // 5. Caregiver Mode
  caregiver: {
    gateTitle: { en: 'Caregiver Mode PIN', kn: 'ಪಾಲಕರ ವಿಭಾಗದ ಪಿನ್' },
    gateSubtitle: {
      en: 'Enter the 4-digit caregiver PIN to change contacts, medicines, or settings. Default PIN: 1234',
      kn: 'ಸಂಪರ್ಕಗಳು, ಔಷಧಿ ಅಥವಾ ಸೆಟ್ಟಿಂಗ್ ಬದಲಿಸಲು 4 ಅಂಕಿಯ ಪಿನ್ ನಮೂದಿಸಿ. ಪೂರ್ವನಿಯೋಜಿತ ಪಿನ್: 1234',
    },
    wrongPin: {
      en: 'That PIN did not match. Please try again.',
      kn: 'ಪಿನ್ ಸರಿಯಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    },
    dashboardTitle: { en: 'Caregiver Settings', kn: 'ಪಾಲಕರ ಸೆಟ್ಟಿಂಗ್‌ಗಳು' },
    exitCaregiver: { en: 'Back to Senior View', kn: 'ಹಿರಿಯರ ಪರದೆಗೆ ಹಿಂತಿರುಗಿ' },
  },
} as const;
