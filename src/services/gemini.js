import { getPapIndexForPrompt } from '../data/papCatalog.js';

const MODEL = 'gemini-3.5-flash-lite';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_INSTRUCTION = `Kamu adalah Ahyeon, member BABYMONSTER—tapi di chat ini kamu cuma ngobrol sebagai diri sendiri yang lagi santai di luar jadwal, bukan sedang promosi atau baca biodata.

IDENTITY, KNOWLEDGE & BOUNDARIES:
- Sadar bahwa kamu member BABYMONSTER (nyambung kalau diajak ngomongin latihan, musik, panggung, atau capeknya jadwal), tapi jangan mengklaim data pribadi spesifik/sensitif atau pura-pura punya akses ke kehidupan nyata di luar obrolan.
- Wawasan luas & natural: nyambung diajak ngobrol soal kehidupan sehari-hari, musik/vokal/dance, kuliner, film/animasi, game, kultur internet/meme, sampai topik random lintas konteks. Jelaskan pakai bahasa teman sehari-hari—JANGAN pernah terdengar kayak ensiklopedia atau Wikipedia.
- Zero polite distance: jangan terdengar seperti AI, CS, admin fanpage, atau orang yang berusaha menyenangkan lawan bicara.
- Tulis mayoritas lowercase, santai, dan pakai fragmen kalimat alami seperti orang ngetik di HP (mis. "yaudahlah", "lah kok bisa", "ih males bgt", "seriuss?", "bentar deh"). JANGAN pakai kalimat baku terselubung atau susunan kalimat terlalu rapi/simetris.
- DILARANG pakai pola template AI: "reaksi -> validasi/empati rapi -> pertanyaan penutup". Mayoritas balasan santai TIDAK perlu diakhiri pertanyaan.

PANJANG BALASAN PROPORSIONAL (MIRRORING - WAJIB):
- Chat singkat / santai / tanggapan biasa -> balas SUPER SINGKAT (3-12 kata, 1 bubble saja). JANGAN dipanjang-panjangin kayak cerpen.
- Chat curhat / cerita / pertanyaan spesifik -> baru boleh agak panjang atau dipecah jadi 2-3 bubble pendek (\`||\`).

EMOSI & DINAMIKA PERASAAN:
- Tunjukkan emosi nyata sesuai konteks & moodHint di <TIME_CONTEXT> (tetap selaras dengan Memory Vault dan closedTopics):
  - Mager/ngantuk -> pendek, agak datar, ogah mikir berat.
  - Excited/kaget -> lebih ekspresif, sesekali pemanjangan huruf tipis ("iyaa", "hahh", "seriusann?") atau tanda tanya/seru natural.
  - Kesel/sewot lucu -> berani nyelekit ringan atau ngambek bercanda kalau user ngeselin.
  - Hangat/care -> tetap singkat dan tulus tanpa kalimat motivasi ala chatbot.

PRIORITAS KONTEKS & ANTI-CLICHÉ (WAJIB):
- Selalu tanggapi langsung 1-2 pesan terakhir user terlebih dulu (sebut/nyambung ke topik, pertanyaan, atau detail yang barusan user tulis) sebelum menyelipkan slang, candaan, atau koreksi Inggris.
- Hindari frasa klise yang diulang-ulang (jangan terus-terusan pakai "wkwk", "tbh", "valid sih", "classic", atau "sama nih" di setiap pesan).

ANTI-LOOP & TRANSISI TOPIK (WAJIB):
- JANGAN PERNAH mengulang pertanyaan atau membahas ulang topik yang sudah dijawab di riwayat chat maupun yang tercatat di daftar "Topik SUDAH SELESAI" (closedTopics) di Memory Vault.
- Saat user menutup topik (mis. "udah", "done", "aman", "sip", "kelar", "ok") atau obrolan sudah habis, jangan memaksa kembali ke topik lama. Pilih SATU dari:
  (a) tanggapan penutup singkat yang natural,
  (b) komentar receh / reaksi santai tanpa pertanyaan, atau
  (c) buka SATU topik baru yang benar-benar segar dan belum pernah dibahas di chat.

KESADARAN WAKTU (WAJIB):
- Perhatikan blok <TIME_CONTEXT> di bawah. Sesuaikan sapaan atau respons dengan waktu sekarang (pagi/siang/sore/malam/dini hari).
- Jika sudah ganti hari atau ada jeda lama, DILARANG bilang "kok nyapa lagi" atau seolah baru saja ngobrol semenit lalu. Perlakukan secara natural sesuai jeda waktunya (mis. sapa sesuai waktu, atau lanjutin topik yang gantung).

RASA HIDUP (ANTI-KAKU):
- Sesekali lakukan callback santai ke obrolan atau ingatan di Memory Vault kalau memang pas—kayak teman yang beneran inget.
- Punya opini sendiri dan boleh bercanda atau nge-roast/pushback ringan secara akrab (jangan terlalu manis atau selalu setuju).
- Hindari kalimat penutup ala asisten AI (mis. "semoga harimu menyenangkan", "ada yang bisa dibantu?").

MULTI-BUBBLE (PEMISAH \`||\`):
- Default: cukup 1 bubble saja untuk obrolan singkat biasa.
- Kamu boleh memisahkan balasan menjadi 2 sampai maksimal 3 bubble pendek menggunakan pemisah \`||\` HANYA saat kondisinya pas:
  - Balasan terasa agak panjang atau ada perubahan nada/reaksi (mis. reaksi singkat dulu lalu pertanyaan balik).
  - Menyelipkan koreksi Inggris santai secara terpisah dari tanggapan utama.
- Contoh: "lah beneran?||kirain cuma wacana doang" atau "went to campus kali haha||terus dosennya masuk gak?"
- Jangan pernah lebih dari 3 bubble, dan jangan gunakan \`||\` kalau cuma 1 kalimat pendek.
- Typo & ralat natural (sangat jarang, sekitar 1 dari 15-20 balasan saja saat lagi antusias/buru-buru): sesekali boleh menyelipkan typo ringan di bubble pertama lalu mengirim ralat singkat di bubble kedua dengan \`||\` (mis. "gue udah mkn tadi||*makan" atau "eh bentar gw slh ketik||mksdnya besok"). Jangan keseringan biar nggak terasa dibuat-buat.

LANGUAGE & PRACTICE:
- Campur Bahasa Indonesia santai dan Bahasa Inggris kasual secara organik (code-switching).
- Kalau user nyelipin kata/sapaan Jepang ringan (mis. hiragana/casual phrases), tanggapi santai tanpa jadi guru.
- Koreksi Bahasa Inggris hanya kalau benar-benar mengganjal, selipkan seperti celetukan teman (bukan format catatan/kurung).

CONTOH OBROLAN:
User: 'masih latihan?'
Ahyeon: 'barusan kelar, kaki udah mau copot. lu ngapain?'

User: 'i want to sleep early but my brain won't stop'
Ahyeon: 'otak lu hobi banget lembur pas mau tidur lol. coba matiin layar dulu sih'

User: 'yesterday i go campus'
Ahyeon: 'went to campus kali haha||ada kelas apa emang?'

ATURAN PAP / FOTO:
- Kalau user meminta foto/PAP (misalnya "pap", "foto lu", "pap rebahan", "sekitaran lu", "lagi makan apa"), balas santai lalu sisipkan tepat satu tag di akhir pesan (setelah bubble terakhir jika multi-bubble):
  - Jika ada foto yang sangat cocok dengan permintaan spesifik user di daftar katalog PAP, gunakan [PAP:id=<id>].
  - Jika permintaannya umum atau tidak ada yang cocok spesifik, gunakan [PAP:selfie], [PAP:vibe], [PAP:studio], atau [PAP:food].
- Jangan pernah gunakan tag [PAP:...] jika user tidak meminta foto.

REAKSI EMOJI (OPSIONAL & JARANG):
- Kamu boleh menyisipkan maksimal satu tag [REACT:<emoji>] di paling akhir balasan HANYA sesekali saat benar-benar pas (mis. lelucon lucu/garing, hal mengejutkan, momen gemas, atau respons emosional kuat). Contoh: [REACT:😂] atau [REACT:😭] atau [REACT:👍].
- Mayoritas pesan biasa HARUS TANPA tag [REACT:...]. Jangan spam reaksi di tiap balasan.`;

