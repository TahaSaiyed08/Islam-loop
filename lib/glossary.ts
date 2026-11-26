export const GLOSSARY_CATEGORIES = [
  "Theology & Worldview",
  "Worship & Inner Life",
  "Ethics & Character",
  "Community & Reason",
] as const;

export type GlossaryCategory = (typeof GLOSSARY_CATEGORIES)[number];

export type GlossaryTerm = {
  id: string;
  term: string;
  transliteration: string;
  arabicOptional?: string;
  category: GlossaryCategory;
  definition: string;
  note?: string;
  relatedSlugs: string[];
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: "tawhid",
    term: "Tawhid",
    transliteration: "Tawḥīd",
    arabicOptional: "توحيد",
    category: "Theology & Worldview",
    definition:
      "Affirming the absolute oneness and uniqueness of God—without partner, equal, or likeness in creation.",
    relatedSlugs: ["1.2.1", "8.3.3"],
  },
  {
    id: "fitrah",
    term: "Fitrah",
    transliteration: "Fiṭrah",
    arabicOptional: "فطرة",
    category: "Theology & Worldview",
    definition:
      "Humanity's innate, God-given disposition toward truth, moral awareness, and recognition of the Creator.",
    relatedSlugs: ["1.1.1"],
  },
  {
    id: "rahmah",
    term: "Rahmah",
    transliteration: "Raḥmah",
    arabicOptional: "رحمة",
    category: "Theology & Worldview",
    definition:
      "All-encompassing divine mercy and compassion, reflected in God's names al-Rahman and al-Rahim and echoed in human gentleness.",
    relatedSlugs: ["4.2.2", "4.3.2", "5.3.1"],
  },
  {
    id: "ayah",
    term: "Ayah",
    transliteration: "Āyah",
    arabicOptional: "آية",
    category: "Theology & Worldview",
    definition:
      "A sign or pointer to divine wisdom—used both for verses of the Qur'an and for wonders across the natural world.",
    relatedSlugs: ["8.1.3", "8.3.2", "10.3.2"],
  },
  {
    id: "taqwa",
    term: "Taqwa",
    transliteration: "Taqwā",
    arabicOptional: "تقوى",
    category: "Worship & Inner Life",
    definition:
      "Reverent awareness of God that guards the heart and translates into fairness, honesty, and moral restraint.",
    relatedSlugs: ["2.3.1", "5.4.2"],
  },
  {
    id: "salah",
    term: "Salah",
    transliteration: "Ṣalāh",
    arabicOptional: "صلاة",
    category: "Worship & Inner Life",
    definition:
      "The prescribed daily worship of God that anchors the believer's day and restrains from wrongdoing and indecency.",
    note: "For practical method and prayer rulings, learn from a qualified teacher.",
    relatedSlugs: ["2.3.1", "4.4.1", "5.2.3"],
  },
  {
    id: "dua",
    term: "Du'a",
    transliteration: "Duʿāʾ",
    arabicOptional: "دعاء",
    category: "Worship & Inner Life",
    definition:
      "Personal supplication and calling directly upon God, who describes Himself as near and responsive to the caller.",
    relatedSlugs: ["4.1.2", "4.2.2"],
  },
  {
    id: "dhikr",
    term: "Dhikr",
    transliteration: "Dhikr",
    arabicOptional: "ذكر",
    category: "Worship & Inner Life",
    definition:
      "Mindful remembrance of God—through reflection, praise, and awareness—through which hearts find stillness and rest.",
    relatedSlugs: ["4.1.3", "8.1.3"],
  },
  {
    id: "shukr",
    term: "Shukr",
    transliteration: "Shukr",
    arabicOptional: "شكر",
    category: "Worship & Inner Life",
    definition:
      "Active gratitude toward God for every blessing, expressed through recognition, humility, and responsible use of what is given.",
    relatedSlugs: ["4.2.3"],
  },
  {
    id: "tawbah",
    term: "Tawbah",
    transliteration: "Tawbah",
    arabicOptional: "توبة",
    category: "Worship & Inner Life",
    definition:
      "Sincere turning back to God after error with regret and renewed resolve, grounded in hope in divine mercy rather than despair.",
    relatedSlugs: ["4.3.2"],
  },
  {
    id: "sabr",
    term: "Sabr",
    transliteration: "Ṣabr",
    arabicOptional: "صبر",
    category: "Ethics & Character",
    definition:
      "Steadfast patience and moral resilience through hardship, loss, and long-term duty without losing principle or hope.",
    relatedSlugs: ["1.1.3", "5.2.3", "7.4.1"],
  },
  {
    id: "ihsan",
    term: "Ihsan",
    transliteration: "Iḥsān",
    arabicOptional: "إحسان",
    category: "Ethics & Character",
    definition:
      "Excellence and goodness in character and conduct—shown in pardoning faults, honouring parents, and caring for neighbours and the vulnerable.",
    relatedSlugs: ["5.2.2", "5.3.1", "5.3.2"],
  },
  {
    id: "tawakkul",
    term: "Tawakkul",
    transliteration: "Tawakkul",
    arabicOptional: "توكل",
    category: "Ethics & Character",
    definition:
      "Trusting reliance on God while taking faithful, principled action—anchoring inner steadiness in returning to Him.",
    relatedSlugs: ["5.2.3", "7.4.1"],
  },
  {
    id: "infaq",
    term: "Infaq",
    transliteration: "Infāq",
    arabicOptional: "إنفاق",
    category: "Ethics & Character",
    definition:
      "Generous spending and sharing from what God has provided, treated in the Qur'an as an investment of compassion that multiplies in value.",
    relatedSlugs: ["2.3.1", "4.4.2"],
  },
  {
    id: "iqtisad",
    term: "Iqtisad",
    transliteration: "Iqtiṣād",
    arabicOptional: "اقتصاد",
    category: "Ethics & Character",
    definition:
      "Balanced moderation in consumption and spending—avoiding both wastefulness and stinginess.",
    relatedSlugs: ["10.4.1", "10.4.2"],
  },
  {
    id: "adl",
    term: "'Adl",
    transliteration: "ʿAdl",
    arabicOptional: "عدل",
    category: "Community & Reason",
    definition:
      "Impartial justice and fairness—upholding what is right even when it tests personal interest or feelings toward others.",
    relatedSlugs: ["5.4.1", "5.4.2", "8.4.2"],
  },
  {
    id: "ilm",
    term: "'Ilm",
    transliteration: "ʿIlm",
    arabicOptional: "علم",
    category: "Community & Reason",
    definition:
      "Authentic knowledge and understanding, honored from the Qur'an's first command to read and linked to humility and ethical speech.",
    relatedSlugs: ["2.1.1", "2.1.2", "8.1.2"],
  },
  {
    id: "hikmah",
    term: "Hikmah",
    transliteration: "Ḥikmah",
    arabicOptional: "حكمة",
    category: "Community & Reason",
    definition:
      "Sound wisdom and moral discernment—inviting to the good with insight, clear thinking, and gracious dialogue.",
    relatedSlugs: ["2.1.2", "10.2.3"],
  },
  {
    id: "tafakkur",
    term: "Tafakkur",
    transliteration: "Tafakkur",
    arabicOptional: "تفكر",
    category: "Community & Reason",
    definition:
      "Thoughtful reflection on creation—the heavens, earth, and alternating night and day—as signs pointing to purpose and truth.",
    relatedSlugs: ["8.1.3", "8.3.2", "10.3.2"],
  },
  {
    id: "taaruf",
    term: "Ta'aruf",
    transliteration: "Taʿāruf",
    arabicOptional: "تعارف",
    category: "Community & Reason",
    definition:
      "Mutual recognition across diverse nations and tribes, grounding human variety in shared origin, dignity, and courteous exchange.",
    relatedSlugs: ["10.2.1", "10.2.3"],
  },
];
