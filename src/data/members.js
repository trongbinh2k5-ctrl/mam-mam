export const STORAGE_KEYS = {
  MEMORIES: 'to2_memories_local_v1',
  MEMBERS: 'to2_members_local_v1',
  PLANS: 'mammam_plans_local_v1',
  WHEEL_FOODS: 'mammam_wheel_foods_v1',
  CURRENT_MEMBER: 'mammam_current_member_v1',
  SESSION_MEMBER: 'mammam_session_member_v1',
  PIN_HASH: 'mammam_pin_hash_v1',
  PIN_UNLOCKED: 'mammam_pin_unlocked_v1',
};

export const ADMIN_MEMBER_ID = 'binh-gold';

export const THEME_PRESETS = [
  {
    id: 'indigo',
    name: 'Mặc định (Tím Xanh)',
    swatch: '#6366f1',
    buttonGradient: 'from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400',
    glowTop: 'bg-indigo-600/18',
    glowMid: 'bg-pink-600/15',
    borderAccent: 'border-indigo-400/50',
  },
  {
    id: 'rose',
    name: 'Đỏ Hồng Nhiệt Huyết',
    swatch: '#f43f5e',
    buttonGradient: 'from-rose-500 via-pink-500 to-orange-500 hover:from-rose-400 hover:via-pink-400 hover:to-orange-400',
    glowTop: 'bg-rose-600/20',
    glowMid: 'bg-orange-500/15',
    borderAccent: 'border-rose-400/50',
  },
  {
    id: 'amber',
    name: 'Cam Vàng Nắng Mới',
    swatch: '#f59e0b',
    buttonGradient: 'from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:via-orange-400 hover:to-rose-400',
    glowTop: 'bg-amber-500/20',
    glowMid: 'bg-orange-600/15',
    borderAccent: 'border-amber-400/50',
  },
  {
    id: 'emerald',
    name: 'Xanh Ngọc Chuẩn Vàng',
    swatch: '#10b981',
    buttonGradient: 'from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-400',
    glowTop: 'bg-emerald-500/20',
    glowMid: 'bg-teal-500/15',
    borderAccent: 'border-emerald-400/50',
  },
  {
    id: 'cyan',
    name: 'Xanh Bầu Trời',
    swatch: '#06b6d4',
    buttonGradient: 'from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:via-sky-400 hover:to-blue-500',
    glowTop: 'bg-cyan-500/20',
    glowMid: 'bg-sky-500/15',
    borderAccent: 'border-cyan-400/50',
  },
  {
    id: 'blue',
    name: 'Xanh Sâu Lắng',
    swatch: '#3b82f6',
    buttonGradient: 'from-blue-500 via-indigo-500 to-violet-600 hover:from-blue-400 hover:via-indigo-400 hover:to-violet-500',
    glowTop: 'bg-blue-600/20',
    glowMid: 'bg-indigo-500/15',
    borderAccent: 'border-blue-400/50',
  },
  {
    id: 'violet',
    name: 'Tím Mộng Mơ',
    swatch: '#8b5cf6',
    buttonGradient: 'from-violet-500 via-purple-500 to-fuchsia-500 hover:from-violet-400 hover:via-purple-400 hover:to-fuchsia-400',
    glowTop: 'bg-violet-600/20',
    glowMid: 'bg-fuchsia-500/15',
    borderAccent: 'border-violet-400/50',
  },
  {
    id: 'pink',
    name: 'Hồng Kẹo Ngọt',
    swatch: '#ec4899',
    buttonGradient: 'from-pink-500 via-fuchsia-500 to-rose-500 hover:from-pink-400 hover:via-fuchsia-400 hover:to-rose-400',
    glowTop: 'bg-pink-600/20',
    glowMid: 'bg-rose-500/15',
    borderAccent: 'border-pink-400/50',
  },
];

export const MOOD_PRESETS = [
  '🍜 Đang thèm ăn',
  '🥳 Sẵn sàng lên kèo',
  '✨ Hôm nay rất vui',
  '😴 Hơi buồn ngủ',
  '💸 Đang chờ lương',
  '📸 Sẵn sàng sống ảo',
];