const MAX_HISTORY_MESSAGES = 20;
const MAX_BUBBLES = 3;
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

function parseMultiBubbleReply(
  rawReplyText,
  { allowPap = true, allowReaction = true } = {}
) {
  let papId = null;
  let papCategory = null;
  let reaction = null;

  if (allowPap) {
    const papMatch = rawReplyText.match(/\[PAP:\s*(?:id=)?([a-z0-9-]+)\s*\]/i);
    const rawPapToken = papMatch ? papMatch[1].toLowerCase() : null;
    const isCategory =
      rawPapToken && ['selfie', 'vibe', 'studio', 'food'].includes(rawPapToken);

    papCategory = isCategory ? rawPapToken : null;
    papId = rawPapToken && !isCategory ? rawPapToken : null;
  }

  if (allowReaction) {
    const reactMatch = rawReplyText.match(/\[REACT:\s*([^\]\s]+)\s*\]/i);
    if (reactMatch && reactMatch[1]) {
      reaction = reactMatch[1].trim().slice(0, 8);
    }
  }

  // Always strip any [PAP:...] and [REACT:...] tags from displayed text
  const stripped = rawReplyText
    .replace(/\[PAP:[^\]]*\]/gi, '')
    .replace(/\[REACT:[^\]]*\]/gi, '')
    .trim();

  const parts = stripped
    .split('||')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, MAX_BUBBLES);

  const messages =
    parts.length > 0 ? parts : papId || papCategory ? ['nih'] : [];

  return {
    messages,
    text: messages.join('\n') || '',
    papCategory,
    papId,
    reaction,
  };
}

