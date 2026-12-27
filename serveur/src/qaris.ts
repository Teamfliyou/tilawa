/** Récitateurs proposés. `id` est l'identifiant de la récitation chez Quran.com. */
export interface Qari { cle: string; id: number; motAMot: boolean }

export const QARIS: Qari[] = [
  { cle: 'alafasy', id: 7, motAMot: true },
  { cle: 'abdulbasit', id: 2, motAMot: true },
  { cle: 'husary', id: 6, motAMot: true },
  { cle: 'minshawi', id: 9, motAMot: true },
  { cle: 'sudais', id: 3, motAMot: true },
  { cle: 'ghamdi', id: 13, motAMot: false },
  { cle: 'muaiqly', id: 159, motAMot: false },
  { cle: 'dussary', id: 97, motAMot: true },
  { cle: 'shuraim', id: 10, motAMot: true },
  { cle: 'shatri', id: 4, motAMot: true },
  { cle: 'rifai', id: 5, motAMot: true },
  { cle: 'tunaiji', id: 161, motAMot: true },
  // Absent de leur liste publique, mais complet (114 sourates, minutage mot à mot).
  { cle: 'jalil', id: 170, motAMot: true },
];
