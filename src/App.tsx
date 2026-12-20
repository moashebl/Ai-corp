import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyRound, Sparkles, X } from 'lucide-react';
import type {
  AISettings,
  Character,
  CharacterAppearance,
  CharacterRoleId,
  FloatingParticle,
  FloorType,
  FurnitureItem,
  FurnitureType,
  Language,
  MeetingSession,
  OfficeState,
  TaskItem,
  ToolMode,
} from './types/game';
import type { PlatformDatabase } from './types/auth';
import { createInitialOfficeState, FURNITURE_CATALOG } from './data/presets';
import {
  canPlaceFurniture,
  findPath,
  findRandomWalkableTile,
  getAdjacentWalkableTiles,
  getDeskSeatTile,
} from './engine/pathfinding';
import { getFurnitureSeatAnchors } from './engine3d/office3d';
import { runCharacterAI, runMeetingSummaryAI, runMeetingTurnAI } from './services/gemini';
import {
  createNewCompanyInDB,
  hireUserIntoCompany,
  joinCompanyAsEmployee,
  loadPlatformDB,
  loginUserAccount,
  registerUserAccount,
  removeMemberFromCompany,
  savePlatformDB,
  sendGroupChatMessage,
} from './services/authStore';
import { soundEngine } from './services/sound';
import { t } from './i18n/translations';
import { TopBar } from './components/TopBar';
import { OfficeViewport3D } from './components/OfficeViewport3D';
import { BuildToolbar } from './components/BuildToolbar';
import { CharacterInspector } from './components/CharacterInspector';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { TaskModal } from './components/TaskModal';
import { MeetingModal } from './components/MeetingModal';
import { OutputsDrawer } from './components/OutputsDrawer';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { AuthScreen } from './components/AuthScreen';
import { GroupHubModal } from './components/GroupHubModal';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function hydrateOfficeState(raw: OfficeState): OfficeState {
  const fallback = createInitialOfficeState();
  const gridW = raw.gridWidth ?? fallback.gridWidth;
  const gridH = raw.gridHeight ?? fallback.gridHeight;
  const furnList = raw.furniture ?? fallback.furniture;
  const cleanedTasks = (raw.tasks ?? []).map((tk) =>
    tk.status === 'running' ? { ...tk, status: 'queued' as const } : tk
  );
  const cleanedChars = (raw.characters ?? []).map((c) => {
    const desk = c.deskId ? furnList.find((f) => f.id === c.deskId) : null;
    const anchor = desk ? getFurnitureSeatAnchors(desk, gridW, gridH)[0] : null;
    return {
      ...c,
      path: [],
      state: anchor ? ('sitting' as const) : ('idle' as const),
      seatFurnitureId: desk ? desk.id : null,
      seatIndex: 0,
      x: anchor ? anchor.tileX : c.x,
      y: anchor ? anchor.tileY : c.y,
      yaw: anchor ? anchor.yaw : c.yaw ?? 0,
      currentTaskId: null,
    };
  });
  const cleanedMeetings = (raw.meetings ?? []).map((m) =>
    m.status === 'running' ? { ...m, status: 'completed' as const } : m
  );
  return {
    ...fallback,
    ...raw,
    settings: { ...fallback.settings, ...(raw.settings ?? {}) },
    characters: cleanedChars,
    tasks: cleanedTasks,
    meetings: cleanedMeetings,
  };
}