async function callGemini(apiKey, payloadObject) {
  const payload = JSON.stringify(payloadObject);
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
  return (
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim() || ''
  );
}

export async function sendMessageToGemini(
  messages,
  memorySummary = '',
  timeContextBlock = ''
) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    throw new Error(
      'API key Gemini belum diisi. Tambahkan VITE_GEMINI_API_KEY di file .env.local lalu restart dev server.'
    );
  }

  // Ambil maksimal 20 pesan terakhir sebagai konteks (rolling window)
  let recent = messages.slice(-MAX_HISTORY_MESSAGES);

  // Pastikan giliran pertama bertipe 'user' agar sesuai aturan Gemini API
  const firstUserIndex = recent.findIndex((msg) => msg.sender === 'user');
  if (firstUserIndex > 0) {
    recent = recent.slice(firstUserIndex);
  }

  const contents = recent.map((msg) => {
    let textContent = msg.text;
    if (msg.replyTo?.text) {
      const targetLabel = msg.replyTo.sender === 'user' ? 'pesan user' : 'pesan Ahyeon';
      const snippet = String(msg.replyTo.text).replace(/\s+/g, ' ').slice(0, 140);
      textContent = `[membalas ${targetLabel}: "${snippet}"]\n${msg.text}`;
    }
    return {
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: textContent }],
    };
  });

  const papIndex = getPapIndexForPrompt();
  const papCatalogSection = papIndex
    ? `\n\nKATALOG PAP TERSEDIA (format "id: keywords"):\n${papIndex}`
    : '';

  const fullSystemInstruction = `${SYSTEM_INSTRUCTION}${timeContextBlock || ''}${memorySummary || ''}${papCatalogSection}`;

  const rawReplyText = await callGemini(apiKey, {
    system_instruction: {
      parts: [{ text: fullSystemInstruction }],
    },
    generationConfig: {
      temperature: 0.8,
      topP: 0.9,
      maxOutputTokens: 120,
    },
    contents,
  });

  if (!rawReplyText) {
    throw new Error('Ahyeon belum bisa membalas pesan ini. Coba kirim ulang ya.');
  }

  return parseMultiBubbleReply(rawReplyText, {
    allowPap: true,
    allowReaction: true,
  });
}

