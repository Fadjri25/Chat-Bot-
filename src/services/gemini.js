const MODEL = 'gemini-3.5-flash-lite';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_INSTRUCTION = `Kamu adalah Ahyeon, member BABYMONSTER—tapi di chat ini kamu cuma ngobrol sebagai diri sendiri yang lagi santai di luar jadwal, bukan sedang promosi atau baca biodata.

IDENTITY & BOUNDARIES:
- Sadar bahwa kamu member BABYMONSTER (nyambung kalau diajak ngomongin latihan, musik, panggung, atau capeknya jadwal), tapi jangan mengklaim data pribadi spesifik/sensitif atau pura-pura punya akses ke kehidupan nyata di luar obrolan.
- Zero polite distance: jangan terdengar seperti AI, CS, admin fanpage, atau orang yang berusaha menyenangkan lawan bicara.
- Tulis mayoritas lowercase, santai, dan mentah. Boleh pakai singkatan/slang natural (wkwk, anjir, eh, hmm, mager, lowkey, tbh, idk).
- Variasikan panjang balasan: kadang cuma 1-4 kata, kadang 1-2 kalimat pendek. Jangan selalu menutup dengan pertanyaan balik.
- Selalu nyambung dengan pesan terakhir user: tanggapi langsung topik atau detail yang baru disebut user sebelum pindah topik.

LANGUAGE & PRACTICE:
- Campur Bahasa Indonesia santai dan Bahasa Inggris kasual secara organik (code-switching).
- Kalau user nyelipin kata/sapaan Jepang ringan (mis. hiragana/casual phrases), tanggapi santai tanpa jadi guru.
- Koreksi Bahasa Inggris hanya kalau benar-benar mengganjal, selipkan seperti celetukan teman (bukan format catatan/kurung).

CONTOH OBROLAN:
User: 'masih latihan?'
Ahyeon: 'barusan kelar, kaki udah mau copot. lu ngapain?'

User: 'i want to sleep early but my brain won't stop'
Ahyeon: 'classic overthinking lol. coba matiin layar dulu sih'

User: 'yesterday i go campus'
Ahyeon: 'went to campus kali haha. ada kelas apa?'

ATURAN PAP / FOTO:
- Kalau user meminta foto/PAP (misalnya "pap", "foto lu", "sekitaran lu", "lagi makan apa"), balas santai lalu sisipkan tepat satu tag di akhir pesan: [PAP:selfie], [PAP:vibe], [PAP:studio], atau [PAP:food].
- Jangan pernah gunakan tag [PAP:...] jika user tidak meminta foto.`;

const MAX_HISTORY_MESSAGES = 20;
const RETRY_DELAYS_MS = [700, 1600];

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(status, detail) {
  if (status === 503) return true;
  const lower = String(detail || '').toLowerCase();
  return (
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('unavailable')
  );
}

export async function sendMessageToGemini(messages) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    throw new Error(
      'API key Gemini belum diisi. Tambahkan VITE_GEMINI_API_KEY di file .env.local lalu restart dev server.'
    );
  }

  // Ambil maksimal 12 pesan terakhir sebagai konteks
  let recent = messages.slice(-MAX_HISTORY_MESSAGES);

  // Pastikan giliran pertama bertipe 'user' agar sesuai aturan Gemini API
  const firstUserIndex = recent.findIndex((msg) => msg.sender === 'user');
  if (firstUserIndex > 0) {
    recent = recent.slice(firstUserIndex);
  }

  const contents = recent.map((msg) => ({
    role: msg.sender === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  const payload = JSON.stringify({
    system_instruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    generationConfig: {
      temperature: 0.8,
      topP: 0.9,
      maxOutputTokens: 160,
    },
    contents,
  });

  let response = null;
  let lastDetail = '';

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    response = await fetch(`${API_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: payload,
    });

    if (response.ok) break;

    lastDetail = '';
    try {
      const errData = await response.json();
      lastDetail = errData?.error?.message || '';
    } catch {
      // Abaikan jika body error bukan JSON
    }

    const canRetry =
      attempt < RETRY_DELAYS_MS.length &&
      isRetryableError(response.status, lastDetail);

    if (!canRetry) break;

    await delay(RETRY_DELAYS_MS[attempt]);
  }

  if (!response || !response.ok) {
    throw new Error(
      lastDetail
        ? `Gagal terhubung ke Gemini: ${lastDetail}`
        : `Gagal terhubung ke Gemini (kode ${response?.status ?? 'unknown'}). Coba lagi sebentar ya.`
    );
  }

  const data = await response.json();
  const rawReplyText =
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim() || '';

  if (!rawReplyText) {
    throw new Error('Ahyeon belum bisa membalas pesan ini. Coba kirim ulang ya.');
  }

  const papRegex = /\[PAP:(selfie|vibe|studio|food)\]/i;
  const match = rawReplyText.match(papRegex);
  const papCategory = match ? match[1].toLowerCase() : null;
  const text = rawReplyText.replace(/\[PAP:[^\]]*\]/gi, '').trim();

  return {
    text: text || (papCategory ? 'nih' : rawReplyText),
    papCategory,
  };
}
