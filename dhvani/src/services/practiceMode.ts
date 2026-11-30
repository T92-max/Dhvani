import { PracticeStepNumber } from '../types';

export interface PracticeStepDefinition {
  step: PracticeStepNumber;
  targetHighlight: 'mic' | 'phrase_son' | 'confirm_green' | 'confirm_cancel' | 'emergency' | 'time_question';
  titleEn: string;
  titleKn: string;
  coachEn: string;
  coachKn: string;
  successEn: string;
  successKn: string;
}

export const PRACTICE_STEPS: PracticeStepDefinition[] = [
  {
    step: 1,
    targetHighlight: 'mic',
    titleEn: 'Tap the Microphone',
    titleKn: 'ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ',
    coachEn: 'Step 1 of 6: Tap the big round Microphone button in the middle.',
    coachKn: 'ಹಂತ 1: ಮಧ್ಯದಲ್ಲಿರುವ ದೊಡ್ಡ ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ.',
    successEn: 'Well done! You tapped the microphone.',
    successKn: 'ಚೆನ್ನಾಗಿದೆ! ನೀವು ಮೈಕ್ ಬಟನ್ ಒತ್ತಿದಿರಿ.',
  },
  {
    step: 2,
    targetHighlight: 'phrase_son',
    titleEn: 'Say "Call my son"',
    titleKn: '“ನನ್ನ ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು” ಹೇಳಿ',
    coachEn: 'Step 2 of 6: Say "Call my son" or "Nanna maganige call maadu", or tap the highlighted phrase.',
    coachKn: 'ಹಂತ 2: “ನನ್ನ ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು” ಎಂದು ಹೇಳಿ, ಅಥವಾ ಹೈಲೈಟ್ ಮಾಡಿದ ಉದಾಹರಣೆ ಒತ್ತಿ.',
    successEn: 'Well done! Dhvani found your son.',
    successKn: 'ಚೆನ್ನಾಗಿದೆ! ಧ್ವನಿ ನಿಮ್ಮ ಮಗನನ್ನು ಗುರುತಿಸಿದೆ.',
  },
  {
    step: 3,
    targetHighlight: 'confirm_green',
    titleEn: 'Confirm Call (Green Button)',
    titleKn: 'ಹಸಿರು ಬಟನ್ ಒತ್ತಿ ದೃಢೀಕರಿಸಿ',
    coachEn: 'Step 3 of 6: Look at the photo and name. Now tap the big green button to place a pretend call.',
    coachKn: 'ಹಂತ 3: ಫೋಟೋ ಮತ್ತು ಹೆಸರು ನೋಡಿ. ಈಗ ಅಭ್ಯಾಸ ಕರೆ ಮಾಡಲು ದೊಡ್ಡ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.',
    successEn: 'Well done! That is how you make a safe call.',
    successKn: 'ಚೆನ್ನಾಗಿದೆ! ಸುರಕ್ಷಿತವಾಗಿ ಕರೆ ಮಾಡುವ ವಿಧಾನ ಇದೇ.',
  },
  {
    step: 4,
    targetHighlight: 'confirm_cancel',
    titleEn: 'Practice Cancelling',
    titleKn: 'ರದ್ದು ಮಾಡುವುದನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ',
    coachEn: 'Step 4 of 6: If you ever pick the wrong person, tap the Cancel button. Try tapping Cancel now.',
    coachKn: 'ಹಂತ 4: ತಪ್ಪಾಗಿ ಬೇರೆಯವರನ್ನು ಆಯ್ಕೆ ಮಾಡಿದರೆ ರದ್ದು ಬಟನ್ ಒತ್ತಿ. ಈಗ “ಬೇಡ, ರದ್ದು” ಒತ್ತಿ.',
    successEn: 'Well done! You can always cancel before dialing.',
    successKn: 'ಚೆನ್ನಾಗಿದೆ! ಕರೆ ಹೋಗುವ ಮೊದಲು ಯಾವಾಗ ಬೇಕಾದರೂ ರದ್ದು ಮಾಡಬಹುದು.',
  },
  {
    step: 5,
    targetHighlight: 'emergency',
    titleEn: 'Learn the Emergency Button',
    titleKn: 'ತುರ್ತು ಬಟನ್ ಕಲಿಯಿರಿ',
    coachEn: 'Step 5 of 6: Tap the red Emergency button to see how it works. No real 108 or 112 call will be made.',
    coachKn: 'ಹಂತ 5: ಕೆಂಪು ತುರ್ತು ಬಟನ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ನೋಡಲು ಒತ್ತಿ. ನಿಜವಾದ ಕರೆ ಹೋಗುವುದಿಲ್ಲ.',
    successEn: 'Well done! You know where Emergency help is.',
    successKn: 'ಚೆನ್ನಾಗಿದೆ! ತುರ್ತು ಸಹಾಯ ಬಟನ್ ಎಲ್ಲಿದೆ ಎಂದು ನಿಮಗೆ ಈಗ ಗೊತ್ತಿದೆ.',
  },
  {
    step: 6,
    targetHighlight: 'time_question',
    titleEn: 'Ask the Time or Date',
    titleKn: 'ಸಮಯ ಅಥವಾ ದಿನಾಂಕ ಕೇಳಿ',
    coachEn: 'Step 6 of 6: Ask "What time is it?" or "ಈಗ ಸಮಯ ಎಷ್ಟು?", or tap the highlighted Time button.',
    coachKn: 'ಹಂತ 6: “ಈಗ ಸಮಯ ಎಷ್ಟು?” ಎಂದು ಕೇಳಿ, ಅಥವಾ ಹೈಲೈಟ್ ಮಾಡಿದ ಸಮಯದ ಬಟನ್ ಒತ್ತಿ.',
    successEn: 'Well done! You finished every practice step.',
    successKn: 'ಚೆನ್ನಾಗಿದೆ! ನೀವು ಎಲ್ಲಾ ಅಭ್ಯಾಸ ಹಂತಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದೀರಿ.',
  },
];

export function getPracticeStep(step: PracticeStepNumber): PracticeStepDefinition {
  return PRACTICE_STEPS.find((s) => s.step === step) ?? PRACTICE_STEPS[0];
}
