import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithCustomToken,
} from 'firebase/auth';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowUpDown,
  Cake,
  Calendar,
  Camera,
  Clock,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Palette,
  Play,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import FunHubTab from './components/FunHubTab';
import IdentityModal from './components/IdentityModal';
import LightboxModal from './components/LightboxModal';
import { MemberAvatar, ToastNotification } from './components/MemberAvatar';
import MembersDirectoryTab from './components/MembersDirectoryTab';
import PersonalizeModal from './components/PersonalizeModal';
import PinLockScreen from './components/PinLockScreen';
import SettingsModal from './components/SettingsModal';
import SlideshowModal from './components/SlideshowModal';
import UploadMemoryModal from './components/UploadMemoryModal';
import {
  ADMIN_MEMBER_ID,
  DEFAULT_MEMBERS,
  DEFAULT_WHEEL_FOODS,
  STORAGE_KEYS,
  formatDateVN,
  formatMonthYearVN,
  getDaysUntilBirthday,
  getMemoryReactionTotal,
  getThemePreset,
} from './data/members';
import { getOptimizedImageUrl } from './services/cloudinary';
import {
  appId,
  auth,
  db,
  envAdminPassword,
  envGroupPin,
  isFirebaseEnabled,
} from './services/firebase';
import { sha256Hex } from './utils/image';
import {
  isSoundEnabled,
  playCommentSound,
  playLikeSound,
  playPopSound,
  playSuccessSound,
  setSoundEnabledPref,
} from './utils/sound';