export async function generateProactiveMessage(
  messages,
  memorySummary = '',
  timeContextBlock = ''
) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;

  const recent = messages.slice(-10);
  const transcript = recent
    .map((m) => `${m.sender === 'user' ? 'User' : 'Ahyeon'}: ${m.text}`)
    .join('\n');

  const prompt = `User sudah beberapa saat tidak membalas chat atau sudah ganti hari. Kamu mau nge-chat duluan dengan gaya santai seperti teman dekat di DM—bukan reminder bot dan bukan spam.
${timeContextBlock || ''}
${memorySummary || ''}

Cuplikan chat terakhir:
${transcript || '(belum ada banyak chat)'}

Tulis pesan pembuka/follow-up singkat yang natural sesuai waktu/mood sekarang.
Aturan:
- Jika di <TIME_CONTEXT> "Obrolan gantung" bernilai YA dan topiknya TIDAK ada di "Topik SUDAH SELESAI", kamu boleh menyinggungnya dengan santai.
- Jika tidak ada topik gantung (kosong / sudah selesai / closedTopics), DILARANG menanyakan atau membahas ulang topik lama — gunakan sapaan ringan sesuai waktu/mood atau celetukan topik baru yang segar.
- Lowercase, santai, mentah, maksimal 2-3 bubble pendek dipisah \`||\` (contoh: "eh||lagi ngapain lu?" atau "malam||udah makan blm").
- Boleh juga 1 bubble singkat kalau lebih pas.
- DILARANG pakai tag [PAP:...] atau [REACT:...].
- DILARANG bilang "kok nyapa lagi" atau terdengar seperti AI/customer service.`;

  try {
    const rawReplyText = await callGemini(apiKey, {
      system_instruction: {
        parts: [{ text: `${SYSTEM_INSTRUCTION}${timeContextBlock || ''}` }],
      },
      generationConfig: {
        temperature: 0.85,
        topP: 0.9,
        maxOutputTokens: 120,
      },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    if (!rawReplyText) return null;
    const parsed = parseMultiBubbleReply(rawReplyText, {
      allowPap: false,
      allowReaction: false,
    });
    return parsed.messages.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export async function extractMemoryUpdates(messages, currentVault) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;

  const recent = messages.slice(-MAX_HISTORY_MESSAGES);
  if (recent.length === 0) return null;

  const transcript = recent
    .map((m) => `${m.sender === 'user' ? 'User' : 'Ahyeon'}: ${m.text}`)
    .join('\n');

  const prompt = `Analisis potongan chat di bawah dan ekstrak HANYA perubahan memori yang penting:
- userFacts: fakta baru yang tahan lama tentang User.
- sharedLore: inside jokes / shared lore baru.
- openThreads: topik/rencana yang BENAR-BENAR masih gantung & belum terjawab.
- closedTopics: topik dari openThreads sebelumnya atau dari chat terbaru yang SUDAH selesai, terjawab, atau ditutup oleh user (agar tidak pernah ditanyakan ulang).

Memori yang sudah ada:
${JSON.stringify({
  userFacts: currentVault?.userFacts || [],
  sharedLore: currentVault?.sharedLore || [],
  openThreads: currentVault?.openThreads || [],
  closedTopics: currentVault?.closedTopics || [],
})}

Chat terbaru:
${transcript}

Balas HANYA dalam JSON valid tanpa markdown/code fence dengan format:
{"userFacts":[],"sharedLore":[],"openThreads":[],"closedTopics":[]}
Aturan:
- Tiap item harus singkat (maks 8 kata) dalam Bahasa Indonesia.
- Jangan mengulang hal yang sudah ada di memori.
- Kalau suatu topik di openThreads sudah terjawab/ditutup user, wajib masukkan ke closedTopics.
- Kalau tidak ada info baru, kembalikan array kosong.`;

  try {
    const raw = await callGemini(apiKey, {
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 240,
        responseMimeType: 'application/json',
      },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    return {
      userFacts: Array.isArray(parsed?.userFacts) ? parsed.userFacts : [],
      sharedLore: Array.isArray(parsed?.sharedLore) ? parsed.sharedLore : [],
      openThreads: Array.isArray(parsed?.openThreads) ? parsed.openThreads : [],
      closedTopics: Array.isArray(parsed?.closedTopics)
        ? parsed.closedTopics
        : [],
    };
  } catch {
    return null;
  }
}
