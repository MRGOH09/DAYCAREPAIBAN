export type Role = 'Daycare老师' | '教书老师' | '助理' | '助教' | 'Admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  pal: number;
}

export interface ScheduleEntry {
  id?: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  slotIndex: number;
  location: 'HM' | 'PU';
  block: string;
  staffIds: string[];
  studentCount: number;
}

export interface ActivityLog {
  id?: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  details?: string;
}

export const ROLES: Role[] = ['Daycare老师', '教书老师', '助理', '助教', 'Admin'];

export const TEACHER_ROLES: Role[] = ['Daycare老师', '教书老师'];

export const PALETTES = [
  { bg: '#DBEAFE', fg: '#1E40AF', dot: '#3b82f6' },
  { bg: '#DCFCE7', fg: '#166534', dot: '#22c55e' },
  { bg: '#FEF9C3', fg: '#854D0E', dot: '#eab308' },
  { bg: '#FCE7F3', fg: '#9D174D', dot: '#ec4899' },
  { bg: '#EDE9FE', fg: '#5B21B6', dot: '#8b5cf6' },
  { bg: '#FFEDD5', fg: '#9A3412', dot: '#f97316' },
  { bg: '#F1EFE8', fg: '#444441', dot: '#9ca3af' },
  { bg: '#E6F1FB', fg: '#185FA5', dot: '#60a5fa' },
  { bg: '#F0FFF4', fg: '#065F46', dot: '#10b981' },
  { bg: '#FDF4FF', fg: '#6B21A8', dot: '#a855f7' },
  { bg: '#FFF1F2', fg: '#9F1239', dot: '#f43f5e' },
  { bg: '#ECFDF5', fg: '#064E3B', dot: '#059669' },
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

export const CFG = {
  HM: {
    slots: ['7:30–9:30', '9:30–11:00', '11:00–14:00', '14:00–15:30', '15:30–17:00', '17:00–18:30', '18:30–19:00', '19:00–20:30'],
    hours: [2, 1.5, 3, 1.5, 1.5, 1.5, 0.5, 1.5],
    blocks: ['Block A', 'Block B'],
    quiet: [3]
  },
  PU: {
    slots: ['7:30–9:30', '9:30–11:00', '11:00–12:00', '12:00–13:30', '13:30–16:00', '16:00–17:30', '17:30–19:00', '19:00–20:00'],
    hours: [2, 1.5, 1, 1.5, 2.5, 1.5, 1.5, 1],
    blocks: ['-'],
    quiet: []
  }
};
