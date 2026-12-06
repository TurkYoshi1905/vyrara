export interface EmojiEntry {
  emoji: string
  shortcode: string
  trName: string
  keywords: string
}

export interface EmojiCategory {
  id: string
  label: string
  icon: string
  items: EmojiEntry[]
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'frequent',
    label: 'Sık',
    icon: 'fa-clock',
    items: [
      { emoji: '😀', shortcode: 'gulumse', trName: 'Gülümseme', keywords: 'gülümse mutlu happy smile grin' },
      { emoji: '😂', shortcode: 'kahkaha', trName: 'Kahkaha', keywords: 'kahkaha gülme lol laugh joy tears' },
      { emoji: '🤣', shortcode: 'rofl', trName: 'Yerlere Yatma', keywords: 'yerlere yatma kahkaha rofl lmao' },
      { emoji: '😍', shortcode: 'ask', trName: 'Kalp Gözler', keywords: 'aşk kalp göz love heart_eyes' },
      { emoji: '😎', shortcode: 'havali', trName: 'Havalı', keywords: 'havalı gözlük cool sunglasses' },
      { emoji: '🤔', shortcode: 'dusun', trName: 'Düşünen', keywords: 'düşünme hmm think thinking' },
      { emoji: '🥳', shortcode: 'parti', trName: 'Parti', keywords: 'parti kutlama party celebrate' },
      { emoji: '😭', shortcode: 'agla', trName: 'Ağlama', keywords: 'ağlama üzgün cry sob sad' },
      { emoji: '🔥', shortcode: 'ates', trName: 'Ateş', keywords: 'ateş harika fire lit hot' },
      { emoji: '❤️', shortcode: 'kalp', trName: 'Kırmızı Kalp', keywords: 'kalp sevgi heart red love' },
      { emoji: '👍', shortcode: 'onay', trName: 'Beğen', keywords: 'onay beğen ok thumbsup +1 like' },
      { emoji: '🙌', shortcode: 'bravo', trName: 'Bravo', keywords: 'bravo alkış kutla raised_hands hooray' },
      { emoji: '✨', shortcode: 'parilti', trName: 'Parıltı', keywords: 'parıltı yıldız sparkles shine' },
      { emoji: '👀', shortcode: 'gozler', trName: 'Gözler', keywords: 'gözler bak eyes look' },
      { emoji: '🚀', shortcode: 'roket', trName: 'Roket', keywords: 'roket fırlat rocket launch' },
      { emoji: '💯', shortcode: 'yuz', trName: 'Yüzde Yüz', keywords: 'yüzde yüz tam puan 100 hundred' },
    ],
  },
  {
    id: 'faces',
    label: 'Yüzler',
    icon: 'fa-face-smile',
    items: [
      { emoji: '😊', shortcode: 'mutlu', trName: 'Mutlu', keywords: 'mutlu gülümse blush smile' },
      { emoji: '😁', shortcode: 'sirit', trName: 'Sırıtma', keywords: 'sırıtma diş grin beaming' },
      { emoji: '😉', shortcode: 'gozkirp', trName: 'Göz Kırpma', keywords: 'göz kırpma wink' },
      { emoji: '🥰', shortcode: 'sevgi', trName: 'Sevgi Dolu', keywords: 'sevgi aşk kalpli smiling_hearts' },
      { emoji: '🤩', shortcode: 'hayran', trName: 'Yıldız Gözler', keywords: 'yıldız göz hayran star_struck wow' },
      { emoji: '😏', shortcode: 'sinsi', trName: 'Sinsi Bakış', keywords: 'sinsi bakış smirk' },
      { emoji: '😅', shortcode: 'ter', trName: 'Terli Gülümseme', keywords: 'terleme gülme sweat_smile' },
      { emoji: '😇', shortcode: 'melek', trName: 'Melek', keywords: 'melek masum innocent angel' },
      { emoji: '🙃', shortcode: 'ters', trName: 'Ters Yüz', keywords: 'ters yüz upside_down' },
      { emoji: '😋', shortcode: 'lezzet', trName: 'Lezzetli', keywords: 'lezzetli yemek yum delicious' },
      { emoji: '😜', shortcode: 'dil', trName: 'Dil Çıkarma', keywords: 'dil şaka wink_tongue playful' },
      { emoji: '🤪', shortcode: 'cilgin', trName: 'Çılgın', keywords: 'çılgın deli zany crazy' },
      { emoji: '🤨', shortcode: 'suphe', trName: 'Şüpheli', keywords: 'şüpheli kaş raised_eyebrow sus' },
      { emoji: '🧐', shortcode: 'incele', trName: 'İnceleyen', keywords: 'incele monokl monocle inspect' },
      { emoji: '🤓', shortcode: 'inek', trName: 'Gözlüklü', keywords: 'gözlüklü nerd geek' },
      { emoji: '😒', shortcode: 'bikin', trName: 'Bıkkın', keywords: 'bıkkın unamused meh' },
      { emoji: '🙄', shortcode: 'gozdevir', trName: 'Göz Devirme', keywords: 'göz devirme eye_roll rolling_eyes' },
      { emoji: '😔', shortcode: 'uzgun', trName: 'Üzgün', keywords: 'üzgün pensive sad' },
      { emoji: '😢', shortcode: 'gozyasi', trName: 'Gözyaşı', keywords: 'gözyaşı cry tear' },
      { emoji: '😤', shortcode: 'ofke', trName: 'Sinirli', keywords: 'sinirli öfke hmph triumph' },
      { emoji: '😡', shortcode: 'kizgin', trName: 'Kızgın', keywords: 'kızgın öfkeli angry rage' },
      { emoji: '🤬', shortcode: 'kufur', trName: 'Çok Kızgın', keywords: 'çok kızgın cursing angry' },
      { emoji: '🤯', shortcode: 'sok', trName: 'Beyin Patlaması', keywords: 'beyin patlaması şok mind_blown exploding_head' },
      { emoji: '😱', shortcode: 'korku', trName: 'Korku', keywords: 'korku şaşkın scream fear' },
      { emoji: '😳', shortcode: 'utanc', trName: 'Kızarmış', keywords: 'utangaç şaşkın flushed' },
      { emoji: '🥶', shortcode: 'usume', trName: 'Üşüyen', keywords: 'soğuk üşüme cold freezing' },
      { emoji: '🥵', shortcode: 'sicak', trName: 'Sıcak', keywords: 'sıcak ter hot' },
      { emoji: '😴', shortcode: 'uyku', trName: 'Uykulu', keywords: 'uyku yorgun sleep zzz' },
      { emoji: '🥱', shortcode: 'esne', trName: 'Esneme', keywords: 'esneme uykulu yawn bored' },
      { emoji: '🤒', shortcode: 'hasta', trName: 'Hasta', keywords: 'hasta ateş sick fever' },
      { emoji: '🫠', shortcode: 'erime', trName: 'Erime', keywords: 'erime utanç melting_face melt' },
      { emoji: '🫡', shortcode: 'selam', trName: 'Selam', keywords: 'selam asker salute' },
      { emoji: '🤫', shortcode: 'sus', trName: 'Sessiz Ol', keywords: 'sus sessiz shushing quiet' },
      { emoji: '🫣', shortcode: 'dikiz', trName: 'Göz Ucuyla', keywords: 'göz ucuyla peeking shy' },
      { emoji: '🤡', shortcode: 'palyaco', trName: 'Palyaço', keywords: 'palyaço clown' },
      { emoji: '💀', shortcode: 'kurukafa', trName: 'Kurukafa', keywords: 'kurukafa öldüm skull dead' },
      { emoji: '👻', shortcode: 'hayalet', trName: 'Hayalet', keywords: 'hayalet ghost boo' },
      { emoji: '👽', shortcode: 'uzayli', trName: 'Uzaylı', keywords: 'uzaylı alien ufo' },
    ],
  },
  {
    id: 'gestures',
    label: 'El',
    icon: 'fa-hand',
    items: [
      { emoji: '👋', shortcode: 'merhaba', trName: 'El Sallama', keywords: 'merhaba selam el salla wave hello hi bye' },
      { emoji: '🤝', shortcode: 'anlasma', trName: 'El Sıkışma', keywords: 'el sıkışma anlaşma handshake deal' },
      { emoji: '👏', shortcode: 'alkis', trName: 'Alkış', keywords: 'alkış tebrik clap applause' },
      { emoji: '🙏', shortcode: 'tesekkur', trName: 'Teşekkür / Lütfen', keywords: 'lütfen teşekkür dua pray please thanks' },
      { emoji: '👎', shortcode: 'begenme', trName: 'Beğenme', keywords: 'beğenme hayır thumbsdown -1 dislike' },
      { emoji: '✌️', shortcode: 'zafer', trName: 'Zafer', keywords: 'zafer barış peace victory' },
      { emoji: '🤞', shortcode: 'sans', trName: 'Şans Dileme', keywords: 'şans parmak crossed_fingers luck' },
      { emoji: '👌', shortcode: 'tamam', trName: 'Mükemmel', keywords: 'tamam mükemmel ok_hand perfect' },
      { emoji: '🤌', shortcode: 'enfes', trName: 'Enfes', keywords: 'enfes italyan pinched_fingers chef' },
      { emoji: '💪', shortcode: 'guc', trName: 'Güçlü', keywords: 'güç kas spor muscle strong gym' },
      { emoji: '🫡', shortcode: 'emret', trName: 'Asker Selamı', keywords: 'selam emret salute respect' },
      { emoji: '🫶', shortcode: 'elkalp', trName: 'El Kalbi', keywords: 'el kalp sevgi heart_hands love' },
      { emoji: '👊', shortcode: 'yumruk', trName: 'Yumruk', keywords: 'yumruk selam fist bump' },
      { emoji: '✍️', shortcode: 'yaz', trName: 'Yazma', keywords: 'yaz kalem writing_hand note' },
      { emoji: '🫡', shortcode: 'saygi', trName: 'Saygı', keywords: 'saygı salute o7' },
      { emoji: '☝️', shortcode: 'bir', trName: 'İşaret', keywords: 'işaret dikkat point_up' },
    ],
  },
  {
    id: 'hearts',
    label: 'Tepki',
    icon: 'fa-bolt',
    items: [
      { emoji: '⚡', shortcode: 'simsek', trName: 'Şimşek', keywords: 'şimşek enerji hız bolt zap lightning' },
      { emoji: '🎯', shortcode: 'hedef', trName: 'Hedef', keywords: 'hedef isabet target dart bullseye' },
      { emoji: '🎉', shortcode: 'konfeti', trName: 'Konfeti', keywords: 'konfeti kutlama tada party' },
      { emoji: '🎊', shortcode: 'kutlama', trName: 'Kutlama Topu', keywords: 'kutlama confetti_ball' },
      { emoji: '💡', shortcode: 'fikir', trName: 'Fikir', keywords: 'fikir ampul idea bulb' },
      { emoji: '🧠', shortcode: 'beyin', trName: 'Beyin', keywords: 'beyin zeka brain smart' },
      { emoji: '🧡', shortcode: 'turuncukalp', trName: 'Turuncu Kalp', keywords: 'turuncu kalp orange_heart' },
      { emoji: '💛', shortcode: 'sarikalp', trName: 'Sarı Kalp', keywords: 'sarı kalp yellow_heart' },
      { emoji: '💚', shortcode: 'yesilkalp', trName: 'Yeşil Kalp', keywords: 'yeşil kalp green_heart' },
      { emoji: '💙', shortcode: 'mavikalp', trName: 'Mavi Kalp', keywords: 'mavi kalp blue_heart' },
      { emoji: '💜', shortcode: 'morkalp', trName: 'Mor Kalp', keywords: 'mor kalp purple_heart' },
      { emoji: '🖤', shortcode: 'siyahkalp', trName: 'Siyah Kalp', keywords: 'siyah kalp black_heart' },
      { emoji: '🤍', shortcode: 'beyazkalp', trName: 'Beyaz Kalp', keywords: 'beyaz kalp white_heart' },
      { emoji: '💔', shortcode: 'kirikkalp', trName: 'Kırık Kalp', keywords: 'kırık kalp broken_heart' },
      { emoji: '✅', shortcode: 'tik', trName: 'Onay', keywords: 'onay tamam check white_check_mark yes' },
      { emoji: '❌', shortcode: 'carpi', trName: 'Çarpı', keywords: 'çarpı hayır iptal cross x no' },
      { emoji: '⚠️', shortcode: 'uyari', trName: 'Uyarı', keywords: 'uyarı dikkat warning alert' },
      { emoji: '❓', shortcode: 'soru', trName: 'Soru İşareti', keywords: 'soru question' },
      { emoji: '❗', shortcode: 'unlem', trName: 'Ünlem', keywords: 'ünlem önemli exclamation' },
      { emoji: '⭐', shortcode: 'yildiz', trName: 'Yıldız', keywords: 'yıldız favori star' },
      { emoji: '💥', shortcode: 'patlama', trName: 'Patlama', keywords: 'patlama boom collision' },
      { emoji: '💤', shortcode: 'zzz', trName: 'Uyku', keywords: 'uyku zzz sleep' },
    ],
  },
  {
    id: 'activities',
    label: 'Oyun',
    icon: 'fa-gamepad',
    items: [
      { emoji: '🎮', shortcode: 'oyun', trName: 'Oyun Kolu', keywords: 'oyun kolu gaming video_game controller' },
      { emoji: '🕹️', shortcode: 'joystick', trName: 'Joystick', keywords: 'joystick arcade oyun' },
      { emoji: '🏆', shortcode: 'kupa', trName: 'Kupa', keywords: 'kupa şampiyon trophy winner' },
      { emoji: '🥇', shortcode: 'altin', trName: 'Altın Madalya', keywords: 'altın birinci madalya gold first' },
      { emoji: '🥈', shortcode: 'gumus', trName: 'Gümüş Madalya', keywords: 'gümüş ikinci silver second' },
      { emoji: '🥉', shortcode: 'bronz', trName: 'Bronz Madalya', keywords: 'bronz üçüncü bronze third' },
      { emoji: '⚽', shortcode: 'futbol', trName: 'Futbol', keywords: 'futbol top soccer football' },
      { emoji: '🏀', shortcode: 'basketbol', trName: 'Basketbol', keywords: 'basketbol top basketball' },
      { emoji: '🎲', shortcode: 'zar', trName: 'Zar', keywords: 'zar oyun dice' },
      { emoji: '♟️', shortcode: 'satranc', trName: 'Satranç', keywords: 'satranç chess' },
      { emoji: '🎸', shortcode: 'gitar', trName: 'Gitar', keywords: 'gitar müzik rock guitar' },
      { emoji: '🎵', shortcode: 'muzik', trName: 'Müzik Notası', keywords: 'müzik nota music note' },
      { emoji: '🎬', shortcode: 'film', trName: 'Film Klaketi', keywords: 'film sinema video clapper' },
      { emoji: '🎨', shortcode: 'sanat', trName: 'Boya Paleti', keywords: 'sanat resim tasarım art palette' },
      { emoji: '🎤', shortcode: 'mikrofon', trName: 'Mikrofon', keywords: 'mikrofon şarkı ses mic microphone' },
      { emoji: '🎧', shortcode: 'kulaklik', trName: 'Kulaklık', keywords: 'kulaklık müzik ses headphones' },
    ],
  },
  {
    id: 'objects',
    label: 'Nesne',
    icon: 'fa-laptop',
    items: [
      { emoji: '💻', shortcode: 'bilgisayar', trName: 'Bilgisayar', keywords: 'bilgisayar kod laptop computer' },
      { emoji: '🖥️', shortcode: 'masaustu', trName: 'Masaüstü PC', keywords: 'masaüstü monitör pc desktop' },
      { emoji: '📱', shortcode: 'telefon', trName: 'Telefon', keywords: 'telefon mobil phone mobile' },
      { emoji: '⌨️', shortcode: 'klavye', trName: 'Klavye', keywords: 'klavye yazma keyboard' },
      { emoji: '🖱️', shortcode: 'fare', trName: 'Fare', keywords: 'fare mouse' },
      { emoji: '🛠️', shortcode: 'araclar', trName: 'Araçlar', keywords: 'araç ayar tamir tools' },
      { emoji: '⚙️', shortcode: 'ayar', trName: 'Ayarlar', keywords: 'ayar çark gear settings' },
      { emoji: '📌', shortcode: 'sabitle', trName: 'Sabitle', keywords: 'sabitle raptiye pin pushpin' },
      { emoji: '📎', shortcode: 'atac', trName: 'Ataç', keywords: 'ataç dosya ek paperclip' },
      { emoji: '📁', shortcode: 'klasor', trName: 'Klasör', keywords: 'klasör dosya folder' },
      { emoji: '📷', shortcode: 'kamera', trName: 'Kamera', keywords: 'kamera fotoğraf camera photo' },
      { emoji: '🔒', shortcode: 'kilit', trName: 'Kilit', keywords: 'kilit güvenlik lock secure' },
      { emoji: '🔑', shortcode: 'anahtar', trName: 'Anahtar', keywords: 'anahtar şifre key' },
      { emoji: '📣', shortcode: 'duyuru', trName: 'Duyuru', keywords: 'duyuru megafon megaphone announce' },
      { emoji: '🔔', shortcode: 'bildirim', trName: 'Bildirim Zili', keywords: 'bildirim zil bell notification' },
      { emoji: '🤖', shortcode: 'robot', trName: 'Robot', keywords: 'robot bot ai' },
      { emoji: '💎', shortcode: 'elmas', trName: 'Elmas', keywords: 'elmas değerli gem diamond' },
      { emoji: '🎁', shortcode: 'hediye', trName: 'Hediye', keywords: 'hediye paket gift present' },
      { emoji: '📦', shortcode: 'paket', trName: 'Paket', keywords: 'paket kutu package box' },
      { emoji: '🧭', shortcode: 'pusula', trName: 'Pusula', keywords: 'pusula keşfet compass explore' },
    ],
  },
  {
    id: 'nature',
    label: 'Doğa',
    icon: 'fa-leaf',
    items: [
      { emoji: '🌙', shortcode: 'ay', trName: 'Hilal Ay', keywords: 'ay gece boşta moon night' },
      { emoji: '☀️', shortcode: 'gunes', trName: 'Güneş', keywords: 'güneş gündüz sun bright' },
      { emoji: '🌈', shortcode: 'gokkusagi', trName: 'Gökkuşağı', keywords: 'gökkuşağı renk rainbow' },
      { emoji: '☁️', shortcode: 'bulut', trName: 'Bulut', keywords: 'bulut hava cloud' },
      { emoji: '❄️', shortcode: 'kar', trName: 'Kar Tanesi', keywords: 'kar kış soğuk snowflake winter' },
      { emoji: '🌊', shortcode: 'dalga', trName: 'Dalga', keywords: 'dalga deniz okyanus wave ocean' },
      { emoji: '🌿', shortcode: 'yaprak', trName: 'Yaprak', keywords: 'yaprak doğa yeşil herb leaf' },
      { emoji: '🌹', shortcode: 'gul', trName: 'Gül', keywords: 'gül çiçek rose flower' },
      { emoji: '🐱', shortcode: 'kedi', trName: 'Kedi', keywords: 'kedi cat kitty' },
      { emoji: '🐶', shortcode: 'kopek', trName: 'Köpek', keywords: 'köpek dog puppy' },
      { emoji: '🦊', shortcode: 'tilki', trName: 'Tilki', keywords: 'tilki fox' },
      { emoji: '🐺', shortcode: 'kurt', trName: 'Kurt', keywords: 'kurt wolf' },
      { emoji: '🦅', shortcode: 'kartal', trName: 'Kartal', keywords: 'kartal eagle' },
      { emoji: '☕', shortcode: 'kahve', trName: 'Kahve', keywords: 'kahve çay mola coffee' },
      { emoji: '🍵', shortcode: 'cay', trName: 'Çay', keywords: 'çay tea matcha' },
      { emoji: '🍕', shortcode: 'pizza', trName: 'Pizza', keywords: 'pizza yemek food' },
      { emoji: '🍔', shortcode: 'burger', trName: 'Hamburger', keywords: 'hamburger burger yemek' },
      { emoji: '🍟', shortcode: 'patates', trName: 'Patates Kızartması', keywords: 'patates fries' },
      { emoji: '🍰', shortcode: 'pasta', trName: 'Pasta', keywords: 'pasta kek tatlı cake' },
      { emoji: '🍉', shortcode: 'karpuz', trName: 'Karpuz', keywords: 'karpuz yaz meyve watermelon' },
    ],
  },
  {
    id: 'flags',
    label: 'Bayrak',
    icon: 'fa-flag',
    items: [
      { emoji: '🇹🇷', shortcode: 'tr', trName: 'Türkiye', keywords: 'türkiye turkiye tr bayrak flag turkey' },
      { emoji: '🇦🇿', shortcode: 'az', trName: 'Azerbaycan', keywords: 'azerbaycan az bayrak azerbaijan' },
      { emoji: '🇬🇧', shortcode: 'gb', trName: 'Birleşik Krallık', keywords: 'ingiltere ingilizce uk gb english' },
      { emoji: '🇺🇸', shortcode: 'us', trName: 'ABD', keywords: 'amerika abd us usa' },
      { emoji: '🇩🇪', shortcode: 'de', trName: 'Almanya', keywords: 'almanya de germany' },
      { emoji: '🇫🇷', shortcode: 'fr', trName: 'Fransa', keywords: 'fransa fr france' },
      { emoji: '🇯🇵', shortcode: 'jp', trName: 'Japonya', keywords: 'japonya jp japan' },
      { emoji: '🇰🇷', shortcode: 'kr', trName: 'Güney Kore', keywords: 'kore kr korea' },
      { emoji: '🇮🇹', shortcode: 'it', trName: 'İtalya', keywords: 'italya it italy' },
      { emoji: '🇪🇸', shortcode: 'es', trName: 'İspanya', keywords: 'ispanya es spain' },
      { emoji: '🇧🇷', shortcode: 'br', trName: 'Brezilya', keywords: 'brezilya br brazil' },
      { emoji: '🇳🇱', shortcode: 'nl', trName: 'Hollanda', keywords: 'hollanda nl netherlands' },
      { emoji: '🇸🇪', shortcode: 'se', trName: 'İsveç', keywords: 'isveç se sweden' },
      { emoji: '🇨🇦', shortcode: 'ca', trName: 'Kanada', keywords: 'kanada ca canada' },
      { emoji: '🇵🇸', shortcode: 'ps', trName: 'Filistin', keywords: 'filistin ps palestine' },
      { emoji: '🏁', shortcode: 'bitis', trName: 'Damalı Bayrak', keywords: 'yarış bitiş checkered_flag race' },
    ],
  },
]

const UNIQUE_EMOJIS: EmojiEntry[] = (() => {
  const seen = new Set<string>()
  const out: EmojiEntry[] = []
  for (const cat of EMOJI_CATEGORIES) {
    for (const item of cat.items) {
      if (seen.has(item.emoji)) continue
      seen.add(item.emoji)
      out.push(item)
    }
  }
  return out
})()

export function searchEmojis(query: string, limit = 40): EmojiEntry[] {
  const clean = query.trim().toLocaleLowerCase('tr')
  if (!clean) return UNIQUE_EMOJIS.slice(0, limit)
  const starts: EmojiEntry[] = []
  const contains: EmojiEntry[] = []

  for (const item of UNIQUE_EMOJIS) {
    const sc = item.shortcode.toLocaleLowerCase('tr')
    const tr = item.trName.toLocaleLowerCase('tr')
    const kw = item.keywords.toLocaleLowerCase('tr')
    if (sc.startsWith(clean) || tr.startsWith(clean)) {
      starts.push(item)
    } else if (sc.includes(clean) || tr.includes(clean) || kw.includes(clean) || item.emoji === clean) {
      contains.push(item)
    }
    if (starts.length + contains.length >= limit) break
  }
  return [...starts, ...contains].slice(0, limit)
}
