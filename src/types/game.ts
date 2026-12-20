export type Language = 'ar' | 'en';

export type FloorType = 'wood' | 'slate' | 'carpet' | 'marble';

export type FurnitureType =
  | 'desk'
  | 'exec_desk'
  | 'meeting_table'
  | 'coffee'
  | 'plant'
  | 'sofa'
  | 'whiteboard'
  | 'server'
  | 'bookshelf';

export interface FurnitureItem {
  id: string;
  type: FurnitureType;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export type HairStyle =
  | 'short'
  | 'spiky'
  | 'curly'
  | 'long'
  | 'bob'
  | 'bun'
  | 'hijab'
  | 'cap'
  | 'bald';

export type OutfitStyle = 'hoodie' | 'suit' | 'casual' | 'blazer' | 'tshirt';

export type AccessoryType =
  | 'none'
  | 'glasses'
  | 'sunglasses'
  | 'headphones'
  | 'crown'
  | 'mug';

export type BeardStyle = 'none' | 'stubble' | 'short' | 'full';

export interface CharacterAppearance {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  beardStyle?: BeardStyle;
  eyeColor?: string;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  pantsColor?: string;
  accentColor: string;
  accessory: AccessoryType;
  photoDataUrl?: string;
}

export type CharacterRoleId =
  | 'ceo'
  | 'developer'
  | 'designer'
  | 'writer'
  | 'marketer'
  | 'pm'
  | 'analyst'
  | 'qa'
  | 'custom';

export type CharacterState =
  | 'idle'
  | 'walking'
  | 'sitting'
  | 'working'
  | 'meeting'
  | 'coffee'
  | 'celebrating'
  | 'handoff';

export interface GridPoint {
  x: number;
  y: number;
}

export interface Character {
  id: string;
  name: string;
  title: string;
  roleId: CharacterRoleId;
  systemPrompt: string;
  isFounder: boolean;
  appearance: CharacterAppearance;
  deskId: string | null;
  seatFurnitureId?: string | null;
  seatIndex?: number;
  /** Floating tile coordinate */
  x: number;
  y: number;
  /** 3D Y-axis facing angle in radians */
  yaw?: number;
  path: GridPoint[];
  facing: 'down' | 'up' | 'left' | 'right';
  state: CharacterState;
  speechBubble?: string;
  speechExpiresAt?: number;
  energy: number;
  tasksCompleted: number;
  xp: number;
  level: number;
  currentTaskId: string | null;
  idleUntil?: number;
  manualControl?: boolean;
}

export type TaskStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface TaskItem {
  id: string;
  title: string;
  prompt: string;
  assigneeId: string;
  status: TaskStatus;
  output?: string;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  nextAssigneeId?: string | null;
  nextPromptTemplate?: string;
  parentTaskId?: string;
  usedDemoMode?: boolean;
  modelUsed?: string;
}

export interface MeetingMessage {
  id: string;
  characterId: string;
  characterName: string;
  roleTitle: string;
  content: string;
  timestamp: number;
}

export interface MeetingSession {
  id: string;
  topic: string;
  participantIds: string[];
  messages: MeetingMessage[];
  summary?: string;
  status: 'running' | 'completed' | 'failed';
  createdAt: number;
}

export interface AISettings {
  provider: 'gemini' | 'openai_compatible';
  apiKey: string;
  model: string;
  customBaseUrl: string;
  demoMode: boolean;
  maxConcurrency: number;
  delayBetweenMs: number;
  temperature: number;
  responseLanguage: 'auto' | 'ar' | 'en';
}

export type ToolMode = 'select' | 'build' | 'floor' | 'delete';

export interface FloatingParticle {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
  duration: number;
}

export interface OfficeState {
  version: number;
  companyName: string;
  companyMotto: string;
  gridWidth: number;
  gridHeight: number;
  floors: FloorType[][];
  furniture: FurnitureItem[];
  characters: Character[];
  tasks: TaskItem[];
  meetings: MeetingSession[];
  coins: number;
  settings: AISettings;
  language: Language;
  soundEnabled: boolean;
}
