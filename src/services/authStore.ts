import type {
  CompanyMember,
  CompanyRecord,
  GroupChatMessage,
  PlatformDatabase,
  UserAccount,
} from '../types/auth';
import type {
  Character,
  CharacterAppearance,
  CharacterRoleId,
  Language,
  OfficeState,
} from '../types/game';
import { createInitialOfficeState, ROLE_PRESETS } from '../data/presets';
import { findRandomWalkableTile } from '../engine/pathfinding';
import { getFurnitureSeatAnchors } from '../engine3d/office3d';

const PLATFORM_KEY = 'mohamed_ai_corp_platform_v2';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateInviteCode(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'CRP';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${clean}-${num}`;
}

export async function hashPassword(password: string): Promise<string> {
  const normalized = `mohamed-ai-corp::${password}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(normalized);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  // Simple deterministic fallback hash for non-secure origins
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

function spawnMemberCharacter(
  office: OfficeState,
  user: UserAccount,
  jobTitle: string,
  isFounder: boolean
): Character {
  const rolePreset = ROLE_PRESETS.find((r) => r.id === user.defaultRoleId) || ROLE_PRESETS[1];
  const desks = office.furniture.filter((f) => f.type === 'desk' || f.type === 'exec_desk');
  const occupiedDeskIds = new Set(office.characters.map((c) => c.deskId).filter(Boolean));
  const preferredDesk = isFounder
    ? desks.find((d) => d.type === 'exec_desk' && !occupiedDeskIds.has(d.id)) ||
      desks.find((d) => !occupiedDeskIds.has(d.id))
    : desks.find((d) => d.type === 'desk' && !occupiedDeskIds.has(d.id)) ||
      desks.find((d) => !occupiedDeskIds.has(d.id));

  let x = 4;
  let y = 5;
  let yaw = 0;
  let state: Character['state'] = 'idle';

  if (preferredDesk) {
    const anchor = getFurnitureSeatAnchors(preferredDesk, office.gridWidth, office.gridHeight)[0];
    if (anchor) {
      x = anchor.tileX;
      y = anchor.tileY;
      yaw = anchor.yaw;
      state = 'sitting';
    }
  } else {
    const spot = findRandomWalkableTile(office.gridWidth, office.gridHeight, office.furniture);
    x = spot.x;
    y = spot.y;
  }

  return {
    id: uid('char'),
    name: user.name,
    title: jobTitle || user.defaultTitle,
    roleId: user.defaultRoleId,
    systemPrompt:
      office.language === 'ar' ? rolePreset.systemPromptAr : rolePreset.systemPromptEn,
    isFounder,
    appearance: { ...user.avatar },
    deskId: preferredDesk?.id ?? null,
    seatFurnitureId: preferredDesk?.id ?? null,
    seatIndex: 0,
    x,
    y,
    yaw,
    path: [],
    facing: 'up',
    state,
    speechBubble:
      office.language === 'ar'
        ? isFounder
          ? `أهلاً في شركتي! 🚀`
          : `انضممت للفريق! 👋`
        : isFounder
          ? `Welcome to my HQ! 🚀`
          : `Joined the team! 👋`,
    speechExpiresAt: Date.now() + 5500,
    energy: 100,
    tasksCompleted: 0,
    xp: 0,
    level: 1,
    currentTaskId: null,
  };
}

function buildCompanyForOwner(
  owner: UserAccount,
  companyName: string,
  motto: string,
  isPublic = true,
  customInviteCode?: string,
  keepStarterAiTeam = true
): CompanyRecord {
  const office = createInitialOfficeState();
  office.companyName = companyName;
  office.companyMotto = motto;

  if (keepStarterAiTeam) {
    // Replace the default CEO character with this real owner's avatar & name!
    const ceoIdx = office.characters.findIndex((c) => c.isFounder);
    if (ceoIdx >= 0) {
      office.characters[ceoIdx] = {
        ...office.characters[ceoIdx],
        name: owner.name,
        title: owner.defaultTitle || 'المؤسس والمدير التنفيذي',
        appearance: { ...owner.avatar },
      };
    }
  } else {
    // Fresh office with just the owner
    office.characters = [spawnMemberCharacter(office, owner, owner.defaultTitle, true)];
  }

  const ownerChar = office.characters.find((c) => c.isFounder) || office.characters[0];

  const ownerMember: CompanyMember = {
    userId: owner.id,
    userName: owner.name,
    userEmail: owner.email,
    roleInCompany: 'owner',
    jobTitle: ownerChar.title,
    characterId: ownerChar.id,
    joinedAt: Date.now(),
  };

  return {
    id: uid('comp'),
    name: companyName,
    motto,
    inviteCode: customInviteCode || generateInviteCode(companyName),
    isPublic,
    ownerId: owner.id,
    ownerName: owner.name,
    members: [ownerMember],
    chat: [
      {
        id: uid('chat'),
        userId: owner.id,
        userName: owner.name,
        roleInCompany: 'owner',
        text: `مرحباً بالجميع في ${companyName}! شارك كود الدعوة مع أصحابك عشان ينضموا كموظفين معاك 🚀`,
        timestamp: Date.now(),
      },
    ],
    officeState: office,
    createdAt: Date.now(),
  };
}

function createSeedDatabase(): PlatformDatabase {
  const ahmedUser: UserAccount = {
    id: 'user-seed-ahmed',
    name: 'أحمد سامي',
    email: 'ahmed@techstudio.dev',
    passwordHash: 'seed-locked',
    defaultTitle: 'مؤسس ستوديو ألعاب',
    defaultRoleId: 'ceo',
    avatar: {
      skinColor: '#e4a67b',
      hairStyle: 'spiky',
      hairColor: '#111827',
      beardStyle: 'stubble',
      eyeColor: '#451a03',
      outfitStyle: 'hoodie',
      outfitColor: '#0ea5e9',
      pantsColor: '#0f172a',
      accentColor: '#38bdf8',
      accessory: 'headphones',
    },
    createdAt: Date.now() - 86400000 * 3,
  };

  const nourUser: UserAccount = {
    id: 'user-seed-nour',
    name: 'نور علي',
    email: 'nour@designhub.io',
    passwordHash: 'seed-locked',
    defaultTitle: 'مديرة تصميم وإبداع',
    defaultRoleId: 'designer',
    avatar: {
      skinColor: '#fde0c8',
      hairStyle: 'hijab',
      hairColor: '#9333ea',
      beardStyle: 'none',
      eyeColor: '#451a03',
      outfitStyle: 'blazer',
      outfitColor: '#7c3aed',
      pantsColor: '#1e293b',
      accentColor: '#e879f9',
      accessory: 'glasses',
    },
    createdAt: Date.now() - 86400000 * 2,
  };

  const youssefUser: UserAccount = {
    id: 'user-seed-youssef',
    name: 'يوسف طارق',
    email: 'youssef@ai-dev.io',
    passwordHash: 'seed-locked',
    defaultTitle: 'مهندس ذكاء اصطناعي',
    defaultRoleId: 'developer',
    avatar: {
      skinColor: '#c68652',
      hairStyle: 'curly',
      hairColor: '#111827',
      beardStyle: 'short',
      eyeColor: '#111827',
      outfitStyle: 'casual',
      outfitColor: '#10b981',
      pantsColor: '#1e293b',
      accentColor: '#34d399',
      accessory: 'glasses',
    },
    createdAt: Date.now() - 86400000,
  };

  const mariamUser: UserAccount = {
    id: 'user-seed-mariam',
    name: 'مريم خالد',
    email: 'mariam@growth.co',
    passwordHash: 'seed-locked',
    defaultTitle: 'خبيرة تسويق ومحتوى',
    defaultRoleId: 'marketer',
    avatar: {
      skinColor: '#f5c6a5',
      hairStyle: 'long',
      hairColor: '#3f2718',
      beardStyle: 'none',
      eyeColor: '#451a03',
      outfitStyle: 'blazer',
      outfitColor: '#f43f5e',
      pantsColor: '#1e293b',
      accentColor: '#fb7185',
      accessory: 'mug',
    },
    createdAt: Date.now() - 43200000,
  };

  const ahmedCompany = buildCompanyForOwner(
    ahmedUser,
    'ستوديو أحمد للألعاب والـ AI',
    'نبني ألعاب وتطبيقات ذكاء اصطناعي',
    true,
    'AHM-2026',
    true
  );

  const nourCompany = buildCompanyForOwner(
    nourUser,
    'استوديو نور للتصميم والبراندنج',
    'تصميم واجهات وتجربة مستخدم عالمية',
    true,
    'NOR-8840',
    true
  );

  return {
    version: 2,
    users: [ahmedUser, nourUser, youssefUser, mariamUser],
    companies: [ahmedCompany, nourCompany],
    sessionUserId: null,
    activeCompanyId: null,
  };
}

export function loadPlatformDB(): PlatformDatabase {
  try {
    const raw = localStorage.getItem(PLATFORM_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      savePlatformDB(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as PlatformDatabase;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.companies)) {
      const seed = createSeedDatabase();
      savePlatformDB(seed);
      return seed;
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function savePlatformDB(db: PlatformDatabase): void {
  try {
    localStorage.setItem(PLATFORM_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

export async function registerUserAccount(
  db: PlatformDatabase,
  payload: {
    name: string;
    email: string;
    password: string;
    defaultTitle: string;
    defaultRoleId: CharacterRoleId;
    avatar: CharacterAppearance;
    companyName?: string;
  },
  lang: Language
): Promise<{ ok: true; db: PlatformDatabase; user: UserAccount; company: CompanyRecord } | { ok: false; error: string }> {
  const email = payload.email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: lang === 'ar' ? 'أدخل بريداً إلكترونياً صحيحاً.' : 'Please enter a valid email.' };
  }
  if (payload.password.length < 4) {
    return {
      ok: false,
      error: lang === 'ar' ? 'كلمة المرور يجب أن تكون 4 أحرف على الأقل.' : 'Password must be at least 4 characters.',
    };
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return {
      ok: false,
      error: lang === 'ar' ? 'هذا البريد مسجّل بالفعل — جرّب تسجيل الدخول.' : 'This email is already registered. Try logging in.',
    };
  }

  const passwordHash = await hashPassword(payload.password);
  const newUser: UserAccount = {
    id: uid('user'),
    name: payload.name.trim() || (lang === 'ar' ? 'مستخدم جديد' : 'New User'),
    email,
    passwordHash,
    defaultTitle: payload.defaultTitle.trim() || (lang === 'ar' ? 'المؤسس والمدير التنفيذي' : 'Founder & CEO'),
    defaultRoleId: payload.defaultRoleId || 'ceo',
    avatar: { ...payload.avatar },
    createdAt: Date.now(),
  };

  const defaultCompName =
    payload.companyName?.trim() ||
    (lang === 'ar' ? `شركة ${newUser.name} الذكية` : `${newUser.name}'s AI Corp`);
  const newCompany = buildCompanyForOwner(
    newUser,
    defaultCompName,
    lang === 'ar' ? 'فريقك الافتراضي بالذكاء الاصطناعي' : 'Your Virtual AI Team',
    true,
    undefined,
    true
  );

  const nextDb: PlatformDatabase = {
    ...db,
    users: [newUser, ...db.users],
    companies: [newCompany, ...db.companies],
    sessionUserId: newUser.id,
    activeCompanyId: newCompany.id,
  };
  savePlatformDB(nextDb);
  return { ok: true, db: nextDb, user: newUser, company: newCompany };
}

export async function loginUserAccount(
  db: PlatformDatabase,
  emailRaw: string,
  password: string,
  lang: Language
): Promise<{ ok: true; db: PlatformDatabase; user: UserAccount; companyId: string } | { ok: false; error: string }> {
  const email = emailRaw.trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    return {
      ok: false,
      error: lang === 'ar' ? 'البريد الإلكتروني غير مسجّل. أنشئ حساباً جديداً أولاً.' : 'Email not found. Create a new account first.',
    };
  }
  const hash = await hashPassword(password);
  if (user.passwordHash !== hash) {
    return {
      ok: false,
      error: lang === 'ar' ? 'كلمة المرور غير صحيحة.' : 'Incorrect password.',
    };
  }

  const userCompany =
    db.companies.find((c) => c.ownerId === user.id) ||
    db.companies.find((c) => c.members.some((m) => m.userId === user.id));

  let companies = db.companies;
  let activeCompanyId = userCompany?.id ?? null;
  if (!activeCompanyId) {
    const created = buildCompanyForOwner(user, `شركة ${user.name}`, 'شركة افتراضية بالذكاء الاصطناعي', true);
    companies = [created, ...companies];
    activeCompanyId = created.id;
  }

  const nextDb: PlatformDatabase = {
    ...db,
    companies,
    sessionUserId: user.id,
    activeCompanyId,
  };
  savePlatformDB(nextDb);
  return { ok: true, db: nextDb, user, companyId: activeCompanyId };
}

export function createNewCompanyInDB(
  db: PlatformDatabase,
  owner: UserAccount,
  name: string,
  motto: string,
  isPublic: boolean
): { db: PlatformDatabase; company: CompanyRecord } {
  const company = buildCompanyForOwner(owner, name.trim(), motto.trim(), isPublic, undefined, false);
  const nextDb: PlatformDatabase = {
    ...db,
    companies: [company, ...db.companies],
    activeCompanyId: company.id,
  };
  savePlatformDB(nextDb);
  return { db: nextDb, company };
}

export function joinCompanyAsEmployee(
  db: PlatformDatabase,
  user: UserAccount,
  companyIdOrCode: string,
  jobTitle: string,
  lang: Language
): { ok: true; db: PlatformDatabase; company: CompanyRecord } | { ok: false; error: string } {
  const query = companyIdOrCode.trim().toLowerCase();
  const target = db.companies.find(
    (c) => c.id === companyIdOrCode || c.inviteCode.toLowerCase() === query
  );
  if (!target) {
    return {
      ok: false,
      error: lang === 'ar' ? 'لم يتم العثور على شركة بهذا الكود.' : 'No company found with that invite code.',
    };
  }

  if (target.members.some((m) => m.userId === user.id)) {
    const nextDb: PlatformDatabase = { ...db, activeCompanyId: target.id };
    savePlatformDB(nextDb);
    return { ok: true, db: nextDb, company: target };
  }

  const updatedOffice: OfficeState = {
    ...target.officeState,
    characters: [...target.officeState.characters],
  };
  const newChar = spawnMemberCharacter(updatedOffice, user, jobTitle || user.defaultTitle, false);
  updatedOffice.characters.push(newChar);

  const newMember: CompanyMember = {
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    roleInCompany: 'employee',
    jobTitle: newChar.title,
    characterId: newChar.id,
    joinedAt: Date.now(),
  };

  const joinChat: GroupChatMessage = {
    id: uid('chat'),
    userId: user.id,
    userName: user.name,
    roleInCompany: 'employee',
    text:
      lang === 'ar'
        ? `🎉 انضم ${user.name} إلى الشركة بوظيفة (${newChar.title})!`
        : `🎉 ${user.name} joined the company as ${newChar.title}!`,
    timestamp: Date.now(),
  };

  const updatedCompany: CompanyRecord = {
    ...target,
    members: [...target.members, newMember],
    chat: [...target.chat, joinChat],
    officeState: updatedOffice,
  };

  const nextDb: PlatformDatabase = {
    ...db,
    companies: db.companies.map((c) => (c.id === target.id ? updatedCompany : c)),
    activeCompanyId: target.id,
  };
  savePlatformDB(nextDb);
  return { ok: true, db: nextDb, company: updatedCompany };
}

export function hireUserIntoCompany(
  db: PlatformDatabase,
  companyId: string,
  targetUserEmailOrId: string,
  jobTitle: string,
  lang: Language
): { ok: true; db: PlatformDatabase; company: CompanyRecord; hiredUser: UserAccount } | { ok: false; error: string } {
  const company = db.companies.find((c) => c.id === companyId);
  if (!company) {
    return { ok: false, error: 'Company not found' };
  }
  const q = targetUserEmailOrId.trim().toLowerCase();
  const targetUser = db.users.find((u) => u.id === targetUserEmailOrId || u.email.toLowerCase() === q);
  if (!targetUser) {
    return {
      ok: false,
      error:
        lang === 'ar'
          ? 'لا يوجد حساب مسجّل بهذا البريد الإلكتروني.'
          : 'No registered user found with that email.',
    };
  }
  if (company.members.some((m) => m.userId === targetUser.id)) {
    return {
      ok: false,
      error:
        lang === 'ar' ? `${targetUser.name} موجود بالفعل في شركتك!` : `${targetUser.name} is already in your company!`,
    };
  }

  const updatedOffice: OfficeState = {
    ...company.officeState,
    characters: [...company.officeState.characters],
  };
  const newChar = spawnMemberCharacter(
    updatedOffice,
    targetUser,
    jobTitle.trim() || targetUser.defaultTitle,
    false
  );
  updatedOffice.characters.push(newChar);

  const newMember: CompanyMember = {
    userId: targetUser.id,
    userName: targetUser.name,
    userEmail: targetUser.email,
    roleInCompany: 'employee',
    jobTitle: newChar.title,
    characterId: newChar.id,
    joinedAt: Date.now(),
  };

  const hireChat: GroupChatMessage = {
    id: uid('chat'),
    userId: company.ownerId,
    userName: company.ownerName,
    roleInCompany: 'owner',
    text:
      lang === 'ar'
        ? `🤝 تم توظيف ${targetUser.name} في الشركة كـ (${newChar.title})!`
        : `🤝 Hired ${targetUser.name} into the company as ${newChar.title}!`,
    timestamp: Date.now(),
  };

  const updatedCompany: CompanyRecord = {
    ...company,
    members: [...company.members, newMember],
    chat: [...company.chat, hireChat],
    officeState: updatedOffice,
  };

  const nextDb: PlatformDatabase = {
    ...db,
    companies: db.companies.map((c) => (c.id === company.id ? updatedCompany : c)),
  };
  savePlatformDB(nextDb);
  return { ok: true, db: nextDb, company: updatedCompany, hiredUser: targetUser };
}

export function removeMemberFromCompany(
  db: PlatformDatabase,
  companyId: string,
  userId: string
): PlatformDatabase {
  const company = db.companies.find((c) => c.id === companyId);
  if (!company || company.ownerId === userId) return db;

  const member = company.members.find((m) => m.userId === userId);
  const updatedCompany: CompanyRecord = {
    ...company,
    members: company.members.filter((m) => m.userId !== userId),
    officeState: {
      ...company.officeState,
      characters: member
        ? company.officeState.characters.filter((c) => c.id !== member.characterId)
        : company.officeState.characters,
    },
  };

  let nextActive = db.activeCompanyId;
  if (db.sessionUserId === userId && db.activeCompanyId === companyId) {
    const fallbackComp = db.companies.find(
      (c) => c.id !== companyId && c.members.some((m) => m.userId === userId)
    );
    nextActive = fallbackComp?.id ?? null;
  }

  const nextDb: PlatformDatabase = {
    ...db,
    companies: db.companies.map((c) => (c.id === companyId ? updatedCompany : c)),
    activeCompanyId: nextActive,
  };
  savePlatformDB(nextDb);
  return nextDb;
}

export function sendGroupChatMessage(
  db: PlatformDatabase,
  companyId: string,
  user: UserAccount,
  text: string
): PlatformDatabase {
  const trimmed = text.trim();
  if (!trimmed) return db;
  const company = db.companies.find((c) => c.id === companyId);
  if (!company) return db;
  const roleInCompany = company.ownerId === user.id ? 'owner' : 'employee';

  const msg: GroupChatMessage = {
    id: uid('chat'),
    userId: user.id,
    userName: user.name,
    roleInCompany,
    text: trimmed,
    timestamp: Date.now(),
  };

  const nextDb: PlatformDatabase = {
    ...db,
    companies: db.companies.map((c) =>
      c.id === companyId ? { ...c, chat: [...c.chat.slice(-80), msg] } : c
    ),
  };
  savePlatformDB(nextDb);
  return nextDb;
}
