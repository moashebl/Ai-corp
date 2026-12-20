import type { CharacterAppearance, CharacterRoleId, OfficeState } from './game';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  defaultTitle: string;
  defaultRoleId: CharacterRoleId;
  avatar: CharacterAppearance;
  createdAt: number;
}

export interface CompanyMember {
  userId: string;
  userName: string;
  userEmail: string;
  roleInCompany: 'owner' | 'employee';
  jobTitle: string;
  characterId: string;
  joinedAt: number;
}

export interface GroupChatMessage {
  id: string;
  userId: string;
  userName: string;
  roleInCompany: 'owner' | 'employee';
  text: string;
  timestamp: number;
}

export interface CompanyRecord {
  id: string;
  name: string;
  motto: string;
  inviteCode: string;
  isPublic: boolean;
  ownerId: string;
  ownerName: string;
  members: CompanyMember[];
  chat: GroupChatMessage[];
  officeState: OfficeState;
  createdAt: number;
}

export interface PlatformDatabase {
  version: number;
  users: UserAccount[];
  companies: CompanyRecord[];
  sessionUserId: string | null;
  activeCompanyId: string | null;
}
