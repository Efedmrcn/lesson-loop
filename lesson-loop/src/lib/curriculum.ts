/**
 * A small slice of the Turkish national curriculum (MEB "Türkiye Yüzyılı Maarif Modeli", 2024),
 * for Matematik and Türkçe, grades 5–8 (ortaokul). Source: tymm.meb.gov.tr, "Öğretim Programları".
 * Unit names are kept in Turkish (the official terms); the English text is a gloss for the picker only.
 *
 * This is a deliberately narrow slice, not the full K-12 curriculum: every other subject and grade
 * still uses free-text topics.
 */

export const CURRICULUM_GRADES = ["Grade 5", "Grade 6", "Grade 7", "Grade 8"] as const;
export type CurriculumGrade = (typeof CURRICULUM_GRADES)[number];
export const CURRICULUM_SUBJECTS = ["Matematik", "Türkçe"] as const;
export type CurriculumSubject = (typeof CURRICULUM_SUBJECTS)[number];

type Unit = { tr: string; en: string };

const MATEMATIK: Record<CurriculumGrade, Unit[]> = {
  "Grade 5": [
    { tr: "Sayılar ve Nicelikler", en: "Numbers and quantities" },
    { tr: "İşlemlerle Cebirsel Düşünme", en: "Algebraic thinking through operations" },
    { tr: "Geometrik Şekiller", en: "Geometric shapes" },
    { tr: "Geometrik Nicelikler", en: "Geometric quantities" },
    { tr: "İstatistiksel Araştırma Süreci", en: "The statistical investigation process" },
    { tr: "Veriden Olasılığa", en: "From data to probability" },
  ],
  "Grade 6": [
    { tr: "Sayılar ve Nicelikler", en: "Numbers and quantities" },
    { tr: "İşlemlerle Cebirsel Düşünme ve Değişimler", en: "Algebraic thinking and change through operations" },
    { tr: "Geometrik Şekiller", en: "Geometric shapes" },
    { tr: "Geometrik Nicelikler", en: "Geometric quantities" },
    { tr: "İstatistiksel Araştırma Süreci", en: "The statistical investigation process" },
    { tr: "Veriden Olasılığa", en: "From data to probability" },
  ],
  "Grade 7": [
    { tr: "Sayılar ve Nicelikler", en: "Numbers and quantities" },
    { tr: "Cebirsel Düşünme ve Değişimler", en: "Algebraic thinking and change" },
    { tr: "Dönüşüm", en: "Transformation" },
    { tr: "Geometrik Nicelikler", en: "Geometric quantities" },
    { tr: "Geometrik Şekiller", en: "Geometric shapes" },
    { tr: "İstatistiksel Araştırma Süreci", en: "The statistical investigation process" },
    { tr: "Veriden Olasılığa", en: "From data to probability" },
  ],
  "Grade 8": [
    { tr: "Sayılar ve Nicelikler", en: "Numbers and quantities" },
    { tr: "Cebirsel Düşünme ve Değişimler", en: "Algebraic thinking and change" },
    { tr: "Geometrik Şekiller", en: "Geometric shapes" },
    { tr: "Geometrik Nicelikler", en: "Geometric quantities" },
    { tr: "Dönüşüm", en: "Transformation" },
    { tr: "İstatistiksel Araştırma Süreci", en: "The statistical investigation process" },
    { tr: "Veriden Olasılığa", en: "From data to probability" },
  ],
};

const TURKCE: Record<CurriculumGrade, Unit[]> = {
  "Grade 5": [
    { tr: "Oyun Dünyası", en: "The world of games" },
    { tr: "Atatürk'ü Tanımak", en: "Getting to know Atatürk" },
    { tr: "Duygularımı Tanıyorum", en: "Recognizing my feelings" },
    { tr: "Geleneklerimiz", en: "Our traditions" },
    { tr: "İletişim ve Sosyal İlişkiler", en: "Communication and social relationships" },
    { tr: "Sağlıklı Yaşıyorum", en: "Living healthily" },
  ],
  "Grade 6": [
    { tr: "Dilimizin Zenginliği", en: "The richness of our language" },
    { tr: "Bağımsızlık Yolu", en: "The road to independence" },
    { tr: "Farklı Dünyalar", en: "Different worlds" },
    { tr: "İletişim ve Sosyal İlişkiler", en: "Communication and social relationships" },
    { tr: "Bilim ve Teknoloji", en: "Science and technology" },
    { tr: "Lider Ruhlar", en: "Leading spirits" },
  ],
  "Grade 7": [
    { tr: "Hayat Boyu Gelişim", en: "Lifelong development" },
    { tr: "Bir Hilal Uğruna", en: "For the sake of a crescent" },
    { tr: "İletişim ve Sosyal İlişkiler", en: "Communication and social relationships" },
    { tr: "Türk Sanatı", en: "Turkish art" },
    { tr: "Okuma Kültürü", en: "Reading culture" },
    { tr: "Hak ve Sorumluluklar", en: "Rights and responsibilities" },
  ],
  "Grade 8": [
    { tr: "İletişim ve Sosyal İlişkiler", en: "Communication and social relationships" },
    { tr: "Vatan Sevgisi", en: "Love of homeland" },
    { tr: "Doğa ve İnsan", en: "Nature and humanity" },
    { tr: "Türk Hikâye Geleneği ve Destanları", en: "The Turkish story tradition and epics" },
    { tr: "Sanat ve Estetik", en: "Art and aesthetics" },
    { tr: "Akademik Düşünme Dünyası", en: "The world of academic thinking" },
  ],
};

const DATA: Record<CurriculumSubject, Record<CurriculumGrade, Unit[]>> = { Matematik: MATEMATIK, Türkçe: TURKCE };

export function curriculumUnits(subject: CurriculumSubject, grade: CurriculumGrade): Unit[] {
  return DATA[subject][grade];
}

export function isCurriculumGrade(grade: string): grade is CurriculumGrade {
  return (CURRICULUM_GRADES as readonly string[]).includes(grade);
}