export const DEFAULT_MEMBERS = [
  {
    id: 'giang-luoc',
    name: 'Giang Luộc',
    initials: 'GL',
    color: '#f43f5e',
    gradient: 'from-rose-500 to-red-600',
    ring: 'ring-rose-500/50',
    badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    nickname: 'Đầu tàu nhiệt huyết',
    quote: 'Chuyện gì khó có Giang Luộc lo, cứ vui hết mình đã!',
    avatar: '',
    birthday: '',
    themeId: 'rose',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'trang-ham',
    name: 'Trang Hâm',
    initials: 'TH',
    color: '#f97316',
    gradient: 'from-orange-500 to-amber-500',
    ring: 'ring-orange-500/50',
    badgeBg: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    nickname: 'Cây hài của nhóm',
    quote: 'Hâm nhẹ một chút cho cuộc đời thêm nhiều tiếng cười!',
    avatar: '',
    birthday: '',
    themeId: 'amber',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'hao-do',
    name: 'Hảo Đỗ',
    initials: 'HĐ',
    color: '#eab308',
    gradient: 'from-amber-400 to-yellow-500',
    ring: 'ring-amber-400/50',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    nickname: 'Vitamin tích cực',
    quote: 'Ở đâu có tụ tập, ở đó có Hảo Đỗ góp vui!',
    avatar: '',
    birthday: '',
    themeId: 'amber',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'binh-gold',
    name: 'Bình Gold',
    initials: 'BG',
    color: '#10b981',
    gradient: 'from-emerald-400 to-teal-500',
    ring: 'ring-emerald-500/50',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    nickname: 'Chất lượng chuẩn vàng',
    quote: 'Phong độ là nhất thời, đẳng cấp Măm Măm là mãi mãi!',
    avatar: '',
    birthday: '',
    themeId: 'emerald',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'diep-cao',
    name: 'Diệp Cáo',
    initials: 'DC',
    color: '#06b6d4',
    gradient: 'from-cyan-400 to-sky-500',
    ring: 'ring-cyan-400/50',
    badgeBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    nickname: 'Quân sư quạt mo',
    quote: 'Nhanh trí, tinh tế và luôn bắt kịp mọi trend hot nhất!',
    avatar: '',
    birthday: '',
    themeId: 'cyan',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'tung-sad',
    name: 'Tùng Sad',
    initials: 'TS',
    color: '#3b82f6',
    gradient: 'from-blue-500 to-indigo-600',
    ring: 'ring-blue-500/50',
    badgeBg: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    nickname: 'Chàng trai sâu lắng',
    quote: 'Trầm tư vài giây lấy nét thôi chứ đi chơi là hết nấc!',
    avatar: '',
    birthday: '',
    themeId: 'blue',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'linh-beo',
    name: 'Linh Beo',
    initials: 'LB',
    color: '#8b5cf6',
    gradient: 'from-violet-500 to-purple-600',
    ring: 'ring-violet-500/50',
    badgeBg: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    nickname: 'Mảnh ghép đáng yêu',
    quote: 'Đồ ăn ngon và bạn bè vui là chân ái cuộc đời!',
    avatar: '',
    birthday: '',
    themeId: 'violet',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
  {
    id: 'g-linh-then',
    name: 'G.Linh Thẹn',
    initials: 'GT',
    color: '#ec4899',
    gradient: 'from-pink-500 to-fuchsia-600',
    ring: 'ring-pink-500/50',
    badgeBg: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
    nickname: 'Nụ cười tỏa nắng',
    quote: 'Ngại ngùng xíu thôi chứ chụp ảnh là ăn hình số 1!',
    avatar: '',
    birthday: '',
    themeId: 'pink',
    mood: '',
    passwordHash: '',
    pendingPasswordHash: '',
    pendingAction: '',
    passwordRequestedAt: 0,
  },
];

export const getThemePreset = (themeId) =>
  THEME_PRESETS.find((t) => t.id === themeId) || THEME_PRESETS[0];

export const QUICK_EVENTS = [
  'Liên hoan Măm Măm',
  'Đi ăn lẩu / nướng',
  'Trà sữa / Cà phê',
  'Giờ ra chơi',
  'Dã ngoại',
  'Sinh nhật',
  'Ảnh dìm cực mạnh',
];

export const REACTION_OPTIONS = [
  { key: 'heart', emoji: '❤️', label: 'Thả tim' },
  { key: 'laugh', emoji: '😂', label: 'Cười xỉu' },
  { key: 'yum', emoji: '😋', label: 'Măm ngon' },
  { key: 'fire', emoji: '🔥', label: 'Cháy quá' },
  { key: 'love', emoji: '🥹', label: 'Cảm động' },
];

export const DEFAULT_WHEEL_FOODS = [
  'Lẩu Thái / Lẩu bò',
  'Nướng BBQ',
  'Bún đậu mắm tôm',
  'Gà rán / Khoai tây',
  'Trà sữa full topping',
  'Ốc & Hải sản',
  'Mì cay 7 cấp độ',
  'Pizza / Mì Ý',
];

export const getMemoryReactionTotal = (memory) => {
  if (!memory) return 0;
  const reactions = memory.reactions || {};
  const extraSum = Object.entries(reactions).reduce(
    (sum, [key, val]) => (key === 'heart' ? sum : sum + (Number(val) || 0)),
    0
  );
  return (Number(memory.likes) || 0) + extraSum;
};

export const formatDateVN = (dateStr) => {
  if (!dateStr) return 'Không rõ ngày';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

export const formatMonthYearVN = (dateStr) => {
  if (!dateStr) return 'Kỷ niệm khác';
  const parts = dateStr.split('-');
  if (parts.length >= 2) {
    return `Tháng ${Number(parts[1])}/${parts[0]}`;
  }
  return 'Kỷ niệm khác';
};

export const formatTimeAgo = (timestamp) => {
  if (!timestamp) return 'Vừa xong';
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return new Date(timestamp).toLocaleDateString('vi-VN');
};

export const getDaysUntilBirthday = (birthdayStr) => {
  if (!birthdayStr) return null;
  const parts = birthdayStr.split('-');
  if (parts.length !== 3) return null;
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!month || !day) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next < today) {
    next = new Date(now.getFullYear() + 1, month - 1, day);
  }
  return Math.round((next - today) / 86400000);
};
