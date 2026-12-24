import { formatsOf } from '../format';

const f = formatsOf('en');

/** Signing in, the session, settings and the page about the demo. */
export const account = {
  signIn: {
    title: 'Sign in',
    email: 'Email',
    password: 'Password',
    showPassword: 'Show the password',
    hidePassword: 'Hide the password',
    button: 'Sign in',
    emailNeeded: 'Write your email.',
    emailWrong: 'This does not look like an email.',
    passwordNeeded: 'Write your password.',
    noAccount: 'No account? Look around as an employee, a manager, finance or an administrator.',
    lookAround: 'Look around without an account',
  },

  session: {
    over: 'You were signed out',
    overText: 'Sign in again, and you are back on this page.',
    visitOver: 'Your visit is over',
    visitOverText: 'What you did here was deleted after two days. Start a new one?',
    visitLost: 'Your visit cannot be opened again. Start a new one?',
    startNew: 'Start a new visit',
  },

  settings: {
    title: 'Settings',
    you: 'You',
    name: 'Name',
    job: 'Position',
    email: 'Email',
    department: 'Department',
    bankAccount: 'Bank account',
    accountEnd: (last4: string) => `ends with ${last4}`,
    noAccount: 'none on file',
    look: 'Look',
    light: 'Light',
    dark: 'Dark',
    likePhone: 'Like the phone',
    likeDevice: 'Like the device',
    lessMotion: 'Less motion',
    lessMotionHint: 'Nothing slides or prints. Everything is there at once.',
    language: 'Language',
    english: 'English',
    arabic: 'العربية',
    signOutTitle: 'Sign out?',
    /** Pictures that have not gone up yet are lost with the session. */
    receiptsLost: (receipts: number) =>
      receipts === 1
        ? '1 receipt is only on this device. Signing out deletes it.'
        : `${f.number(receipts)} receipts are only on this device. Signing out deletes them.`,
    stay: 'Stay',
    password: 'Password',
    changePassword: 'Change the password',
    currentPassword: 'Your password now',
    newPassword: 'The new one',
    newPasswordHint: 'At least 12 characters.',
    passwordChanged: 'Password changed. All your other devices are signed out.',
  },

  about: {
    title: 'About this demo',
    what: 'Masroof is an expense app. You photograph a receipt, it reads the details, tells you the rules before you submit, and follows the money until you have it back.',
    portfolio: 'It is a portfolio project. No company runs on it.',
    madeUp: 'What is made up',
    madeUpText:
      'The company Seventh Dune Consulting, its people, the shops, the receipts, the cards and all numbers. The people around you go on spending while you look.',
    real: 'What is real',
    realText: 'This happens on the server while you watch. Each line leads to its code.',
    realReading: 'Reading the picture of a receipt',
    realRules: 'The rules and their sentences',
    realMatching: 'Finding the receipt for a card payment',
    realVat: 'The VAT and what can be reclaimed',
    reader: 'Who reads the receipts',
    readerClaude:
      'Claude reads the receipts here. If it does not answer, our own reader does it and says so.',
    readerRules:
      'Our own reader does it here: Tesseract takes the text out of the picture, then rules find the shop, the day, the total and the VAT.',
    visit: 'Your visit',
    /** "Everything you do is deleted on 26 December at 16:10." */
    visitEnds: (moment: string, day: string) =>
      `Everything you do is deleted on ${Number(day.slice(8))} ${f.monthName(day)} at ${f.time(moment)}.`,
    startAgain: 'Start again',
    startAgainText:
      'You get a new person with new receipts. What you did so far is gone from your screen.',
    notAdvice: 'Not advice',
    notAdviceText:
      'The VAT is worked out from the law as we read it. Nobody has checked it as a tax adviser.',
    code: 'The code',
    codeServer: 'Server, in Kotlin',
    codeApp: 'This app, in React Native',
    version: (version: string) => `Version ${version}`,
    licences: 'Type: Cairo and Azeret Mono, SIL Open Font License. Icons: Lucide, ISC licence.',
  },
};
