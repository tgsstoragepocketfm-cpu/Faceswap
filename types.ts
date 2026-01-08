
export enum AppView {
  LIBRARY = 'library',
  PLAYER = 'player',
  CHARACTER_SELECT = 'character_select',
  UPLOAD = 'upload',
  PROCESSING = 'processing',
  RESULT = 'result'
}

export interface Character {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  luxuryOutfit: string;
}

export interface ValidationStatus {
  isCelebrity: boolean;
  isNSFW: boolean;
  isHighQuality: boolean;
  error?: string;
}

export interface GenerationState {
  originalImage: string | null;
  userImage: string | null;
  selectedCharacter: Character | null;
  swappedImage: string | null;
}