export default function App() {
  const [platformDb, setPlatformDb] = useState<PlatformDatabase>(loadPlatformDB);
  const [uiLang, setUiLang] = useState<Language>('ar');

  const currentUser = useMemo(
    () => platformDb.users.find((u) => u.id === platformDb.sessionUserId) ?? null,
    [platformDb.users, platformDb.sessionUserId]
  );

  const activeCompany = useMemo(() => {
    if (!currentUser) return null;
    return (
      platformDb.companies.find((c) => c.id === platformDb.activeCompanyId) ||
      platformDb.companies.find((c) => c.members.some((m) => m.userId === currentUser.id)) ||
      null
    );
  }, [platformDb.companies, platformDb.activeCompanyId, currentUser]);

  const [state, setState] = useState<OfficeState>(() =>
    activeCompany ? hydrateOfficeState(activeCompany.officeState) : createInitialOfficeState()
  );
  const stateRef = useRef<OfficeState>(state);
  stateRef.current = state;

  const activeCompanyIdRef = useRef<string | null>(activeCompany?.id ?? null);
  const loadedCompanyIdRef = useRef<string | null>(activeCompany?.id ?? null);
  activeCompanyIdRef.current = activeCompany?.id ?? null;

  // Reload 3D office cleanly whenever user switches active company or logs in
  useEffect(() => {
    if (activeCompany && loadedCompanyIdRef.current !== activeCompany.id) {
      loadedCompanyIdRef.current = activeCompany.id;
      setState(hydrateOfficeState(activeCompany.officeState));
      setSelectedCharacterId(null);
    }
  }, [activeCompany]);

  const particlesRef = useRef<FloatingParticle[]>([]);
  const activeTaskIdsRef = useRef<Set<string>>(new Set());
  const lastLaunchTimeRef = useRef<number>(0);

  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [selectedFurniture, setSelectedFurniture] = useState<FurnitureType>('desk');
  const [selectedFloor, setSelectedFloor] = useState<FloorType>('wood');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);

  // Modals
  const [showGroupHub, setShowGroupHub] = useState(false);
  const [showCharModal, setShowCharModal] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskModalDefaults, setTaskModalDefaults] = useState<{
    assigneeId?: string | null;
    title?: string;
    prompt?: string;
  }>({});
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);
  const [showOutputsDrawer, setShowOutputsDrawer] = useState(false);
  const [highlightTaskId, setHighlightTaskId] = useState<string | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [dismissedDemoBanner, setDismissedDemoBanner] = useState(false);

  const spawnParticle = useCallback((x: number, y: number, text: string, color = '#38bdf8') => {
    particlesRef.current.push({
      id: uid('p'),
      x,
      y,
      text,
      color,
      createdAt: Date.now(),
      duration: 1800,
    });
    if (particlesRef.current.length > 40) {
      particlesRef.current = particlesRef.current.slice(-30);
    }
  }, []);

  // Sync document dir & lang & sound
  useEffect(() => {
    const activeLang = currentUser ? state.language : uiLang;
    document.documentElement.lang = activeLang;
    document.documentElement.dir = activeLang === 'ar' ? 'rtl' : 'ltr';
    soundEngine.enabled = state.soundEnabled;
  }, [state.language, state.soundEnabled, uiLang, currentUser]);

  // Debounced auto-save of current company's 3D office into Platform DB
  useEffect(() => {
    if (!currentUser || !activeCompanyIdRef.current) return;
    const compId = activeCompanyIdRef.current;
    const timer = window.setTimeout(() => {
      setPlatformDb((prev) => {
        const next: PlatformDatabase = {
          ...prev,
          companies: prev.companies.map((c) =>
            c.id === compId
              ? {
                  ...c,
                  name: stateRef.current.companyName,
                  motto: stateRef.current.companyMotto,
                  officeState: stateRef.current,
                }
              : c
          ),
        };
        savePlatformDB(next);
        return next;
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [state, currentUser]);

  // Sync across multiple open tabs
  useEffect(() => {
    const onStorage = () => {
      setPlatformDb(loadPlatformDB());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Real-time office character movement & ambient life loop (runs smoothly on stateRef, updates React occasionally)
  useEffect(() => {
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      const nowMs = Date.now();

      for (const ch of st.characters) {
        // Clear expired speech bubble
        if (ch.speechExpiresAt && ch.speechExpiresAt < nowMs) {
          ch.speechBubble = undefined;
          ch.speechExpiresAt = undefined;
        }

        // Move along path
        if (ch.path.length > 0) {
          const target = ch.path[0];
          const dx = target.x - ch.x;
          const dy = target.y - ch.y;
          const dist = Math.hypot(dx, dy);
          const speed = ch.state === 'handoff' || ch.state === 'meeting' ? 4.2 : 3.0;
          const step = speed * dt;

          if (Math.abs(dx) > Math.abs(dy)) {
            ch.facing = dx >= 0 ? 'right' : 'left';
          } else {
            ch.facing = dy >= 0 ? 'down' : 'up';
          }
          if (dist > 0.001) {
            ch.yaw = Math.atan2(dx, dy);
          }

          if (dist <= step) {
            ch.x = target.x;
            ch.y = target.y;
            ch.path.shift();
            if (ch.path.length === 0) {
              if (ch.state === 'walking') {
                // If heading to a sittable furniture item (desk or sofa), snap right onto its chair/cushion!
                const targetFurnId = ch.seatFurnitureId || ch.deskId;
                const targetFurn = targetFurnId
                  ? st.furniture.find((f) => f.id === targetFurnId)
                  : null;
                if (targetFurn) {
                  const anchors = getFurnitureSeatAnchors(targetFurn, st.gridWidth, st.gridHeight);
                  const anchor = anchors[(ch.seatIndex ?? 0) % Math.max(1, anchors.length)];
                  if (anchor && Math.hypot(anchor.tileX - ch.x, anchor.tileY - ch.y) < 1.35) {
                    ch.x = anchor.tileX;
                    ch.y = anchor.tileY;
                    ch.yaw = anchor.yaw;
                    ch.seatFurnitureId = targetFurn.id;
                    ch.state = 'sitting';
                    ch.idleUntil = nowMs + 9000 + Math.random() * 6000;
                  } else {
                    ch.seatFurnitureId = null;
                    ch.state = 'idle';
                    ch.idleUntil = nowMs + 6500 + Math.random() * 6000;
                  }
                } else {
                  ch.seatFurnitureId = null;
                  ch.state = 'idle';
                  ch.idleUntil = nowMs + 6500 + Math.random() * 6000;
                }
              } else if (ch.state === 'coffee') {
                ch.energy = Math.min(100, ch.energy + 25);
                ch.speechBubble = st.language === 'ar' ? 'قهوة ممتازة! ☕' : 'Great coffee! ☕';
                ch.speechExpiresAt = nowMs + 3500;
                spawnParticle(ch.x, ch.y, '+25 ⚡', '#fbbf24');
                ch.state = 'idle';
                ch.idleUntil = nowMs + 4500;
              } else if (ch.state === 'handoff') {
                ch.speechBubble = st.language === 'ar' ? 'تفضل الشغل! 🤝' : 'Here is the handoff! 🤝';
                ch.speechExpiresAt = nowMs + 3000;
                ch.state = 'idle';
                ch.idleUntil = nowMs + 2500;
              }
            }
          } else {
            ch.x += (dx / dist) * step;
            ch.y += (dy / dist) * step;
          }
        } else if (ch.state === 'idle' || ch.state === 'sitting') {
          // Ambient autonomous office life when idle or sitting
          if (!ch.idleUntil) {
            ch.idleUntil = nowMs + 6000 + Math.random() * 7000;
          } else if (nowMs > ch.idleUntil) {
            const roll = Math.random();
            const myDesk = ch.deskId ? st.furniture.find((f) => f.id === ch.deskId) : null;
            const coffeeItem = st.furniture.find((f) => f.type === 'coffee');

            if (ch.energy < 65 && coffeeItem) {
              const spots = getAdjacentWalkableTiles(coffeeItem, st.gridWidth, st.gridHeight, st.furniture);
              if (spots.length > 0) {
                ch.seatFurnitureId = null;
                ch.path = findPath(
                  { x: ch.x, y: ch.y },
                  spots[0],
                  st.gridWidth,
                  st.gridHeight,
                  st.furniture
                );
                ch.state = 'coffee';
              }
            } else if (myDesk && ch.state !== 'sitting' && roll < 0.6) {
              const seat = getDeskSeatTile(myDesk, st.gridWidth, st.gridHeight, st.furniture);
              ch.seatFurnitureId = myDesk.id;
              ch.seatIndex = 0;
              ch.path = findPath({ x: ch.x, y: ch.y }, seat, st.gridWidth, st.gridHeight, st.furniture);
              ch.state = 'walking';
            } else if (roll < 0.35) {
              const dest = findRandomWalkableTile(st.gridWidth, st.gridHeight, st.furniture);
              ch.seatFurnitureId = null;
              ch.path = findPath({ x: ch.x, y: ch.y }, dest, st.gridWidth, st.gridHeight, st.furniture);
              ch.state = 'walking';
            } else {
              ch.idleUntil = nowMs + 7000 + Math.random() * 5000;
            }
          }
        } else if (ch.state === 'celebrating') {
          if (!ch.speechExpiresAt || nowMs > ch.speechExpiresAt) {
            ch.state = 'idle';
            ch.idleUntil = nowMs + 3000;
          }
        }
      }

      // Prune expired particles
      particlesRef.current = particlesRef.current.filter((p) => nowMs - p.createdAt < p.duration);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [spawnParticle]);

  // Execute a single queued AI task
  const executeTask = useCallback(
    async (task: TaskItem) => {
      activeTaskIdsRef.current.add(task.id);
      lastLaunchTimeRef.current = Date.now();

      const currentSt = stateRef.current;
      const char = currentSt.characters.find((c) => c.id === task.assigneeId);
      if (!char) {
        activeTaskIdsRef.current.delete(task.id);
        return;
      }

      // Walk character to their desk & set working
      const desk = char.deskId ? currentSt.furniture.find((f) => f.id === char.deskId) : null;
      const seat = desk
        ? getDeskSeatTile(desk, currentSt.gridWidth, currentSt.gridHeight, currentSt.furniture)
        : { x: Math.round(char.x), y: Math.round(char.y) };

      const pathToDesk = findPath(
        { x: char.x, y: char.y },
        seat,
        currentSt.gridWidth,
        currentSt.gridHeight,
        currentSt.furniture
      );

      soundEngine.playTaskStart();

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === task.id ? { ...tk, status: 'running', startedAt: Date.now(), error: undefined } : tk
        ),
        characters: prev.characters.map((c) =>
          c.id === char.id
            ? {
                ...c,
                path: pathToDesk,
                seatFurnitureId: desk ? desk.id : null,
                seatIndex: 0,
                state: 'working',
                currentTaskId: task.id,
                speechBubble:
                  prev.language === 'ar' ? `جاري العمل: ${task.title.slice(0, 16)}` : `Working: ${task.title.slice(0, 16)}`,
                speechExpiresAt: Date.now() + 60000,
              }
            : c
        ),
      }));

      // Find optional parent task output for pipeline context
      const parentTask = task.parentTaskId
        ? currentSt.tasks.find((tk) => tk.id === task.parentTaskId)
        : undefined;

      try {
        const latestSt = stateRef.current;
        const latestChar = latestSt.characters.find((c) => c.id === task.assigneeId) || char;
        const result = await runCharacterAI(
          latestSt.settings,
          latestChar,
          task.prompt,
          latestSt.companyName,
          latestSt.language,
          parentTask?.output
        );

        soundEngine.playTaskDone();
        spawnParticle(latestChar.x, latestChar.y, '+50 XP ✨', '#34d399');
        spawnParticle(latestChar.x + 0.3, latestChar.y - 0.3, '+25 🪙', '#fbbf24');

        // Prepare optional pipeline follow-up task + physical walk handoff
        let followUpTask: TaskItem | null = null;
        let handoffPath = [] as { x: number; y: number }[];
        if (task.nextAssigneeId) {
          const nextEmp = stateRef.current.characters.find((c) => c.id === task.nextAssigneeId);
          if (nextEmp) {
            handoffPath = findPath(
              { x: latestChar.x, y: latestChar.y },
              { x: Math.round(nextEmp.x), y: Math.round(nextEmp.y) },
              stateRef.current.gridWidth,
              stateRef.current.gridHeight,
              stateRef.current.furniture
            );
            followUpTask = {
              id: uid('task'),
              title: `${task.title} → ${nextEmp.name}`,
              prompt:
                task.nextPromptTemplate ||
                (stateRef.current.language === 'ar'
                  ? 'أكمل العمل بناءً على مخرجات زميلك السابقة.'
                  : 'Continue the work based on your teammate output.'),
              assigneeId: nextEmp.id,
              status: 'queued',
              createdAt: Date.now(),
              parentTaskId: task.id,
            };
          }
        }

        setState((prev) => {
          const updatedTasks = prev.tasks.map((tk) =>
            tk.id === task.id
              ? {
                  ...tk,
                  status: 'completed' as const,
                  output: result.text,
                  usedDemoMode: result.usedDemoMode,
                  modelUsed: result.modelUsed,
                  completedAt: Date.now(),
                }
              : tk
          );
          if (followUpTask) {
            updatedTasks.push(followUpTask);
          }
          return {
            ...prev,
            coins: prev.coins + 25,
            tasks: updatedTasks,
            characters: prev.characters.map((c) => {
              if (c.id !== char.id) return c;
              const nextXp = c.xp + 50;
              return {
                ...c,
                xp: nextXp,
                level: Math.floor(nextXp / 100) + 1,
                tasksCompleted: c.tasksCompleted + 1,
                energy: Math.max(25, c.energy - 12),
                currentTaskId: null,
                path: handoffPath.length > 0 ? handoffPath : c.path,
                state: handoffPath.length > 0 ? 'handoff' : 'celebrating',
                speechBubble:
                  handoffPath.length > 0
                    ? prev.language === 'ar'
                      ? 'رايح أسلّم الشغل! 🤝'
                      : 'Delivering handoff! 🤝'
                    : prev.language === 'ar'
                      ? 'المهمة خلصت! ✅'
                      : 'Task completed! ✅',
                speechExpiresAt: Date.now() + 4500,
              };
            }),
          };
        });
      } catch (err) {
        soundEngine.playError();
        const errMsg = err instanceof Error ? err.message : String(err);
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((tk) =>
            tk.id === task.id ? { ...tk, status: 'failed', error: errMsg } : tk
          ),
          characters: prev.characters.map((c) =>
            c.id === char.id
              ? {
                  ...c,
                  state: 'idle',
                  currentTaskId: null,
                  speechBubble: prev.language === 'ar' ? 'واجهت مشكلة ⚠️' : 'Hit an error ⚠️',
                  speechExpiresAt: Date.now() + 4500,
                }
              : c
          ),
        }));
      } finally {
        activeTaskIdsRef.current.delete(task.id);
      }
    },
    [spawnParticle]
  );

  // Smart Rate-Limit Queue Scheduler
  useEffect(() => {
    const interval = window.setInterval(() => {
      const st = stateRef.current;
      const maxConc = Math.max(1, st.settings.maxConcurrency || 1);
      if (activeTaskIdsRef.current.size >= maxConc) return;

      const sinceLast = Date.now() - lastLaunchTimeRef.current;
      if (sinceLast < (st.settings.delayBetweenMs || 1500)) return;

      // Pick first queued task whose assignee isn't already busy
      const busyAssignees = new Set(
        st.tasks.filter((tk) => tk.status === 'running').map((tk) => tk.assigneeId)
      );
      const nextTask = st.tasks.find(
        (tk) =>
          tk.status === 'queued' &&
          !activeTaskIdsRef.current.has(tk.id) &&
          !busyAssignees.has(tk.assigneeId)
      );

      if (nextTask) {
        executeTask(nextTask);
      }
    }, 650);
    return () => window.clearInterval(interval);
  }, [executeTask]);

  // Office builder handlers
  const handlePlaceFurniture = useCallback(
    (tx: number, ty: number) => {
      const cat = FURNITURE_CATALOG.find((f) => f.type === selectedFurniture);
      if (!cat) return;
      const st = stateRef.current;
      if (!canPlaceFurniture(tx, ty, cat.w, cat.h, st.gridWidth, st.gridHeight, st.furniture)) {
        soundEngine.playError();
        return;
      }
      soundEngine.playPlace();
      const newItem: FurnitureItem = {
        id: uid(cat.type),
        type: cat.type,
        x: tx,
        y: ty,
        w: cat.w,
        h: cat.h,
        label: cat.isWorkstation ? `DESK ${st.furniture.filter((f) => f.type === 'desk' || f.type === 'exec_desk').length + 1}` : undefined,
      };
      spawnParticle(tx + cat.w / 2 - 0.5, ty, `${cat.emoji} +1`, '#4ade80');
      setState((prev) => ({
        ...prev,
        furniture: [...prev.furniture, newItem],
      }));
    },
    [selectedFurniture, spawnParticle]
  );

  const handlePaintFloor = useCallback(
    (tx: number, ty: number) => {
      const st = stateRef.current;
      if (tx < 0 || ty < 0 || tx >= st.gridWidth || ty >= st.gridHeight) return;
      if (st.floors[ty][tx] === selectedFloor) return;
      setState((prev) => {
        const nextFloors = prev.floors.map((row, ry) =>
          ry === ty ? row.map((cell, rx) => (rx === tx ? selectedFloor : cell)) : row
        );
        return { ...prev, floors: nextFloors };
      });
    },
    [selectedFloor]
  );

  const handleDeleteFurnitureAt = useCallback((tx: number, ty: number) => {
    const st = stateRef.current;
    const hit = st.furniture.find(
      (item) => tx >= item.x && tx < item.x + item.w && ty >= item.y && ty < item.y + item.h
    );
    if (!hit) return;
    soundEngine.playDelete();
    setState((prev) => ({
      ...prev,
      furniture: prev.furniture.filter((f) => f.id !== hit.id),
      characters: prev.characters.map((c) => (c.deskId === hit.id ? { ...c, deskId: null } : c)),
    }));
  }, []);

  // Character CRUD
  const handleSaveCharacter = useCallback(
    (data: {
      id?: string;
      name: string;
      title: string;
      roleId: CharacterRoleId;
      systemPrompt: string;
      isFounder: boolean;
      deskId: string | null;
      appearance: CharacterAppearance;
    }) => {
      const st = stateRef.current;
      const desk = data.deskId ? st.furniture.find((f) => f.id === data.deskId) : null;
      const spawnTile = desk
        ? getDeskSeatTile(desk, st.gridWidth, st.gridHeight, st.furniture)
        : findRandomWalkableTile(st.gridWidth, st.gridHeight, st.furniture);

      if (data.id) {
        soundEngine.playClick();
        setState((prev) => ({
          ...prev,
          characters: prev.characters.map((c) => {
            if (c.id === data.id) {
              return {
                ...c,
                name: data.name,
                title: data.title,
                roleId: data.roleId,
                systemPrompt: data.systemPrompt,
                isFounder: data.isFounder,
                deskId: data.deskId,
                appearance: data.appearance,
              };
            }
            // Unassign desk from previous owner if reassigned
            if (data.deskId && c.deskId === data.deskId) {
              return { ...c, deskId: null };
            }
            return c;
          }),
        }));
      } else {
        soundEngine.playHire();
        const newChar: Character = {
          id: uid('char'),
          name: data.name,
          title: data.title,
          roleId: data.roleId,
          systemPrompt: data.systemPrompt,
          isFounder: data.isFounder,
          appearance: data.appearance,
          deskId: data.deskId,
          x: spawnTile.x,
          y: spawnTile.y,
          path: [],
          facing: 'down',
          state: 'celebrating',
          speechBubble: st.language === 'ar' ? `أهلاً! أنا ${data.name} 👋` : `Hi! I'm ${data.name} 👋`,
          speechExpiresAt: Date.now() + 5000,
          energy: 100,
          tasksCompleted: 0,
          xp: 0,
          level: 1,
          currentTaskId: null,
        };
        spawnParticle(newChar.x, newChar.y, `✨ ${newChar.name}`, '#a78bfa');
        setState((prev) => ({
          ...prev,
          characters: [
            ...prev.characters.map((c) => (data.deskId && c.deskId === data.deskId ? { ...c, deskId: null } : c)),
            newChar,
          ],
        }));
        setSelectedCharacterId(newChar.id);
      }

      setShowCharModal(false);
      setEditingCharacter(null);
    },
    [spawnParticle]
  );

  const handleDeleteCharacter = useCallback((charId: string) => {
    soundEngine.playDelete();
    setState((prev) => ({
      ...prev,
      characters: prev.characters.filter((c) => c.id !== charId),
    }));
    setSelectedCharacterId((prev) => (prev === charId ? null : prev));
  }, []);

  const handleSendCoffee = useCallback((charId: string) => {
    const st = stateRef.current;
    const ch = st.characters.find((c) => c.id === charId);
    const coffee = st.furniture.find((f) => f.type === 'coffee');
    if (!ch || !coffee) return;
    const spots = getAdjacentWalkableTiles(coffee, st.gridWidth, st.gridHeight, st.furniture);
    if (spots.length === 0) return;
    soundEngine.playClick();
    const path = findPath({ x: ch.x, y: ch.y }, spots[0], st.gridWidth, st.gridHeight, st.furniture);
    setState((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === charId
          ? {
              ...c,
              path,
              state: 'coffee',
              speechBubble: prev.language === 'ar' ? 'وقت القهوة! ☕' : 'Coffee time! ☕',
              speechExpiresAt: Date.now() + 3500,
            }
          : c
      ),
    }));
  }, []);

  const handleCommandMoveToTile = useCallback((charId: string, tx: number, ty: number) => {
    const st = stateRef.current;
    const ch = st.characters.find((c) => c.id === charId);
    if (!ch || ch.state === 'working') return;
    const path = findPath({ x: ch.x, y: ch.y }, { x: tx, y: ty }, st.gridWidth, st.gridHeight, st.furniture);
    if (path.length === 0) return;
    soundEngine.playClick();
    setState((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === charId
          ? {
              ...c,
              path,
              seatFurnitureId: null,
              state: 'walking',
              idleUntil: Date.now() + 14000,
            }
          : c
      ),
    }));
  }, []);

  const handleCommandInteractFurniture = useCallback(
    (charId: string, furnitureId: string) => {
      const st = stateRef.current;
      const ch = st.characters.find((c) => c.id === charId);
      const furn = st.furniture.find((f) => f.id === furnitureId);
      if (!ch || !furn || ch.state === 'working') return;
      soundEngine.playClick();

      if (furn.type === 'desk' || furn.type === 'exec_desk') {
        const seat = getDeskSeatTile(furn, st.gridWidth, st.gridHeight, st.furniture);
        const path = findPath({ x: ch.x, y: ch.y }, seat, st.gridWidth, st.gridHeight, st.furniture);
        setState((prev) => ({
          ...prev,
          characters: prev.characters.map((c) => {
            if (c.id === charId) {
              return {
                ...c,
                deskId: furn.id,
                seatFurnitureId: furn.id,
                seatIndex: 0,
                path,
                state: path.length > 0 ? 'walking' : 'sitting',
                speechBubble: prev.language === 'ar' ? 'رايح لمكتبي 💻' : 'Heading to desk 💻',
                speechExpiresAt: Date.now() + 2800,
                idleUntil: Date.now() + 14000,
              };
            }
            if (c.deskId === furn.id) return { ...c, deskId: null };
            return c;
          }),
        }));
      } else if (furn.type === 'sofa') {
        const spots = getAdjacentWalkableTiles(furn, st.gridWidth, st.gridHeight, st.furniture);
        const dest = spots[0] || { x: furn.x, y: furn.y + furn.h };
        const path = findPath({ x: ch.x, y: ch.y }, dest, st.gridWidth, st.gridHeight, st.furniture);
        setState((prev) => ({
          ...prev,
          characters: prev.characters.map((c) =>
            c.id === charId
              ? {
                  ...c,
                  seatFurnitureId: furn.id,
                  seatIndex: 0,
                  path,
                  state: path.length > 0 ? 'walking' : 'sitting',
                  speechBubble: prev.language === 'ar' ? 'استراحة شوية 🛋️' : 'Relaxing 🛋️',
                  speechExpiresAt: Date.now() + 2800,
                  idleUntil: Date.now() + 14000,
                }
              : c
          ),
        }));
      } else if (furn.type === 'coffee') {
        handleSendCoffee(charId);
      } else {
        const spots = getAdjacentWalkableTiles(furn, st.gridWidth, st.gridHeight, st.furniture);
        if (spots.length === 0) return;
        const path = findPath({ x: ch.x, y: ch.y }, spots[0], st.gridWidth, st.gridHeight, st.furniture);
        setState((prev) => ({
          ...prev,
          characters: prev.characters.map((c) =>
            c.id === charId
              ? {
                  ...c,
                  seatFurnitureId: null,
                  path,
                  state: 'walking',
                  idleUntil: Date.now() + 14000,
                }
              : c
          ),
        }));
      }
    },
    [handleSendCoffee]
  );

  const handleWalkToDesk = useCallback((charId: string) => {
    const st = stateRef.current;
    const ch = st.characters.find((c) => c.id === charId);
    if (!ch) return;
    const targetDesk =
      (ch.deskId ? st.furniture.find((f) => f.id === ch.deskId) : null) ||
      st.furniture.find((f) => f.type === 'desk' || f.type === 'exec_desk');
    if (!targetDesk) return;
    handleCommandInteractFurniture(charId, targetDesk.id);
  }, [handleCommandInteractFurniture]);

  const handleChangeDesk = useCallback((charId: string, deskId: string | null) => {
    soundEngine.playClick();
    const st = stateRef.current;
    const ch = st.characters.find((c) => c.id === charId);
    const desk = deskId ? st.furniture.find((f) => f.id === deskId) : null;
    const path =
      ch && desk
        ? findPath(
            { x: ch.x, y: ch.y },
            getDeskSeatTile(desk, st.gridWidth, st.gridHeight, st.furniture),
            st.gridWidth,
            st.gridHeight,
            st.furniture
          )
        : [];
    setState((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id === charId) {
          return { ...c, deskId, path, state: path.length > 0 ? 'walking' : c.state };
        }
        if (deskId && c.deskId === deskId) {
          return { ...c, deskId: null };
        }
        return c;
      }),
    }));
  }, []);

  // Tasks
  const handleCreateTask = useCallback(
    (payload: {
      title: string;
      prompt: string;
      assigneeId: string;
      nextAssigneeId?: string | null;
      nextPromptTemplate?: string;
    }) => {
      const newTask: TaskItem = {
        id: uid('task'),
        title: payload.title,
        prompt: payload.prompt,
        assigneeId: payload.assigneeId,
        status: 'queued',
        createdAt: Date.now(),
        nextAssigneeId: payload.nextAssigneeId || null,
        nextPromptTemplate: payload.nextPromptTemplate,
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
    },
    []
  );

  // Live Team Meeting
  const handleStartMeeting = useCallback(
    async (topic: string, participantIds: string[]) => {
      const st = stateRef.current;
      const participants = st.characters.filter((c) => participantIds.includes(c.id));
      if (participants.length === 0) return;

      soundEngine.playMeetingChime();
      const meetingId = uid('meet');
      const newMeeting: MeetingSession = {
        id: meetingId,
        topic,
        participantIds,
        messages: [],
        status: 'running',
        createdAt: Date.now(),
      };
      setActiveMeetingId(meetingId);

      // Walk everyone to meeting table
      const table = st.furniture.find((f) => f.type === 'meeting_table');
      const spots = table
        ? getAdjacentWalkableTiles(table, st.gridWidth, st.gridHeight, st.furniture)
        : [];

      setState((prev) => ({
        ...prev,
        meetings: [newMeeting, ...prev.meetings],
        characters: prev.characters.map((c) => {
          const pIdx = participants.findIndex((p) => p.id === c.id);
          if (pIdx === -1) return c;
          const dest = spots[pIdx % Math.max(1, spots.length)] || { x: Math.round(c.x), y: Math.round(c.y) };
          const path = findPath({ x: c.x, y: c.y }, dest, prev.gridWidth, prev.gridHeight, prev.furniture);
          return {
            ...c,
            path,
            seatFurnitureId: table?.id ?? null,
            seatIndex: pIdx,
            state: 'meeting',
            speechBubble: prev.language === 'ar' ? 'في اجتماع 🗣️' : 'Joining meeting 🗣️',
            speechExpiresAt: Date.now() + 8000,
          };
        }),
      }));

      let transcript = '';
      try {
        for (const emp of participants) {
          // Highlight current speaker on canvas
          setState((prev) => ({
            ...prev,
            characters: prev.characters.map((c) =>
              c.id === emp.id
                ? {
                    ...c,
                    speechBubble: prev.language === 'ar' ? 'يتحدث الآن... 💬' : 'Speaking... 💬',
                    speechExpiresAt: Date.now() + 20000,
                  }
                : c
            ),
          }));

          const latest = stateRef.current;
          const reply = await runMeetingTurnAI(
            latest.settings,
            emp,
            topic,
            transcript,
            latest.companyName,
            latest.language
          );

          transcript += `\n${emp.name} (${emp.title}): ${reply}\n`;
          soundEngine.playClick();

          const msg = {
            id: uid('msg'),
            characterId: emp.id,
            characterName: emp.name,
            roleTitle: emp.title,
            content: reply,
            timestamp: Date.now(),
          };

          setState((prev) => ({
            ...prev,
            meetings: prev.meetings.map((m) =>
              m.id === meetingId ? { ...m, messages: [...m.messages, msg] } : m
            ),
            characters: prev.characters.map((c) =>
              c.id === emp.id
                ? {
                    ...c,
                    speechBubble: reply.slice(0, 26),
                    speechExpiresAt: Date.now() + 4500,
                  }
                : c
            ),
          }));

          // Respect rate limit delay between speakers
          if (!latest.settings.demoMode && latest.settings.apiKey.trim()) {
            await new Promise((r) => setTimeout(r, Math.max(1200, latest.settings.delayBetweenMs || 1500)));
          }
        }

        // Generate Executive Summary
        const latest = stateRef.current;
        const summary = await runMeetingSummaryAI(
          latest.settings,
          topic,
          transcript,
          latest.companyName,
          latest.language
        );
        soundEngine.playTaskDone();

        setState((prev) => ({
          ...prev,
          coins: prev.coins + 40,
          meetings: prev.meetings.map((m) =>
            m.id === meetingId ? { ...m, summary, status: 'completed' } : m
          ),
          characters: prev.characters.map((c) =>
            participantIds.includes(c.id)
              ? { ...c, state: 'idle', idleUntil: Date.now() + 3000 }
              : c
          ),
        }));
      } catch (err) {
        soundEngine.playError();
        const errText = err instanceof Error ? err.message : String(err);
        setState((prev) => ({
          ...prev,
          meetings: prev.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  status: 'failed',
                  summary: `⚠️ ${errText}`,
                }
              : m
          ),
          characters: prev.characters.map((c) =>
            participantIds.includes(c.id) ? { ...c, state: 'idle' } : c
          ),
        }));
      }
    },
    []
  );

  // Settings & Backup
  const handleSaveSettings = (settings: AISettings, companyName: string, companyMotto: string) => {
    soundEngine.playClick();
    setState((prev) => ({ ...prev, settings, companyName, companyMotto }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mohamed-ai-corp-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as OfficeState;
      if (parsed && Array.isArray(parsed.characters) && Array.isArray(parsed.furniture)) {
        setState(parsed);
        soundEngine.playHire();
      }
    } catch {
      soundEngine.playError();
    }
  };

  const handleResetCompany = () => {
    const fresh = createInitialOfficeState();
    setState((prev) => ({ ...fresh, settings: prev.settings, language: prev.language }));
    setSelectedCharacterId(null);
    soundEngine.playClick();
  };

  const desks = useMemo(
    () => state.furniture.filter((f) => f.type === 'desk' || f.type === 'exec_desk'),
    [state.furniture]
  );

  const selectedCharacter = useMemo(
    () => state.characters.find((c) => c.id === selectedCharacterId) ?? null,
    [state.characters, selectedCharacterId]
  );

  // Auth & Group Hub Handlers
  const handleLogin = async (email: string, password: string): Promise<string | null> => {
    const res = await loginUserAccount(platformDb, email, password, uiLang);
    if (!res.ok) return res.error;
    soundEngine.playHire();
    setPlatformDb(res.db);
    const comp = res.db.companies.find((c) => c.id === res.companyId);
    if (comp) {
      loadedCompanyIdRef.current = comp.id;
      setState(hydrateOfficeState(comp.officeState));
    }
    return null;
  };

  const handleRegister = async (payload: {
    name: string;
    email: string;
    password: string;
    defaultTitle: string;
    defaultRoleId: CharacterRoleId;
    avatar: CharacterAppearance;
    companyName?: string;
  }): Promise<string | null> => {
    const res = await registerUserAccount(platformDb, payload, uiLang);
    if (!res.ok) return res.error;
    soundEngine.playHire();
    setPlatformDb(res.db);
    loadedCompanyIdRef.current = res.company.id;
    setState(hydrateOfficeState(res.company.officeState));
    return null;
  };

  const handleLogout = () => {
    soundEngine.playClick();
    const nextDb: PlatformDatabase = { ...platformDb, sessionUserId: null };
    savePlatformDB(nextDb);
    setPlatformDb(nextDb);
    loadedCompanyIdRef.current = null;
    setSelectedCharacterId(null);
    setShowGroupHub(false);
  };

  const handleSwitchCompany = (companyId: string) => {
    const target = platformDb.companies.find((c) => c.id === companyId);
    if (!target) return;
    soundEngine.playClick();
    const nextDb: PlatformDatabase = { ...platformDb, activeCompanyId: companyId };
    savePlatformDB(nextDb);
    setPlatformDb(nextDb);
    loadedCompanyIdRef.current = target.id;
    setState(hydrateOfficeState(target.officeState));
    setSelectedCharacterId(null);
  };

  const handleCreateCompany = (name: string, motto: string, isPublic: boolean) => {
    if (!currentUser) return;
    soundEngine.playHire();
    const { db: nextDb, company } = createNewCompanyInDB(platformDb, currentUser, name, motto, isPublic);
    setPlatformDb(nextDb);
    loadedCompanyIdRef.current = company.id;
    setState(hydrateOfficeState(company.officeState));
    setSelectedCharacterId(null);
  };

  const handleJoinCompany = (codeOrId: string, jobTitle: string): string | null => {
    if (!currentUser) return 'Not signed in';
    const res = joinCompanyAsEmployee(platformDb, currentUser, codeOrId, jobTitle, state.language);
    if (!res.ok) return res.error;
    soundEngine.playHire();
    setPlatformDb(res.db);
    loadedCompanyIdRef.current = res.company.id;
    setState(hydrateOfficeState(res.company.officeState));
    setSelectedCharacterId(null);
    return null;
  };

  const handleHireUser = (companyId: string, emailOrId: string, jobTitle: string): string | null => {
    const res = hireUserIntoCompany(platformDb, companyId, emailOrId, jobTitle, state.language);
    if (!res.ok) return res.error;
    soundEngine.playHire();
    setPlatformDb(res.db);
    if (activeCompany?.id === companyId) {
      setState(hydrateOfficeState(res.company.officeState));
    }
    return null;
  };

  const handleRemoveMember = (companyId: string, userId: string) => {
    soundEngine.playDelete();
    const nextDb = removeMemberFromCompany(platformDb, companyId, userId);
    setPlatformDb(nextDb);
    const updatedActive = nextDb.companies.find((c) => c.id === nextDb.activeCompanyId);
    if (updatedActive) {
      loadedCompanyIdRef.current = updatedActive.id;
      setState(hydrateOfficeState(updatedActive.officeState));
    }
  };

  const handleSendGroupChat = (companyId: string, text: string) => {
    if (!currentUser) return;
    soundEngine.playClick();
    const nextDb = sendGroupChatMessage(platformDb, companyId, currentUser, text);
    setPlatformDb(nextDb);
  };

  const isDemoMode = state.settings.demoMode || !state.settings.apiKey.trim();

  if (!currentUser || !activeCompany) {
    return (
      <AuthScreen
        lang={uiLang}
        registeredUsers={platformDb.users}
        onToggleLanguage={() => setUiLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  const isCompanyOwner = activeCompany.ownerId === currentUser.id;

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top HUD Bar */}
      <TopBar
        state={state}
        toolMode={toolMode}
        currentUserName={currentUser.name}
        isCompanyOwner={isCompanyOwner}
        memberCount={activeCompany.members.length}
        onChangeMode={(m) => {
          soundEngine.playClick();
          setToolMode(m);
          if (m !== 'select') setSelectedCharacterId(null);
        }}
        onOpenGroups={() => setShowGroupHub(true)}
        onOpenNewCharacter={() => {
          setEditingCharacter(null);
          setShowCharModal(true);
        }}
        onOpenNewTask={() => {
          setTaskModalDefaults({ assigneeId: selectedCharacterId || state.characters[0]?.id });
          setShowTaskModal(true);
        }}
        onOpenMeeting={() => setShowMeetingModal(true)}
        onOpenOutputs={() => {
          setHighlightTaskId(null);
          setShowOutputsDrawer(true);
        }}
        onOpenSettings={() => setShowSettingsModal(true)}
        onToggleLanguage={() => {
          const next = state.language === 'ar' ? 'en' : 'ar';
          setUiLang(next);
          setState((prev) => ({ ...prev, language: next }));
        }}
        onToggleSound={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
        onLogout={handleLogout}
      />

      {/* Demo Banner */}
      {isDemoMode && !dismissedDemoBanner && (
        <div className="bg-gradient-to-r from-amber-500/20 via-sky-500/15 to-purple-500/20 border-b border-amber-500/30 px-4 py-1.5 flex items-center justify-between gap-3 text-xs z-20">
          <div className="flex items-center gap-2 text-amber-200 font-semibold">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{t(state.language, 'bannerDemoText')}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowSettingsModal(true)}
              className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {t(state.language, 'bannerSetupBtn')}
            </button>
            <button
              onClick={() => setDismissedDemoBanner(true)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Interactive 3D Office Stage */}
      <main className="relative flex-1 overflow-hidden">
        <OfficeViewport3D
          stateRef={stateRef}
          particlesRef={particlesRef}
          selectedCharacterId={selectedCharacterId}
          toolMode={toolMode}
          selectedFurniture={selectedFurniture}
          selectedFloor={selectedFloor}
          onSelectCharacter={(id) => {
            if (id) soundEngine.playClick();
            setSelectedCharacterId(id);
          }}
          onCommandMoveToTile={handleCommandMoveToTile}
          onCommandInteractFurniture={handleCommandInteractFurniture}
          onPlaceFurniture={handlePlaceFurniture}
          onPaintFloor={handlePaintFloor}
          onDeleteFurnitureAt={handleDeleteFurnitureAt}
        />

        {/* Build / Floor Toolbar */}
        <BuildToolbar
          lang={state.language}
          toolMode={toolMode}
          selectedFurniture={selectedFurniture}
          selectedFloor={selectedFloor}
          onSelectFurniture={setSelectedFurniture}
          onSelectFloor={setSelectedFloor}
        />

        {/* Quick Team Roster Pills (Bottom-End) */}
        {toolMode === 'select' && (
          <div className="absolute bottom-4 end-4 z-20 flex items-center gap-1.5 max-w-[60vw] overflow-x-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/70 rounded-2xl p-1.5 shadow-xl">
            {state.characters.map((ch) => {
              const isSelected = ch.id === selectedCharacterId;
              const isWorking = ch.state === 'working';
              return (
                <button
                  key={ch.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedCharacterId(isSelected ? null : ch.id);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    isSelected
                      ? 'bg-sky-500 text-slate-950 shadow'
                      : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isWorking ? 'bg-emerald-400 animate-ping' : ch.isFounder ? 'bg-amber-400' : 'bg-sky-400'
                    }`}
                  />
                  <span>{ch.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Character Inspector */}
        {selectedCharacter && toolMode === 'select' && (
          <CharacterInspector
            character={selectedCharacter}
            desks={desks}
            allCharacters={state.characters}
            tasks={state.tasks}
            lang={state.language}
            onClose={() => setSelectedCharacterId(null)}
            onAssignTask={(charId) => {
              setTaskModalDefaults({ assigneeId: charId });
              setShowTaskModal(true);
            }}
            onEdit={(ch) => {
              setEditingCharacter(ch);
              setShowCharModal(true);
            }}
            onDelete={handleDeleteCharacter}
            onSendCoffee={handleSendCoffee}
            onWalkToDesk={handleWalkToDesk}
            onChangeDesk={handleChangeDesk}
            onOpenOutput={(taskId) => {
              setHighlightTaskId(taskId);
              setShowOutputsDrawer(true);
            }}
          />
        )}
      </main>

      {/* Modals & Drawers */}
      {showGroupHub && (
        <GroupHubModal
          lang={state.language}
          db={platformDb}
          currentUser={currentUser}
          activeCompany={activeCompany}
          onClose={() => setShowGroupHub(false)}
          onSwitchCompany={handleSwitchCompany}
          onCreateCompany={handleCreateCompany}
          onJoinCompany={handleJoinCompany}
          onHireUser={handleHireUser}
          onRemoveMember={handleRemoveMember}
          onSendChat={handleSendGroupChat}
        />
      )}

      {showCharModal && (
        <CharacterCreatorModal
          lang={state.language}
          initialCharacter={editingCharacter}
          desks={desks}
          allCharacters={state.characters}
          onClose={() => {
            setShowCharModal(false);
            setEditingCharacter(null);
          }}
          onSave={handleSaveCharacter}
        />
      )}

      {showTaskModal && (
        <TaskModal
          lang={state.language}
          characters={state.characters}
          defaultAssigneeId={taskModalDefaults.assigneeId}
          prefillTitle={taskModalDefaults.title}
          prefillPrompt={taskModalDefaults.prompt}
          onClose={() => setShowTaskModal(false)}
          onSubmit={handleCreateTask}
        />
      )}

      {showMeetingModal && (
        <MeetingModal
          lang={state.language}
          characters={state.characters}
          meetings={state.meetings}
          activeMeetingId={activeMeetingId}
          onClose={() => setShowMeetingModal(false)}
          onStartMeeting={handleStartMeeting}
        />
      )}

      {showOutputsDrawer && (
        <OutputsDrawer
          lang={state.language}
          tasks={state.tasks}
          characters={state.characters}
          highlightTaskId={highlightTaskId}
          onClose={() => setShowOutputsDrawer(false)}
          onRetryTask={(taskId) => {
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((tk) =>
                tk.id === taskId ? { ...tk, status: 'queued', error: undefined } : tk
              ),
            }));
          }}
          onDeleteTask={(taskId) => {
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((tk) => tk.id !== taskId),
            }));
          }}
          onClearCompleted={() => {
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((tk) => tk.status !== 'completed'),
            }));
          }}
          onHandoffOutput={(task) => {
            const other = state.characters.find((c) => c.id !== task.assigneeId) || state.characters[0];
            setShowOutputsDrawer(false);
            setTaskModalDefaults({
              assigneeId: other?.id,
              title: `${task.title} (Follow-up)`,
              prompt:
                state.language === 'ar'
                  ? `راجع وكمّل على العمل السابق التالي:\n\n${(task.output || '').slice(0, 1800)}`
                  : `Build upon the previous work below:\n\n${(task.output || '').slice(0, 1800)}`,
            });
            setShowTaskModal(true);
          }}
        />
      )}

      {showSettingsModal && (
        <ApiSettingsModal
          state={state}
          onClose={() => setShowSettingsModal(false)}
          onSaveSettings={handleSaveSettings}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onResetCompany={handleResetCompany}
        />
      )}
    </div>
  );
}
