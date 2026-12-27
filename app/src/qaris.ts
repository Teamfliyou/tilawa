const C = 'https://commons.wikimedia.org/wiki/File:';
export interface Qari {
  cle: string; nom: string; arabe: string; lettre: string; lieu: string; teinte: string;
  /** Taille approximative du Coran complet, en Go. */
  go: string;
  photo?: { auteur: string; licence: string; lien: string };
}

/* Pour ajouter une photo : déposer public/qaris/<cle>.webp (carrée) et remplir `photo`. */
export const QARIS: Qari[] = [
  { cle: 'alafasy', nom: 'Mishary Rashid Alafasy', arabe: 'مشاري العفاسي', lettre: 'م', lieu: 'Koweït', teinte: '#B9C8FF', go: '1,7', photo: { auteur: 'quranic.ru', licence: 'Utilisation libre', lien: C + '%D0%9C%D0%B8%D1%88%D0%B0%D1%80%D0%B8_%D0%A0%D0%B0%D1%88%D0%B8%D0%B4.jpg' } },
  { cle: 'abdulbasit', nom: 'Abdul Basit Abdus-Samad', arabe: 'عبد الباسط', lettre: 'ع', lieu: 'Égypte', teinte: '#F2C9A8', go: '2,7', photo: { auteur: 'Auteur inconnu, Muslim News, 1966', licence: 'Domaine public', lien: C + 'Abdul_Basit_Abd_us-Samad_in_South_Africa_in_1966_(3)_(cropped).jpg' } },
  { cle: 'husary', nom: 'Mahmoud Khalil Al-Husary', arabe: 'محمود الحصري', lettre: 'ح', lieu: 'Égypte', teinte: '#A9DCD3', go: '2,3', photo: { auteur: 'Zubairkhan1', licence: 'Domaine public', lien: C + 'Hussary.jpg' } },
  { cle: 'minshawi', nom: 'Mohamed Siddiq El-Minshawi', arabe: 'محمد المنشاوي', lettre: 'ن', lieu: 'Égypte', teinte: '#E3C3EE', go: '1,7', photo: { auteur: 'Auteur inconnu', licence: 'Domaine public', lien: C + 'Elminshwey.jpg' } },
  { cle: 'sudais', nom: 'Abdurrahman As-Sudais', arabe: 'عبد الرحمن السديس', lettre: 'س', lieu: 'Arabie saoudite', teinte: '#C9DDA6', go: '1,8', photo: { auteur: 'Prime Minister’s Office (Inde), 2011', licence: 'GODL-India', lien: C + 'Abdul-Rahman_Al-Sudais_(Cropped,_2011).jpg' } },
  { cle: 'ghamdi', nom: 'Saad Al-Ghamdi', arabe: 'سعد الغامدي', lettre: 'غ', lieu: 'Arabie saoudite', teinte: '#A8D4F2', go: '2,9' },
  { cle: 'muaiqly', nom: 'Maher Al-Muaiqly', arabe: 'ماهر المعيقلي', lettre: 'ق', lieu: 'Arabie saoudite', teinte: '#F3BDC4', go: '1,4' },
  { cle: 'dussary', nom: 'Yasser Ad-Dussary', arabe: 'ياسر الدوسري', lettre: 'ي', lieu: 'Arabie saoudite', teinte: '#D6D2F7', go: '1,5', photo: { auteur: 'MAL MALDIVE', licence: 'CC BY-SA 4.0', lien: C + 'Yasser_Al-Dosari_(cropped).jpg' } },
];
export const qariDe = (cle: string) => QARIS.find((q) => q.cle === cle) ?? QARIS[0]!;
/** Trait d'union insécable, pour ne pas couper « Al-Husary ». */
export const nomDe = (q: Qari) => q.nom.replace(/-/g, '-\u2060');
