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
  { cle: 'ghamdi', nom: 'Saad Al-Ghamdi', arabe: 'سعد الغامدي', lettre: 'غ', lieu: 'Arabie saoudite', teinte: '#A8D4F2', go: '2,9', photo: { auteur: 'الشيخ هيثم الدخين, 2025', licence: 'CC BY-SA 4.0', lien: C + 'Saad_al_Ghamdi.jpg' } },
  { cle: 'muaiqly', nom: 'Maher Al-Muaiqly', arabe: 'ماهر المعيقلي', lettre: 'ق', lieu: 'Arabie saoudite', teinte: '#F3BDC4', go: '1,4', photo: { auteur: 'وليد أيوب, 2019', licence: 'CC BY-SA 3.0', lien: C + 'Maher_Al_Mueaqly.png' } },
  { cle: 'dussary', nom: 'Yasser Ad-Dussary', arabe: 'ياسر الدوسري', lettre: 'ي', lieu: 'Arabie saoudite', teinte: '#D6D2F7', go: '1,5', photo: { auteur: 'MAL MALDIVE', licence: 'CC BY-SA 4.0', lien: C + 'Yasser_Al-Dosari_(cropped).jpg' } },
  { cle: 'shuraim', nom: 'Saoud Ash-Shuraim', arabe: 'سعود الشريم', lettre: 'ش', lieu: 'Arabie saoudite', teinte: '#F0D9A0', go: '1,1', photo: { auteur: 'Vice President’s Secretariat (Inde), 2012, recadrée', licence: 'GODL-India', lien: C + 'The_IMAM_of_Holy_Mosque_in_Makka_Al_Mukarramah%2C_Saudi_Arabia%2C_Sheikh_Dr._Saud_Bin_Ibrahem_Al_Shuraim_meeting_the_Vice_President%2C_Shri_Mohd._Hamid_Ansari%2C_in_New_Delhi_on_March_03%2C_2012.jpg' } },
  { cle: 'shatri', nom: 'Abu Bakr Ash-Shatri', arabe: 'أبو بكر الشاطري', lettre: 'ط', lieu: 'Arabie saoudite', teinte: '#A6DDE8', go: '1,3' },
  { cle: 'rifai', nom: 'Hani Ar-Rifai', arabe: 'هاني الرفاعي', lettre: 'ر', lieu: 'Arabie saoudite', teinte: '#F2B8A8', go: '2,2' },
  { cle: 'tunaiji', nom: 'Khalifah At-Tunaiji', arabe: 'خليفة الطنيجي', lettre: 'ج', lieu: 'Émirats arabes unis', teinte: '#B8E0B4', go: '0,7' },
  { cle: 'jalil', nom: 'Khalid Al-Jalil', arabe: 'خالد الجليل', lettre: 'خ', lieu: 'Arabie saoudite', teinte: '#E8B8D0', go: '1,0' },
];
export const qariDe = (cle: string) => QARIS.find((q) => q.cle === cle) ?? QARIS[0]!;
/** Trait d'union insécable, pour ne pas couper « Al-Husary ». */
export const nomDe = (q: Qari) => q.nom.replace(/-/g, '-\u2060');
