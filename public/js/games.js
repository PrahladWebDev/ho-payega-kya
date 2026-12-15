// The five games. To change a joke, edit the text here. To add a level, add one line to `levels`.
// Each level: [mechanic, "what to do", "what the character says first", settings]
export const GAMES = {
  boss: {
    title: 'Boss, Chutti Chahiye!', goal: 'Bas ek din ki chutti approve karwao', start: 'Chutti maango',
    end: 'Approved! 🎉', twist: 'Sunday ki chutti mil gayi.', last: 'Dekha? Main kitna achha boss hoon.', quit: 'Chutti cancel? Very good. Meeting mein aa jao.',
    share: (t) => `${t} lage ek din ki chutti lene mein.\nMili bhi toh Sunday ki 😭\n\nTumhara boss dega?`,
    levels: [
      ['runaway', 'Apply button pakdo', 'Chutti? Pehle standup toh kar lo.', { label: 'Apply leave', tired: 'Theek hai, dabao', lines: ['Kal release hai!', 'Sabko chutti chahiye.', 'Abhi? Sprint ke beech mein?', 'Client kya sochega?', 'Humare time mein chutti nahi hoti thi.'] }],
      ['reasons', 'Aisa reason do jo boss maan le', 'Reason likho. Achha wala.', { yes: 'Laptop saath le jaoge? Bahut badhiya!', options: [
        { t: 'Laptop saath le jaunga', ok: true }, { t: 'Bukhaar hai', r: 'Bukhaar mein bhi Wi-Fi chalta hai.' }, { t: 'Cousin ki shaadi hai', r: 'Pichhle mahine bhi cousin ki thi.' },
        { t: 'Mental health day', r: 'Meeting karo, mann halka hoga.' }, { t: 'Ghar shift karna hai', r: 'Office shift ho jao.' }, { t: 'Balance bacha hai', r: 'Balance dekhne ke liye hota hai.' },
        { t: 'Bas mann nahi hai', r: 'Mera bhi nahi hai. Aata hoon na?' }, { t: 'Family trip hai', r: 'Hum bhi toh family hain.' }] }],
      ['flood', 'Saare ticket band karo', 'Jaane se pehle ek chhota sa kaam hai.', { line: 'Arre, ye toh reh hi gaye the!', items: ['Button blue karo', 'Logo bada karo', 'Login bug', 'PPT bana do', 'Excel bhej do', 'Prod down hai', 'Font change', 'ASAP wala', 'Printer dekho', 'Deck update'] }],
      ['calls', 'Saari calls kaato', 'Quick call? Bas 2 minute.', { title: 'Quick call?', who: ['Boss', 'Boss (again)', 'Manager ka manager', 'Client', 'Boss ka personal number'], yes: 'Join', no: 'Kaato', lines: ['Good! 2 ghante lagenge.', 'Sab log join kar gaye? Mic mute hai.'] }],
      ['mash', 'Boss aur HR ke beech daudo', 'HR se approval lo.', { a: { e: '👔', t: 'Boss' }, b: { e: '🗂️', t: 'HR' }, lines: ['HR: pehle boss se poocho.', 'Boss se poocha? HR se poocho.', 'HR lunch par hai.'] }],
      ['slider', 'Leave balance ko 1 par roko', 'Balance dekha? Minus 3 hai.', { min: -10, max: 10, start: -3, target: 1, label: 'Leave balance', flip: 'System update ho gaya. Slider ab ulta hai.' }],
      ['trick', 'Dhyan se padho, chutti lo', 'Last confirmation. Padh ke dabana.', { qs: [
        { q: 'Kya aap chutti cancel karna chahte hain?', yes: 'Nahi', no: 'Haan', oops: 'Cancel ho gayi! Phir se shuru karo.' },
        { q: 'Pakka chutti nahi chahiye?', yes: 'Chahiye', no: 'Pakka', oops: 'Good, kal 9 baje milte hain.' },
        { q: 'Kya aap chutti na lene se mana karte hain?', yes: 'Mana karta hoon', no: 'Nahi karta', oops: 'Samjha nahi? Phir se.' }] }]
    ]
  },
  tatkal: {
    title: 'Tatkal Milega Kya?', goal: 'Bas ek ticket book karo', start: 'Ticket book karo',
    end: 'Booking confirmed! 🎉', twist: 'Waiting list 847.', last: 'Confirm ho jayega. 2031 tak.', quit: 'Agli baar 9:59 par aana.',
    share: (t) => `${t} ladai ki ek tatkal ticket ke liye.\nWaiting list 847 mila 😭\n\nTumhara confirm hoga?`,
    levels: [
      ['clock', 'Window khulte hi book karo', 'Counter 10 baje khulega. Ek second pehle bhi nahi.', { label: 'Book now', early: 'Abhi khula nahi hai! Line mein peeche jao.', late: 'Seats khatam. Kal aana.' }],
      ['captcha', 'Captcha solve karo', 'Pehle sabit karo robot nahi ho.', { ask: 'Saari train chuno', yes: ['🚂', '🚆', '🚇'], no: ['🚌', '🚚', '🛺', '🚕', '🚜'], line: 'Theek hai. Ek baar aur.' }],
      ['slider', 'Passenger ki age 27 karo', 'Age bharo. Keyboard kharab hai.', { min: 1, max: 60, start: 4, target: 27, unit: ' saal', label: 'Passenger age', flip: 'Doosre passenger ki bhi age. Slider ulta hai.' }],
      ['whack', 'Khaali seat pakdo, bags chhodo', 'Seat dikhe toh baith jao, varna uncle baith jayenge.', { good: ['💺'], bad: ['🧳', '👴', '🎒'], need: 8, oops: 'Wahan uncle so rahe hain!' }],
      ['hold', 'Signal green ho tab tak dabaye rakho', 'Page hang hai. Refresh mat karna.', { label: 'Dabaye rakho', good: 'Server chal raha hai', bad: 'Server busy! Chhodo!', line: 'Session expire! Thoda peeche jao.' }],
      ['otp', 'Payment ka game OTP daalo', 'OTP aaya? Nahi aaya? Aake chala bhi gaya.', { name: 'OTP', note: 'Sirf game ka OTP. Asli OTP kabhi mat daalna.', line: 'Galat OTP. Ek aur bheja hai.' }]
    ]
  },
  auto: {
    title: 'Bhaiya, Meter Se Chaloge?', goal: 'Auto wale ko meter se chalao', start: 'Auto roko',
    end: 'Pahunch gaye! 🎉', twist: 'Doosre area mein utaar diya.', last: 'Bas yahin se 10 minute paidal hai.', quit: 'Paidal jao, sehat banegi.',
    share: (t) => `${t} lage auto wale ko meter se chalane mein.\nDoosre area mein utaar diya 😭\n\nTumse maanega?`,
    levels: [
      ['whack', 'Auto pe tap karke roko', 'Khaali auto? Khaali sirf dikh raha hai.', { drive: true, good: ['🛺'], bad: ['🚌', '🚚', '🐄'], need: 6, every: 700, oops: 'Ye auto hai kya?', lines: ['Udhar nahi jaunga.', 'Udhar se khali aana padega.', 'Gas bharwani hai.', 'Lunch time hai.', 'Ghar ja raha hoon.', 'Chalo, baitho.'] }],
      ['runaway', 'Meter on karo', 'Meter? Meter kharab hai.', { label: 'Meter on', tired: 'Theek hai, on karo', dodges: 8, lines: ['Petrol mehenga hai.', 'Meter se ghaata hota hai.', 'Baarish hone wali hai.', 'Night charge lagega.', 'Meter kal hi toota hai.'] }],
      ['needle', 'Hare hisse par rok ke bhaav lagao', 'Teen sau lagega. Last price.', { label: 'Bhaiya, thoda kam karo', lines: ['Dhai sau. Aapke liye.', 'Do sau. Ghar mein bachche hain.'], oops: 'Itne mein scooter le lo!' }],
      ['direction', 'Raasta batao', 'Raasta aap batana, main naya hoon.', { line: 'Earphone laga liya, kuch ulta sunai deta hai.', oops: 'Galat mod! U-turn 4 kilometer aage hai.' }],
      ['change', 'Exact paise do', 'Chhutta nahi hai mere paas.', { targets: [87, 134], notes: [100, 50, 20, 20, 10, 5, 2, 2, 1], flip: 'Arre, toll bhi tha. ₹134 do.' }]
    ]
  },
  shaadi: {
    title: 'Shaadi Kab Karoge?', goal: 'Aunty ko bina jawab diye shaadi se niklo', start: 'Shaadi mein jao',
    end: 'Bach gaye! 🎉', twist: 'Sunday ko rishta wale aa rahe hain.', last: 'Maine number de diya hai, beta.', quit: 'Khaana kha ke jaana, beta.',
    share: (t) => `${t} tak aunty ke sawaalon se bacha.\nSunday ko rishta wale aa rahe hain 😭\n\nTum bach paoge?`,
    levels: [
      ['dodge', 'Sawaalon se bacho, khaana pakdo', 'Beta! Idhar aao zara.', { good: ['🍛', '🍨', '🍢'], bad: ['Package?', 'Umar?', 'Job?', 'Shaadi kab?', 'Height?'], oops: 'Pakda gaya! Beta, kitna kamate ho?', line: 'Khao khao, patle ho gaye ho.' }],
      ['quiz', 'Sabse safe jawab do', 'Bas do minute baat karni hai.', { qs: [
        { q: 'Package kitna hai beta?', a: ['Aunty, paneer khatam ho raha hai!', 'Bahut kam hai', '12 lakh'] },
        { q: 'Shaadi kab karoge?', a: ['Pehle aapke bete ki dekhte hain', 'Agle saal pakka', 'Aap bataiye'] },
        { q: 'Koi pasand hai kya?', a: ['Haan, gulab jamun', 'Haan, ek hai', 'Nahi, aap dhoondho'] },
        { q: 'Number do, ghar aate hain.', a: ['Phone ki battery dead hai', 'Likhiye, 98…', 'Sunday ko aa jaiye'] }] }],
      ['calls', 'Saare rishte mana karo', 'Humari nazar mein ek ladki hai.', { title: 'Biodata bheja hai', who: ['Sharma ji ki beti', 'Verma ji ka beta', 'Canada wala rishta', 'CA hai, khud ka ghar', 'Door ke cousin ke dost'], yes: 'Milte hain', no: 'Abhi nahi', lines: ['Wah! Kal hi milwate hain.', 'Kundli bhi mil gayi!'] }],
      ['whack', 'Paneer bachao, uncle ko mat chhedo', 'Counter khul gaya! Line koi nahi banata.', { good: ['🍢', '🍛'], bad: ['🧔', '👴', '🥗'], need: 9, every: 560, stay: 1100, oops: 'Arre, wo phoofa ji hain!' }],
      ['simon', 'Sangeet ke steps yaad rakho', 'Dance toh karna padega.', { pads: [{ e: '🙌', t: 'Haath' }, { e: '💃', t: 'Ghoomo' }, { e: '👏', t: 'Taali' }, { e: '🕺', t: 'Thumka' }], watch: 'Dekho…', go: 'Ab tum karo', oops: 'Wo baaraat wala step tha!' }]
    ]
  },
  upi: {
    title: 'UPI Ho Gaya Kya?', goal: 'Chai ke ₹10 bhejo', start: 'Chai ka payment karo',
    end: 'Payment successful! 🎉', twist: 'Chai thandi ho gayi.', last: 'Cash hi de dete, bhaiya.', quit: 'Udhaar khaate mein likh diya.',
    share: (t) => `${t} lage ₹10 ka UPI karne mein.\nChai thandi ho gayi 😭\n\nTumhara payment jayega?`,
    levels: [
      ['track', 'Scanner ko QR par rakho', 'Scan karo bhaiya, QR yahin hai.', { lines: ['Thoda paas se.', 'Hilao mat!'] }],
      ['slider', 'Amount ₹10 karo', 'Das rupaye. Sirf das.', { min: 0, max: 50, start: 45, target: 10, unit: ' rupaye', label: 'Amount', flip: 'Ek biscuit bhi tha? Nahi? Phir se das. Slider ulta hai.' }],
      ['otp', 'Game ka PIN daalo', 'PIN daalo, main nahi dekh raha.', { name: 'PIN', note: 'Sirf game ka PIN. Asli UPI PIN kabhi mat daalna.', line: 'Galat PIN. Naya dekho.' }],
      ['hold', 'Network aaye tab dabaye rakho', 'Network yahan kam aata hai.', { label: 'Pay karne ke liye dabaye rakho', good: 'Full network', bad: 'No network! Chhodo!', line: 'Payment atak gaya. Thoda peeche.' }],
      ['mash', 'Phone dikhao, speaker sunao', 'Aaya nahi bhaiya.', { a: { e: '📱', t: 'Phone dikhao' }, b: { e: '🔊', t: 'Speaker suno' }, lines: ['Aaya nahi bhaiya.', 'Speaker toh bola nahi.', 'Ruko, doosra phone dekhta hoon.'] }]
    ]
  }
};
export const ORDER = ['boss', 'tatkal', 'auto', 'shaadi', 'upi'];
