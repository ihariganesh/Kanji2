export interface VocabItem {
  kanji: string;
  furigana: string;
  meaning: string;
}

export interface KanjiCard {
  id: string; // unique identifier
  kanji: string; // single large core Kanji
  week: number; // 1 to 6
  words: VocabItem[]; // related vocabulary items
}

export type KanjiStatus = 'known' | 'difficult' | 'none';

export interface UserKanjiState {
  userId: string;
  kanji: string;
  status: KanjiStatus;
  updatedAt: string; // ISO format Timestamp
}

export type ProgressiveStep = 'words' | 'furigana' | 'meaning';
export type FilterMode = 'all' | 'difficult';
export type StudyMode = 'normal' | 'study';
