// Server-side facts about each game. Titles and lines here are used in link previews on X and WhatsApp.
// minSeconds: a run faster than this cannot be real, so it is not counted.
export const GAMES = {
  boss: {
    title: 'Boss, Chutti Chahiye!', minSeconds: 15, levels: 7,
    intro: 'Bas ek din ki chutti chahiye. Boss dega nahi.',
    result: (t) => `${t} lage chutti lene mein. Mili bhi toh Sunday ki 😭`
  },
  tatkal: {
    title: 'Tatkal Milega Kya?', minSeconds: 15, levels: 6,
    intro: 'Bas ek ticket book karni hai. Website karne nahi degi.',
    result: (t) => `${t} ladai ki. Waiting list 847 mila 😭`
  },
  auto: {
    title: 'Bhaiya, Meter Se Chaloge?', minSeconds: 12, levels: 5,
    intro: 'Bas auto wale ko meter se chalana hai. Best of luck.',
    result: (t) => `${t} mein auto mil gaya. Doosre area mein utaar diya 😭`
  },
  shaadi: {
    title: 'Shaadi Kab Karoge?', minSeconds: 20, levels: 5,
    intro: 'Ek shaadi. Sau aunty. Bina jawab diye nikalna hai.',
    result: (t) => `${t} tak aunty se bacha. Sunday ko rishta aa raha hai 😭`
  },
  upi: {
    title: 'UPI Ho Gaya Kya?', minSeconds: 12, levels: 5,
    intro: 'Bas ₹10 ki chai ka payment karna hai. Aaya nahi bhaiya.',
    result: (t) => `${t} lage ₹10 bhejne mein. Chai thandi ho gayi 😭`
  }
};

export const formatTime = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`);
