# Content Sources & Attribution — QURAN MAJID

**Application:** QURAN MAJID  
**Developer:** Mosaddaq  
**Version:** 1.0.0

QURAN MAJID strictly **never generates, modifies, paraphrases, or invents** Quranic Arabic verses, translations, transliterations, word meanings, or Tafsir using AI. Every verse, translation, word-by-word gloss, recitation, and Tafsir entry is retrieved verbatim from documented, recognized providers and cached locally on the user's device for offline reading.

## 1. Quranic Arabic Text & Structure
- **Indo-Pak / Hafezi Script (`text_indopak_nastaleeq`, default) & Uthmani Script (Complete Harakat), 114 Surahs, 30 Juz, 6236 Ayahs, Ruku, Hizb, Page (1–604), Sajdah Indicators:**
  - **Quran.com API v4** (`https://api.quran.com/api/v4`) — Quran Foundation / Tanzil standard.
  - **AlQuran.cloud API** (`https://api.alquran.cloud/v1`) — Tanzil-verified `quran-uthmani` edition.
  - **Indo-Pak Font:** Hanafi Nastaleeq with Waqf Lazmi (`v4.2.2` WOFF2) hosted by **Tarteel / Quranic Universal Library (QUL)**.

## 2. Verified Bengali Translations
- **Muhiuddin Khan** (`bn.bengali` via AlQuran.cloud API / `ben-muhiuddinkhan` via fawazahmed0/quran-api)
- **Zohurul Hoque** (`bn.hoque` via AlQuran.cloud API)
- **Taisirul Quran** — Tawheed Publication (Edition `161` via Quran.com API v4)
- **Rawai Al-Bayan** — Bayaan Foundation (Edition `162` via Quran.com API v4)
- **Sheikh Mujibur Rahman** — Darussalaam Publication (Edition `163` via Quran.com API v4)
- **Dr. Abu Bakr Muhammad Zakaria** (Edition `213` via Quran.com API v4)

## 3. Verified English Translations
- **Saheeh International** (Edition `20` via Quran.com API v4 / `en.sahih`)
- **M.A.S. Abdel Haleem** (Edition `85` via Quran.com API v4)
- **Mufti Taqi Usmani** (Edition `84` via Quran.com API v4)
- **Abdullah Yusuf Ali** (Edition `22` via Quran.com API v4)
- **Marmaduke Pickthall** (Edition `19` via Quran.com API v4)
- **Al-Hilali & Muhammad Muhsin Khan** (Edition `203` via Quran.com API v4)

## 4. Transliteration / Pronunciation Guide
- **Bengali-Script Pronunciation (`বাংলা উচ্চারণ`):** Rendered by default via a deterministic, zero-AI, rule-based phonetic mapper from the verified Arabic diacritics (with zero fabrication or LLM calls). Users or publishers may also import a scholar-reviewed Bengali transliteration JSON mapped by `surah:ayah` in **Settings → Verified Bengali Transliteration Dataset**, which overrides the built-in guide offline.
- **Latin Transliteration:** AlQuran.cloud `en.transliteration` (verified across all 6236 Ayahs).
- **Important Disclaimer:** Phonetic transliteration in any script is an approximate reading aid only and cannot fully represent Arabic articulation points (*Makharij*) or *Tajweed* rules.

## 5. Word-by-Word Learning & Audio
- **Quran.com API v4** (`words=true&language=bn` and `language=en`) for authentic Bengali and English word meanings and transliteration.
- **Word-by-Word Audio:** `https://audio.qurancdn.com/wbw/...`

## 6. Tafsir & Revelation Context
- **spa5k/tafsir_api** (`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/`)
  - Bengali: *Tafseer Ibn Kathir (Tawheed Publication)*, *Tafsir Ahsanul Bayaan (Bayaan Foundation)*, *Tafsir Abu Bakr Zakaria (KFQPC)*, *Tafsir Fathul Majid*.
  - English: *Tafsir Ibn Kathir (Abridged)*, *Maarif-ul-Quran (Mufti Muhammad Shafi)*, *Al-Jalalayn*, *Asbab al-Nuzul by Al-Wahidi*.

## 7. Audio Recitations
- **QuranCDN / EveryAyah / QuranicAudio:**
  - Mishary Rashid Alafasy
  - AbdulBaset AbdulSamad (Murattal)
  - Mahmoud Khalil Al-Husary
  - Abu Bakr Al-Shatri
  - Mohamed Siddiq Al-Minshawi (Murattal)

## 8. Islamic Tools (Prayer Times, Qibla, Hijri Date)
- Prayer times and Qibla great-circle bearing are computed locally on-device using standard astronomical solar equations (Kaaba coordinates: `21.4225° N, 39.8262° E`).
- Hijri date uses the device's `Intl.DateTimeFormat` (`islamic-umalqura` calendar) and carries a moon-sighting variance disclaimer.