function readLocalJson(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [isLoadingData, setIsLoadingData] = useState(isFirebaseEnabled);

  const [memories, setMemories] = useState(() =>
    isFirebaseEnabled ? [] : readLocalJson(STORAGE_KEYS.MEMORIES, [])
  );
  const [memberOverrides, setMemberOverrides] = useState(() =>
    isFirebaseEnabled ? {} : readLocalJson(STORAGE_KEYS.MEMBERS, {})
  );
  const [plans, setPlans] = useState(() =>
    isFirebaseEnabled ? [] : readLocalJson(STORAGE_KEYS.PLANS, [])
  );
  const [wheelFoods, setWheelFoods] = useState(() =>
    readLocalJson(STORAGE_KEYS.WHEEL_FOODS, DEFAULT_WHEEL_FOODS)
  );
  const [rememberIdentity, setRememberIdentity] = useState(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEYS.CURRENT_MEMBER));
    } catch {
      return false;
    }
  });
  const [currentMemberName, setCurrentMemberName] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEYS.SESSION_MEMBER) || '';
    } catch {
      return '';
    }
  });
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [hasPromptedStartup, setHasPromptedStartup] = useState(false);
  const [pendingMemberToUnlock, setPendingMemberToUnlock] = useState(null);

  const [envPinHash, setEnvPinHash] = useState('');
  const [envAdminHash, setEnvAdminHash] = useState('');
  const [isEnvHashesReady, setIsEnvHashesReady] = useState(!envGroupPin && !envAdminPassword);
  const [customPinHash, setCustomPinHash] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.PIN_HASH) || '';
    } catch {
      return '';
    }
  });
  const [unlockedPinHash, setUnlockedPinHash] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.PIN_UNLOCKED) || '';
    } catch {
      return '';
    }
  });

  const [activeTab, setActiveTab] = useState('gallery'); // 'gallery' | 'fun' | 'members'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'timeline'
  const [selectedMember, setSelectedMember] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [activeMemoryId, setActiveMemoryId] = useState(null);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [isIdentityOpen, setIsIdentityOpen] = useState(false);
  const [isPersonalizeOpen, setIsPersonalizeOpen] = useState(false);
  const [personalizeTab, setPersonalizeTab] = useState('profile');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const openPersonalize = (tab = 'profile') => {
    setPersonalizeTab(tab);
    setIsPersonalizeOpen(true);
  };

  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    const tasks = [];
    if (!envGroupPin) {
      setEnvPinHash('');
    } else {
      tasks.push(sha256Hex(envGroupPin).then(setEnvPinHash));
    }

    if (!envAdminPassword) {
      setEnvAdminHash('');
    } else {
      tasks.push(sha256Hex(envAdminPassword).then(setEnvAdminHash));
    }

    if (tasks.length === 0) {
      setIsEnvHashesReady(true);
    } else {
      Promise.all(tasks).finally(() => setIsEnvHashesReady(true));
    }
  }, []);

  // Tự động lưu chế độ Local nếu chưa gắn Firebase .env
  useEffect(() => {
    if (isFirebaseEnabled) return;
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(memories));
    } catch {
      // ignore quota warnings
    }
  }, [memories]);

  useEffect(() => {
    if (isFirebaseEnabled) return;
    try {
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(memberOverrides));
    } catch {
      // ignore quota warnings
    }
  }, [memberOverrides]);

  useEffect(() => {
    if (isFirebaseEnabled) return;
    try {
      localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(plans));
    } catch {
      // ignore quota warnings
    }
  }, [plans]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WHEEL_FOODS, JSON.stringify(wheelFoods));
    } catch {
      // ignore
    }
  }, [wheelFoods]);

  // Xác thực Firebase
  useEffect(() => {
    if (!auth) {
      setIsLoadingData(false);
      return undefined;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Lỗi đăng nhập ẩn danh:', error);
        setIsLoadingData(false);
        showToast('Không kết nối được Firebase Auth (kiểm tra đã bật Anonymous Auth chưa).', 'error');
      }
    };

    initAuth();
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribeAuth();
  }, []);

  // Lắng nghe dữ liệu realtime từ Firestore
  useEffect(() => {
    if (!user || !db) return undefined;

    const memoriesCol = collection(db, 'artifacts', appId, 'public', 'data', 'to2_memories');
    const membersCol = collection(db, 'artifacts', appId, 'public', 'data', 'to2_members');
    const plansCol = collection(db, 'artifacts', appId, 'public', 'data', 'to2_plans');
    const accessDoc = doc(db, 'artifacts', appId, 'public', 'data', 'to2_settings', 'access');

    const unsubMemories = onSnapshot(
      memoriesCol,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setMemories(list);
        setIsLoadingData(false);
      },
      (error) => {
        console.error('Lỗi tải danh sách ảnh:', error);
        setIsLoadingData(false);
        showToast('Không thể đồng bộ dữ liệu ảnh lúc này.', 'error');
      }
    );

    const unsubMembers = onSnapshot(
      membersCol,
      (snapshot) => {
        const overrides = {};
        snapshot.docs.forEach((docSnap) => {
          overrides[docSnap.id] = docSnap.data();
        });
        setMemberOverrides(overrides);
      },
      (error) => {
        console.error('Lỗi tải hồ sơ thành viên:', error);
      }
    );

    const unsubPlans = onSnapshot(
      plansCol,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setPlans(list);
      },
      () => {
        // optional collection
      }
    );

    const unsubAccess = onSnapshot(
      accessDoc,
      (docSnap) => {
        if (docSnap.exists()) {
          setCustomPinHash(docSnap.data()?.pinHash || '');
        }
      },
      () => {
        // optional doc
      }
    );

    return () => {
      unsubMemories();
      unsubMembers();
      unsubPlans();
      unsubAccess();
    };
  }, [user, showToast]);

  const members = useMemo(() => {
    return DEFAULT_MEMBERS.map((base) => {
      const merged = {
        ...base,
        ...(memberOverrides[base.id] || {}),
      };
      if (base.id === ADMIN_MEMBER_ID && !merged.passwordHash && envAdminHash) {
        merged.passwordHash = envAdminHash;
      }
      return merged;
    });
  }, [memberOverrides, envAdminHash]);

  const membersMap = useMemo(() => {
    const map = {};
    members.forEach((m) => {
      map[m.name] = m;
    });
    return map;
  }, [members]);

  const activeIdentity = currentMemberName && membersMap[currentMemberName] ? membersMap[currentMemberName] : null;
  const activeTheme = getThemePreset(activeIdentity?.themeId);
  const pendingPasswordRequestsCount = useMemo(
    () => members.filter((m) => Boolean(m.pendingAction)).length,
    [members]
  );
  const unvotedPlansCount = useMemo(() => {
    if (!activeIdentity) return 0;
    return plans.filter((p) => !p.votes?.[activeIdentity.name]).length;
  }, [plans, activeIdentity]);

  const memberStats = useMemo(() => {
    const stats = {};
    members.forEach((m) => {
      stats[m.name] = { photos: 0, likes: 0 };
    });
    memories.forEach((item) => {
      const total = getMemoryReactionTotal(item);
      const tagged = Array.isArray(item.members) ? item.members : [];
      tagged.forEach((name) => {
        if (stats[name]) {
          stats[name].photos += 1;
          stats[name].likes += total;
        }
      });
    });
    return stats;
  }, [members, memories]);

  const totalInteractions = useMemo(
    () => memories.reduce((sum, m) => sum + getMemoryReactionTotal(m), 0),
    [memories]
  );

  const upcomingBirthdays = useMemo(() => {
    return members
      .map((m) => ({ member: m, daysLeft: getDaysUntilBirthday(m.birthday) }))
      .filter((item) => item.daysLeft !== null && item.daysLeft <= 7)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [members]);

  const onThisDayMemory = useMemo(() => {
    if (memories.length === 0) return null;
    const now = new Date();
    const curYear = now.getFullYear();
    const mmdd = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return (
      memories.find((m) => {
        if (!m.date || m.date.length < 10) return false;
        const year = Number(m.date.slice(0, 4));
        return year < curYear && m.date.slice(5, 10) === mmdd;
      }) || null
    );
  }, [memories]);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = memories.filter((item) => {
      const matchesMember =
        selectedMember === 'Tất cả' ||
        (Array.isArray(item.members) && item.members.includes(selectedMember));

      if (!matchesMember) return false;

      if (!q) return true;
      const inCaption = (item.caption || '').toLowerCase().includes(q);
      const inLocation = (item.location || '').toLowerCase().includes(q);
      const inMembers = (item.members || []).some((m) => m.toLowerCase().includes(q));
      const inUploader = (item.uploadedBy || '').toLowerCase().includes(q);
      return inCaption || inLocation || inMembers || inUploader;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'likes') {
        const diff = getMemoryReactionTotal(b) - getMemoryReactionTotal(a);
        if (diff !== 0) return diff;
        return (b.createdAt || 0) - (a.createdAt || 0);
      }
      if (sortBy === 'oldest') {
        const dateCompare = (a.date || '').localeCompare(b.date || '');
        if (dateCompare !== 0) return dateCompare;
        return (a.createdAt || 0) - (b.createdAt || 0);
      }
      const dateCompare = (b.date || '').localeCompare(a.date || '');
      if (dateCompare !== 0) return dateCompare;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [memories, selectedMember, searchQuery, sortBy]);

  const timelineGroups = useMemo(() => {
    const groups = [];
    const seen = new Map();
    filteredMemories.forEach((item) => {
      const label = formatMonthYearVN(item.date);
      if (!seen.has(label)) {
        const group = { label, items: [] };
        seen.set(label, group);
        groups.push(group);
      }
      seen.get(label).items.push(item);
    });
    return groups;
  }, [filteredMemories]);

  const activeMemoryIndex = useMemo(() => {
    if (!activeMemoryId) return -1;
    return filteredMemories.findIndex((m) => m.id === activeMemoryId);
  }, [filteredMemories, activeMemoryId]);

  const activeMemory =
    activeMemoryIndex >= 0 ? filteredMemories[activeMemoryIndex] : null;

  // Chọn danh tính người dùng
  const handleSelectIdentity = (name) => {
    setCurrentMemberName(name);
    setPendingMemberToUnlock(null);
    try {
      sessionStorage.setItem(STORAGE_KEYS.SESSION_MEMBER, name);
      if (rememberIdentity) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_MEMBER, name);
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_MEMBER);
      }
    } catch {
      // ignore
    }
    showToast(`Chào mừng ${name}!`);
  };

  const handleToggleRememberIdentity = (checked) => {
    setRememberIdentity(checked);
    try {
      if (checked && currentMemberName) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_MEMBER, currentMemberName);
      } else if (!checked) {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_MEMBER);
      }
    } catch {
      // ignore
    }
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabledPref(next);
    if (next) {
      playPopSound();
      showToast('Đã bật âm thanh hiệu ứng!');
    } else {
      showToast('Đã tắt âm thanh.');
    }
  };

  const handleSwitchFromDirectory = (member) => {
    if (member.passwordHash && member.name !== currentMemberName) {
      setPendingMemberToUnlock(member);
      setIsIdentityOpen(true);
      return;
    }
    playSuccessSound();
    handleSelectIdentity(member.name);
  };

  // CRUD Ảnh kỷ niệm
  const handleUploadBatch = async (payloads) => {
    if (!isFirebaseEnabled) {
      const now = Date.now();
      const newItems = payloads.map((payload, idx) => ({
        id: `${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
        likes: 0,
        reactions: {},
        comments: [],
        createdAt: now + idx,
      }));
      setMemories((prev) => [...newItems, ...prev]);
      showToast(
        newItems.length > 1
          ? `Đã lưu ${newItems.length} ảnh kỷ niệm (chế độ trên máy)!`
          : 'Đã lưu ảnh kỷ niệm (chế độ trên máy)!'
      );
      return;
    }

    if (!user || !db) {
      showToast('Đang kết nối máy chủ, vui lòng thử lại sau giây lát!', 'error');
      return;
    }

    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'to2_memories');
    const now = Date.now();
    await Promise.all(
      payloads.map((payload, idx) =>
        addDoc(colRef, {
          ...payload,
          likes: 0,
          reactions: {},
          comments: [],
          createdAt: now + idx,
          authorUid: user.uid,
        })
      )
    );
    showToast(
      payloads.length > 1
        ? `Đã lưu ${payloads.length} ảnh kỷ niệm mới của Măm Măm!`
        : 'Đã lưu ảnh kỷ niệm mới của Măm Măm!'
    );
    playSuccessSound();
  };

  const handleReactMemory = async (memoryId, reactionKey = 'heart') => {
    const target = memories.find((m) => m.id === memoryId);
    const reactor = activeIdentity?.name || '';
    const prevUsers = target?.reactionsByUser?.[reactionKey] || [];
    const hasReacted = Boolean(reactor && prevUsers.includes(reactor));

    const nextUsers = reactor
      ? hasReacted
        ? prevUsers.filter((u) => u !== reactor)
        : [...prevUsers, reactor]
      : prevUsers;
    const delta = hasReacted ? -1 : 1;

    if (!hasReacted) {
      playLikeSound();
    } else {
      playPopSound();
    }

    if (!isFirebaseEnabled) {
      setMemories((prev) =>
        prev.map((m) => {
          if (m.id !== memoryId) return m;
          const nextByUser = { ...(m.reactionsByUser || {}), [reactionKey]: nextUsers };
          if (reactionKey === 'heart') {
            return {
              ...m,
              likes: Math.max(0, (m.likes || 0) + delta),
              reactionsByUser: nextByUser,
            };
          }
          const prevReactions = m.reactions || {};
          return {
            ...m,
            reactions: {
              ...prevReactions,
              [reactionKey]: Math.max(0, (prevReactions[reactionKey] || 0) + delta),
            },
            reactionsByUser: nextByUser,
          };
        })
      );
      return;
    }

    if (!user || !db) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_memories', memoryId);
      const nextByUser = { ...(target?.reactionsByUser || {}), [reactionKey]: nextUsers };
      if (reactionKey === 'heart') {
        const nextLikes = Math.max(0, (target?.likes || 0) + delta);
        await updateDoc(docRef, {
          likes: nextLikes,
          reactionsByUser: nextByUser,
        });
      } else {
        const nextCount = Math.max(0, (target?.reactions?.[reactionKey] || 0) + delta);
        await updateDoc(docRef, {
          [`reactions.${reactionKey}`]: nextCount,
          reactionsByUser: nextByUser,
        });
      }
    } catch (err) {
      console.error('Lỗi thả cảm xúc:', err);
      showToast('Không thể thả cảm xúc lúc này.', 'error');
    }
  };

  const handleAddComment = async (memoryId, commentObj) => {
    playCommentSound();
    if (!isFirebaseEnabled) {
      setMemories((prev) =>
        prev.map((m) =>
          m.id === memoryId
            ? { ...m, comments: [...(m.comments || []), commentObj] }
            : m
        )
      );
      return;
    }
    if (!user || !db) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_memories', memoryId);
      await updateDoc(docRef, {
        comments: arrayUnion(commentObj),
      });
    } catch (err) {
      console.error('Lỗi gửi bình luận:', err);
      showToast('Không thể gửi bình luận.', 'error');
    }
  };

  const handleDeleteComment = async (memoryId, commentId) => {
    if (!isFirebaseEnabled) {
      setMemories((prev) =>
        prev.map((m) =>
          m.id === memoryId
            ? { ...m, comments: (m.comments || []).filter((c) => c.id !== commentId) }
            : m
        )
      );
      showToast('Đã xóa bình luận.');
      return;
    }
    if (!user || !db) return;
    const target = memories.find((m) => m.id === memoryId);
    if (!target) return;
    try {
      const updatedComments = (target.comments || []).filter((c) => c.id !== commentId);
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_memories', memoryId);
      await updateDoc(docRef, { comments: updatedComments });
      showToast('Đã xóa bình luận.');
    } catch {
      showToast('Không thể xóa bình luận.', 'error');
    }
  };

  const handleUpdateMemory = async (memoryId, updates) => {
    if (!isFirebaseEnabled) {
      setMemories((prev) =>
        prev.map((m) => (m.id === memoryId ? { ...m, ...updates } : m))
      );
      showToast('Đã cập nhật thông tin ảnh kỷ niệm!');
      return;
    }
    if (!user || !db) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_memories', memoryId);
      await updateDoc(docRef, updates);
      showToast('Đã cập nhật thông tin ảnh kỷ niệm!');
    } catch {
      showToast('Lỗi khi cập nhật thông tin.', 'error');
    }
  };

  const handleDeleteMemory = async (memoryId) => {
    if (!isFirebaseEnabled) {
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      showToast('Đã xóa ảnh kỷ niệm.');
      return;
    }
    if (!user || !db) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_memories', memoryId);
      await deleteDoc(docRef);
      showToast('Đã xóa ảnh kỷ niệm.');
    } catch {
      showToast('Không thể xóa ảnh này.', 'error');
    }
  };

  const handleSaveMemberProfile = async (memberId, data) => {
    if (!isFirebaseEnabled) {
      setMemberOverrides((prev) => ({
        ...prev,
        [memberId]: { ...(prev[memberId] || {}), ...data, updatedAt: Date.now() },
      }));
      showToast('Đã cập nhật hồ sơ thành viên!');
      return;
    }
    if (!user || !db) {
      showToast('Chưa kết nối được máy chủ Firebase, vui lòng thử lại.', 'error');
      return;
    }
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_members', memberId);
      await setDoc(docRef, { ...data, updatedAt: Date.now() }, { merge: true });
      showToast('Đã cập nhật hồ sơ thành viên!');
    } catch (err) {
      console.error('Lỗi lưu hồ sơ:', err);
      showToast('Không thể lưu hồ sơ lúc này.', 'error');
    }
  };

  // CRUD Kèo tụ tập
  const handleCreatePlan = async (payload) => {
    const newPlan = {
      ...payload,
      votes: { [payload.createdBy]: 'going' },
      createdAt: Date.now(),
    };
    if (!isFirebaseEnabled) {
      const localItem = {
        id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...newPlan,
      };
      setPlans((prev) => [localItem, ...prev]);
      showToast('Đã tạo kèo mới cho Măm Măm!');
      return;
    }
    if (!user || !db) return;
    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'to2_plans');
    await addDoc(colRef, newPlan);
    showToast('Đã tạo kèo mới cho Măm Măm!');
  };

  const handleVotePlan = async (planId, memberName, status) => {
    const target = plans.find((p) => p.id === planId);
    const nextVotes = { ...(target?.votes || {}) };
    if (nextVotes[memberName] === status) {
      delete nextVotes[memberName];
    } else {
      nextVotes[memberName] = status;
    }

    if (!isFirebaseEnabled) {
      setPlans((prev) =>
        prev.map((p) => (p.id === planId ? { ...p, votes: nextVotes } : p))
      );
      return;
    }
    if (!user || !db) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_plans', planId);
      await updateDoc(docRef, { votes: nextVotes });
    } catch {
      showToast('Không thể cập nhật bình chọn.', 'error');
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!isFirebaseEnabled) {
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      showToast('Đã xóa kèo.');
      return;
    }
    if (!user || !db) return;
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'to2_plans', planId);
      await deleteDoc(docRef);
      showToast('Đã xóa kèo.');
    } catch {
      showToast('Không thể xóa kèo này.', 'error');
    }
  };

  // Bảo mật PIN & Sao lưu
  const handleSavePinHash = async (nextHash) => {
    if (!isFirebaseEnabled) {
      setCustomPinHash(nextHash);
      try {
        if (nextHash) {
          localStorage.setItem(STORAGE_KEYS.PIN_HASH, nextHash);
          localStorage.setItem(STORAGE_KEYS.PIN_UNLOCKED, nextHash);
          setUnlockedPinHash(nextHash);
        } else {
          localStorage.removeItem(STORAGE_KEYS.PIN_HASH);
          localStorage.removeItem(STORAGE_KEYS.PIN_UNLOCKED);
          setUnlockedPinHash('');
        }
      } catch {
        // ignore
      }
      return;
    }
    if (!user || !db) {
      showToast('Chưa kết nối được máy chủ Firebase, vui lòng thử lại.', 'error');
      return;
    }
    const accessDoc = doc(db, 'artifacts', appId, 'public', 'data', 'to2_settings', 'access');
    await setDoc(accessDoc, { pinHash: nextHash, updatedAt: Date.now() }, { merge: true });
    try {
      if (nextHash) {
        localStorage.setItem(STORAGE_KEYS.PIN_UNLOCKED, nextHash);
        setUnlockedPinHash(nextHash);
      } else {
        localStorage.removeItem(STORAGE_KEYS.PIN_UNLOCKED);
        setUnlockedPinHash('');
      }
    } catch {
      // ignore
    }
  };

  const handleExportBackup = () => {
    const data = {
      app: 'mam-mam-ky-niem',
      exportedAt: new Date().toISOString(),
      memories,
      memberOverrides,
      plans,
      wheelFoods,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MamMam-Backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Đã tải file sao lưu album về máy!');
  };

  const handleImportBackup = async (data) => {
    if (!data || !Array.isArray(data.memories)) {
      showToast('File sao lưu không có dữ liệu ảnh hợp lệ.', 'error');
      return;
    }

    if (!isFirebaseEnabled) {
      setMemories(data.memories);
      if (data.memberOverrides && typeof data.memberOverrides === 'object') {
        setMemberOverrides(data.memberOverrides);
      }
      if (Array.isArray(data.plans)) {
        setPlans(data.plans);
      }
      if (Array.isArray(data.wheelFoods) && data.wheelFoods.length > 0) {
        setWheelFoods(data.wheelFoods);
      }
      showToast(`Đã khôi phục ${data.memories.length} ảnh kỷ niệm!`);
      setIsSettingsOpen(false);
      return;
    }

    if (!user || !db) return;
    const memCol = collection(db, 'artifacts', appId, 'public', 'data', 'to2_memories');
    const memberCol = collection(db, 'artifacts', appId, 'public', 'data', 'to2_members');
    const planCol = collection(db, 'artifacts', appId, 'public', 'data', 'to2_plans');

    const tasks = data.memories.map((item) => {
      const { id, ...rest } = item;
      return id ? setDoc(doc(memCol, String(id)), rest, { merge: true }) : addDoc(memCol, rest);
    });

    if (data.memberOverrides && typeof data.memberOverrides === 'object') {
      Object.entries(data.memberOverrides).forEach(([memberId, profile]) => {
        if (profile && typeof profile === 'object') {
          tasks.push(setDoc(doc(memberCol, memberId), profile, { merge: true }));
        }
      });
    }

    if (Array.isArray(data.plans)) {
      data.plans.forEach((plan) => {
        const { id, ...rest } = plan;
        tasks.push(id ? setDoc(doc(planCol, String(id)), rest, { merge: true }) : addDoc(planCol, rest));
      });
    }

    await Promise.all(tasks);
    showToast(`Đã đồng bộ ${data.memories.length} ảnh vào kho chung!`);
    setIsSettingsOpen(false);
  };

  const handleViewMemberPhotos = (memberName) => {
    setSelectedMember(memberName);
    setActiveTab('gallery');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activePinHash = envPinHash || customPinHash;
  const isLocked = Boolean(activePinHash && unlockedPinHash !== activePinHash);

  // Hỏi "Bạn là ai?" khi mới vào trang web (sau khi mở PIN nếu có)
  useEffect(() => {
    if (isLocked || isLoadingData || !isEnvHashesReady || hasPromptedStartup) return;
    setHasPromptedStartup(true);

    if (currentMemberName && membersMap[currentMemberName]) return;

    let rememberedName = '';
    try {
      rememberedName = localStorage.getItem(STORAGE_KEYS.CURRENT_MEMBER) || '';
    } catch {
      // ignore
    }

    const rememberedMember = rememberedName ? membersMap[rememberedName] : null;
    if (rememberedMember && !rememberedMember.passwordHash) {
      setCurrentMemberName(rememberedMember.name);
      try {
        sessionStorage.setItem(STORAGE_KEYS.SESSION_MEMBER, rememberedMember.name);
      } catch {
        // ignore
      }
      return;
    }

    if (rememberedMember && rememberedMember.passwordHash) {
      setPendingMemberToUnlock(rememberedMember);
    }
    setIsIdentityOpen(true);
  }, [isLocked, isLoadingData, hasPromptedStartup, currentMemberName, membersMap]);

  if (isLocked) {
    return (
      <PinLockScreen
        expectedHash={activePinHash}
        onUnlock={() => {
          setUnlockedPinHash(activePinHash);
          try {
            localStorage.setItem(STORAGE_KEYS.PIN_UNLOCKED, activePinHash);
          } catch {
            // ignore
          }
        }}
      />
    );
  }

  const renderMemoryCard = (item) => {
    const tagged = Array.isArray(item.members) ? item.members : [];
    const commentCount = Array.isArray(item.comments) ? item.comments.length : 0;
    const totalReactions = getMemoryReactionTotal(item);

    return (
      <article
        key={item.id}
        className="group rounded-3xl bg-slate-900/80 border border-slate-800/90 hover:border-indigo-500/50 overflow-hidden shadow-lg hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
      >
        <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden">
          <button
            type="button"
            onClick={() => setActiveMemoryId(item.id)}
            className="no-min-target w-full h-full block text-left"
            aria-label={`Xem chi tiết ảnh ${item.caption || formatDateVN(item.date)}`}
          >
            <img
              src={getOptimizedImageUrl(item.imageUrl, 720)}
              alt={item.caption || 'Kỷ niệm Măm Măm'}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/20 opacity-80 group-hover:opacity-90 transition-opacity" />
          </button>

          <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-indigo-400" aria-hidden="true" />
            {formatDateVN(item.date)}
          </div>

          <button
            type="button"
            onClick={() => handleReactMemory(item.id, 'heart')}
            className="no-min-target absolute top-2.5 right-2.5 flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-950/80 hover:bg-rose-500/90 backdrop-blur-md border border-white/15 text-xs font-bold text-white active:scale-90 transition-all"
            title="Thả tim cho ảnh này"
            aria-label={`Thả tim ảnh (${totalReactions} tương tác)`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                totalReactions > 0 ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
              }`}
              aria-hidden="true"
            />
            <span>{totalReactions}</span>
          </button>

          {item.location && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-500/25 backdrop-blur-md border border-pink-400/30 text-[11px] font-semibold text-pink-100 truncate max-w-full">
                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.location}</span>
              </span>
            </div>
          )}
        </div>

        <div
          onClick={() => setActiveMemoryId(item.id)}
          className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-3 cursor-pointer"
        >
          <p className="text-sm font-medium text-slate-200 line-clamp-2 leading-relaxed">
            {item.caption || (
              <span className="text-slate-500 italic">Kỷ niệm cùng Măm Măm ✨</span>
            )}
          </p>

          <div className="space-y-2.5">
            {tagged.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tagged.slice(0, 4).map((name) => {
                  const mInfo = membersMap[name];
                  return (
                    <span
                      key={name}
                      className={`inline-flex items-center gap-1 pl-1.5 pr-2 py-0.5 rounded-full border text-[11px] font-medium ${
                        mInfo?.badgeBg || 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: mInfo?.color || '#818cf8' }}
                      />
                      {name}
                    </span>
                  );
                })}
                {tagged.length > 4 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] font-semibold">
                    +{tagged.length - 4}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
              <span className="truncate">
                {item.uploadedBy ? `Bởi ${item.uploadedBy}` : 'Album Măm Măm'}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400 shrink-0">
                <MessageCircle className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
                {commentCount}
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const getGreetingPrefix = () => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Chào buổi sáng';
    if (hour < 14) return 'Chào buổi trưa';
    if (hour < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 relative selection:bg-indigo-500/40 selection:text-white flex flex-col">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className={`absolute -top-40 -left-32 w-[420px] h-[420px] rounded-full ${activeTheme.glowTop} blur-[120px] transition-colors duration-500`} />
        <div className={`absolute top-1/3 -right-32 w-[380px] h-[380px] rounded-full ${activeTheme.glowMid} blur-[120px] transition-colors duration-500`} />
        <div className="absolute -bottom-40 left-1/3 w-[400px] h-[400px] rounded-full bg-violet-600/10 blur-[120px]" />
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('gallery');
              setSelectedMember('Tất cả');
            }}
            className="flex items-center gap-2.5 text-left min-w-0 group"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-[2px] shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform shrink-0">
              <div className="w-full h-full rounded-[14px] bg-slate-950/30 flex items-center justify-center">
                <Camera className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-indigo-200 to-pink-200 bg-clip-text text-transparent truncate">
                Măm Măm - Kỷ Niệm
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 flex items-center gap-1.5">
                <span>{members.length} thành viên</span>
                <span aria-hidden="true">•</span>
                <span>{memories.length} ảnh</span>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-0.5 text-rose-400">
                  <Heart className="w-3 h-3 fill-rose-500" aria-hidden="true" />
                  {totalInteractions}
                </span>
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center p-1 rounded-2xl bg-slate-900 border border-slate-800"
          >
            <button
              type="button"
              onClick={() => setActiveTab('gallery')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'gallery'
                  ? 'bg-gradient-to-r from-indigo-500/25 to-purple-500/25 text-white border border-indigo-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              Kho Kỷ Niệm
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('fun')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'fun'
                  ? 'bg-gradient-to-r from-amber-500/25 to-pink-500/25 text-white border border-amber-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Utensils className="w-4 h-4 text-amber-400" aria-hidden="true" />
              Góc Măm Măm
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('members')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'members'
                  ? 'bg-gradient-to-r from-pink-500/25 to-rose-500/25 text-white border border-pink-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-4 h-4 text-pink-400" aria-hidden="true" />
              Thành viên
            </button>
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsIdentityOpen(true)}
              title="Chọn hoặc đổi thành viên"
              className="relative flex items-center gap-1.5 pl-1.5 pr-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 transition-colors max-w-[125px] sm:max-w-[160px]"
            >
              {activeIdentity ? (
                <>
                  <MemberAvatar member={activeIdentity} size="xs" />
                  <span className="truncate">{activeIdentity.name}</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">Bạn là ai?</span>
                </>
              )}
              {activeIdentity?.id === ADMIN_MEMBER_ID && pendingPasswordRequestsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {pendingPasswordRequestsCount}
                </span>
              )}
            </button>

            {activeIdentity && (
              <button
                type="button"
                onClick={() => openPersonalize('profile')}
                aria-label="Cá nhân hóa trang của bạn"
                title="Cá nhân hóa & Mật khẩu"
                className="relative p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-pink-300 hover:text-pink-200 transition-colors flex items-center justify-center"
              >
                <Palette className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
              title={soundOn ? 'Âm thanh: Đang bật' : 'Âm thanh: Đang tắt'}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white transition-colors flex items-center justify-center"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Chia sẻ link, bảo mật và sao lưu"
              title="Chia sẻ link, QR, mã PIN & Sao lưu"
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white transition-colors flex items-center justify-center"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </button>

            {memories.length > 0 && (
              <button
                type="button"
                onClick={() => setIsSlideshowOpen(true)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-xs sm:text-sm font-semibold transition-all"
                title="Trình chiếu xem lại kỷ niệm"
              >
                <Play className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
                <span>Xem lại</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className={`hidden md:flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r ${activeTheme.buttonGradient} text-white text-sm font-bold shadow-lg shadow-indigo-500/25 active:scale-95 transition-all`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Thêm ảnh</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8 pb-28 md:pb-10 space-y-5">
        {!isFirebaseEnabled && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs sm:text-sm text-amber-200 flex items-center justify-between gap-3 flex-wrap">
            <span>
              Đang chạy chế độ lưu trên trình duyệt (<code className="text-amber-100">localStorage</code>) do chưa gắn Firebase <code className="text-amber-100">.env</code>.
            </span>
          </div>
        )}

        {activeIdentity && (
          <section
            className={`rounded-3xl bg-slate-900/75 backdrop-blur-md border ${activeTheme.borderAccent} px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <MemberAvatar member={activeIdentity} size="md" showRing />
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-white truncate">
                  {getGreetingPrefix()}, {activeIdentity.name}!
                </p>
                <p className="text-xs text-slate-300 truncate">
                  {activeIdentity.mood
                    ? `${activeIdentity.mood} • ${activeIdentity.nickname}`
                    : activeIdentity.nickname}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => openPersonalize('profile')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
              >
                <Palette className="w-3.5 h-3.5 text-pink-300" aria-hidden="true" />
                <span>Cá nhân hóa</span>
              </button>

              <button
                type="button"
                onClick={() => openPersonalize('password')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs font-semibold text-amber-200 transition-colors"
              >
                <span>{activeIdentity.passwordHash ? '🔒 Đổi / Gỡ MK' : '🔒 Đặt mật khẩu'}</span>
              </button>

              {activeIdentity.id === ADMIN_MEMBER_ID && (
                <button
                  type="button"
                  onClick={() => openPersonalize('admin')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-bold text-emerald-200 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Duyệt MK</span>
                  {pendingPasswordRequestsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-[10px] font-bold text-white">
                      {pendingPasswordRequestsCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleViewMemberPhotos(activeIdentity.name)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
                <span>Ảnh của tôi ({memberStats[activeIdentity.name]?.photos || 0})</span>
              </button>

              {unvotedPlansCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playPopSound();
                    setActiveTab('fun');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 transition-colors"
                >
                  <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{unvotedPlansCount} kèo chưa chốt</span>
                </button>
              )}
            </div>
          </section>
        )}

        {activeTab === 'gallery' && (
          <>
            {(upcomingBirthdays.length > 0 || onThisDayMemory) && (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {upcomingBirthdays.length > 0 && (
                  <div className="rounded-2xl bg-gradient-to-r from-pink-500/15 to-amber-500/15 border border-pink-500/30 px-4 py-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center shrink-0">
                      <Cake className="w-5 h-5 text-pink-300" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-pink-200">Sinh nhật sắp tới</p>
                      <p className="text-xs text-slate-300 truncate">
                        {upcomingBirthdays
                          .map((b) =>
                            b.daysLeft === 0
                              ? `Hôm nay sinh nhật ${b.member.name}! 🎉`
                              : `${b.member.name} (còn ${b.daysLeft} ngày)`
                          )
                          .join(' • ')}
                      </p>
                    </div>
                  </div>
                )}

                {onThisDayMemory && (
                  <button
                    type="button"
                    onClick={() => setActiveMemoryId(onThisDayMemory.id)}
                    className="rounded-2xl bg-gradient-to-r from-indigo-500/15 to-purple-500/15 border border-indigo-500/30 px-4 py-3 flex items-center gap-3 text-left hover:border-indigo-400/60 transition-colors"
                  >
                    <img
                      src={getOptimizedImageUrl(onThisDayMemory.imageUrl, 160)}
                      alt="Kỷ niệm ngày này năm xưa"
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-indigo-200 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        Ngày này năm xưa ({formatDateVN(onThisDayMemory.date)})
                      </p>
                      <p className="text-xs text-slate-300 truncate">
                        {onThisDayMemory.caption || 'Nhấn để xem lại khoảnh khắc cũ của nhóm ✨'}
                      </p>
                    </div>
                  </button>
                )}
              </section>
            )}

            {/* Lọc thành viên */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-400" aria-hidden="true" />
                  Lọc theo thành viên Măm Măm
                </h2>
                {selectedMember !== 'Tất cả' && (
                  <button
                    type="button"
                    onClick={() => setSelectedMember('Tất cả')}
                    className="no-min-target text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Hiện tất cả ảnh
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedMember('Tất cả')}
                  className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs sm:text-sm font-semibold transition-all ${
                    selectedMember === 'Tất cả'
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 border-indigo-400/60 text-white shadow-lg shadow-indigo-500/20'
                      : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Tất cả</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      selectedMember === 'Tất cả'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {memories.length}
                  </span>
                </button>

                {members.map((m) => {
                  const isActive = selectedMember === m.name;
                  const count = memberStats[m.name]?.photos || 0;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMember(isActive ? 'Tất cả' : m.name)}
                      className={`shrink-0 flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-2xl border text-xs sm:text-sm font-semibold transition-all ${
                        isActive
                          ? 'bg-slate-800/95 border-indigo-400 text-white shadow-lg shadow-indigo-500/15'
                          : 'bg-slate-900/80 border-slate-800/90 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                      }`}
                    >
                      <MemberAvatar member={m} size="sm" showRing={isActive} />
                      <span>{m.name}</span>
                      <span
                        className="text-[11px] px-1.5 py-0.5 rounded-full font-bold"
                        style={{
                          backgroundColor: isActive ? `${m.color}33` : 'rgba(30,41,59,0.9)',
                          color: isActive ? '#ffffff' : '#94a3b8',
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Thanh tìm kiếm & chế độ hiển thị */}
            <section className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between bg-slate-900/60 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl border border-slate-800/80">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mô tả, địa điểm, sự kiện..."
                  aria-label="Tìm kiếm ảnh kỷ niệm"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-indigo-500 text-base sm:text-sm text-white placeholder-slate-500 outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="no-min-target absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 flex-wrap">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-400">
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sắp xếp ảnh"
                    className="bg-transparent text-slate-200 font-semibold outline-none cursor-pointer text-base sm:text-xs"
                  >
                    <option value="newest" className="bg-slate-900">Mới nhất</option>
                    <option value="oldest" className="bg-slate-900">Cũ nhất</option>
                    <option value="likes" className="bg-slate-900">Nhiều tương tác</option>
                  </select>
                </div>

                <div className="flex p-1 rounded-xl bg-slate-950/90 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`no-min-target flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-indigo-500/25 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title="Xem dạng lưới"
                    aria-label="Xem dạng lưới"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Lưới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('timeline')}
                    className={`no-min-target flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      viewMode === 'timeline'
                        ? 'bg-indigo-500/25 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title="Xem theo dòng thời gian"
                    aria-label="Xem theo dòng thời gian"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Dòng thời gian</span>
                  </button>
                </div>

                {filteredMemories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsSlideshowOpen(true)}
                    className="sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                    Slideshow
                  </button>
                )}
              </div>
            </section>

            {/* Danh sách ảnh */}
            {isLoadingData ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="rounded-3xl bg-slate-900/70 border border-slate-800/80 overflow-hidden animate-pulse"
                  >
                    <div className="h-56 bg-slate-800/80" />
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-slate-800 rounded-lg w-3/4" />
                      <div className="h-3 bg-slate-800 rounded-lg w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredMemories.length === 0 ? (
              <div className="relative rounded-3xl bg-slate-900/60 border border-dashed border-slate-800 px-5 py-14 text-center overflow-hidden">
                <div className="max-w-md mx-auto space-y-5">
                  <div className="relative w-20 h-20 mx-auto">
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 blur-xl opacity-40 animate-pulse" />
                    <div className="relative w-full h-full rounded-3xl bg-slate-900 border border-slate-700 flex items-center justify-center">
                      <Camera className="w-9 h-9 text-indigo-400" aria-hidden="true" />
                    </div>
                  </div>

                  {memories.length === 0 ? (
                    <>
                      <div className="space-y-2">
                        <h3 className="text-xl font-extrabold text-white">
                          Album Măm Măm đang chờ bức ảnh đầu tiên!
                        </h3>
                        <p className="text-sm text-slate-400 leading-relaxed">
                          Hãy cùng Giang Luộc, Trang Hâm, Hảo Đỗ, Bình Gold, Diệp Cáo, Tùng Sad,
                          Linh Beo và G.Linh Thẹn lưu lại những khoảnh khắc siêu vui của Măm Măm nhé.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsUploadOpen(true)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 text-white text-sm font-bold shadow-xl shadow-indigo-500/25 transition-all hover:scale-105"
                      >
                        <Plus className="w-5 h-5" aria-hidden="true" />
                        Thêm ảnh kỷ niệm đầu tiên
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <h3 className="text-lg font-bold text-white">
                          Chưa tìm thấy ảnh kỷ niệm phù hợp
                        </h3>
                        <p className="text-sm text-slate-400">
                          {selectedMember !== 'Tất cả'
                            ? `Chưa có ảnh nào gắn thẻ ${selectedMember} khớp với tìm kiếm của bạn.`
                            : 'Hãy thử đổi từ khóa tìm kiếm hoặc thêm ảnh mới nhé!'}
                        </p>
                      </div>
                      <div className="flex items-center justify-center gap-3 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMember('Tất cả');
                            setSearchQuery('');
                          }}
                          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 transition-colors"
                        >
                          Xóa bộ lọc
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsUploadOpen(true)}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold text-white transition-colors"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                          Thêm ảnh mới
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : viewMode === 'timeline' ? (
              <div className="space-y-7">
                {timelineGroups.map((group) => (
                  <section key={group.label} className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span className="px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-xs font-bold text-indigo-200">
                        {group.label}
                      </span>
                      <span className="text-xs text-slate-500">{group.items.length} ảnh</span>
                      <div className="h-px flex-1 bg-slate-800/80" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                      {group.items.map(renderMemoryCard)}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {filteredMemories.map(renderMemoryCard)}
              </section>
            )}
          </>
        )}

        {activeTab === 'fun' && (
          <FunHubTab
            members={members}
            membersMap={membersMap}
            memories={memories}
            plans={plans}
            wheelFoods={wheelFoods}
            currentMemberName={currentMemberName}
            onRequireIdentity={() => setIsIdentityOpen(true)}
            onSaveWheelFoods={setWheelFoods}
            onCreatePlan={handleCreatePlan}
            onVotePlan={handleVotePlan}
            onDeletePlan={handleDeletePlan}
            onOpenMemory={(memoryId) => {
              setSelectedMember('Tất cả');
              setSearchQuery('');
              setActiveTab('gallery');
              setActiveMemoryId(memoryId);
            }}
            onFilterByPlace={(placeName) => {
              setSelectedMember('Tất cả');
              setSearchQuery(placeName);
              setActiveTab('gallery');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            showToast={showToast}
          />
        )}

        {activeTab === 'members' && (
          <MembersDirectoryTab
            members={members}
            memberStats={memberStats}
            currentMemberName={currentMemberName}
            onSaveProfile={handleSaveMemberProfile}
            onSelectIdentity={handleSwitchFromDirectory}
            onOpenPersonalize={openPersonalize}
            onViewMemberPhotos={handleViewMemberPhotos}
            showToast={showToast}
          />
        )}
      </main>

      <footer className="hidden md:block relative z-10 max-w-7xl mx-auto px-6 py-8 border-t border-slate-900 text-center text-xs text-slate-500">
        <p>
          Made with <Heart className="w-3.5 h-3.5 inline text-rose-500 fill-rose-500 mx-0.5" aria-hidden="true" /> cho
          đại gia đình <span className="text-slate-300 font-semibold">Măm Măm</span> • Giang Luộc,
          Trang Hâm, Hảo Đỗ, Bình Gold, Diệp Cáo, Tùng Sad, Linh Beo & G.Linh Thẹn
        </p>
      </footer>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Thanh điều hướng điện thoại"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/92 backdrop-blur-xl border-t border-slate-800/90 px-2 pt-1.5 safe-pb"
      >
        <div className="grid grid-cols-4 items-center gap-1 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
              activeTab === 'gallery' ? 'text-indigo-300 bg-indigo-500/15' : 'text-slate-400'
            }`}
          >
            <ImageIcon className="w-5 h-5" aria-hidden="true" />
            <span>Kỷ niệm</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fun')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
              activeTab === 'fun' ? 'text-amber-300 bg-amber-500/15' : 'text-slate-400'
            }`}
          >
            <Utensils className="w-5 h-5" aria-hidden="true" />
            <span>Măm Măm</span>
          </button>

          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl bg-gradient-to-r ${activeTheme.buttonGradient} text-white text-[11px] font-bold shadow-lg shadow-indigo-500/25 active:scale-95 transition-transform`}
          >
            <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            <span>Đăng ảnh</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
              activeTab === 'members' ? 'text-pink-300 bg-pink-500/15' : 'text-slate-400'
            }`}
          >
            <Users className="w-5 h-5" aria-hidden="true" />
            <span>Thành viên</span>
          </button>
        </div>
      </nav>

      {/* MODALS */}
      <UploadMemoryModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        members={members}
        currentMemberName={currentMemberName}
        onRequireIdentity={() => setIsIdentityOpen(true)}
        onUploadBatch={handleUploadBatch}
        showToast={showToast}
      />

      <LightboxModal
        memory={activeMemory}
        members={members}
        membersMap={membersMap}
        currentMemberName={currentMemberName}
        onRequireIdentity={() => setIsIdentityOpen(true)}
        onClose={() => setActiveMemoryId(null)}
        hasPrev={activeMemoryIndex > 0}
        hasNext={activeMemoryIndex >= 0 && activeMemoryIndex < filteredMemories.length - 1}
        onPrev={() => {
          if (activeMemoryIndex > 0) {
            setActiveMemoryId(filteredMemories[activeMemoryIndex - 1].id);
          }
        }}
        onNext={() => {
          if (activeMemoryIndex < filteredMemories.length - 1) {
            setActiveMemoryId(filteredMemories[activeMemoryIndex + 1].id);
          }
        }}
        onReact={handleReactMemory}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
        onUpdateMemory={handleUpdateMemory}
        onDeleteMemory={handleDeleteMemory}
        onFilterByMember={(name) => setSelectedMember(name)}
        showToast={showToast}
      />

      <SlideshowModal
        isOpen={isSlideshowOpen && filteredMemories.length > 0}
        memories={filteredMemories}
        membersMap={membersMap}
        onClose={() => setIsSlideshowOpen(false)}
      />

      <IdentityModal
        isOpen={isIdentityOpen}
        onClose={() => {
          setIsIdentityOpen(false);
          setPendingMemberToUnlock(null);
        }}
        members={members}
        currentMemberName={currentMemberName}
        rememberOnDevice={rememberIdentity}
        onToggleRemember={handleToggleRememberIdentity}
        onSelectMember={handleSelectIdentity}
        onSaveProfile={handleSaveMemberProfile}
        showToast={showToast}
        isStartupPrompt={!currentMemberName}
        pendingMemberToUnlock={pendingMemberToUnlock}
      />

      <PersonalizeModal
        isOpen={isPersonalizeOpen}
        onClose={() => setIsPersonalizeOpen(false)}
        member={activeIdentity}
        allMembers={members}
        initialTab={personalizeTab}
        onSaveProfile={handleSaveMemberProfile}
        showToast={showToast}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isEnvPinActive={Boolean(envPinHash)}
        hasCustomPin={Boolean(customPinHash)}
        onSavePinHash={handleSavePinHash}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        showToast={showToast}
      />

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
