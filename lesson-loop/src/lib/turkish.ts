/** True if the text is Turkish but was written without Turkish letters ("Kosullu olasilik"). */
export function isAsciiTurkish(text: string, expectTurkish: boolean) {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 80) return false;
  const words = text.toLowerCase().match(/\b(bir|ve|icin|ile|olarak|olasilik|nedir|gibi|olan|ders)\b/g)?.length ?? 0;
  if (!expectTurkish && words < 8) return false;
  const special = text.match(/[çğışöüÇĞİŞÖÜ]/g)?.length ?? 0;
  return special / letters < 0.02;
}
