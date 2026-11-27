import { KERALA_LEGENDS } from './keralaLegends';
import { INDIAN_LEGENDS } from './indianLegends';
import { MYTHICAL_BEINGS } from './beingsAndRealms';

export const ALL_CHRONICLES = [...KERALA_LEGENDS, ...INDIAN_LEGENDS, ...MYTHICAL_BEINGS];

export function getChronicleById(id) {
  return ALL_CHRONICLES.find((item) => item.id === id) || ALL_CHRONICLES[0];
}

export function getMysteryOfTheDay() {
  const now = new Date();
  const seed = now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();
  return ALL_CHRONICLES[seed % ALL_CHRONICLES.length];
}
