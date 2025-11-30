export interface Character {
  name: string;
  age: number;
  personality: string;
  role: string;
  funnyTrait: string;
  appearance: string; // 3D visual appearance details
  voiceId?: string; // Mapped internally
  imageUrl?: string; // Generated image
}

export interface Scene {
  id: number;
  title: string;
  duration: string;
  visualDescription: string;
  dialogueScript: DialogueLine[];
  soundNotes: string;
  animationNotes: string;
  videoUrl?: string; // Generated Veo URL
  isGeneratingVideo?: boolean;
}

export interface DialogueLine {
  characterName: string;
  text: string;
  action?: string;
}

export interface Episode {
  title: string;
  theme: string;
  moral: string;
  characters: Character[];
  scenes: Scene[];
}

export interface GenerationState {
  status: 'idle' | 'generating_script' | 'ready' | 'error';
  error?: string;
}
