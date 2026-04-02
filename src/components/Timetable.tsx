import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { ScheduleEntry, CFG, DAYS, PALETTES, TEACHER_ROLES, UserProfile } from '../types';
import { useAuth } from './AuthContext';
import { Users, AlertTriangle, CheckCircle, X } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const Timetable: React.FC = () => {
  const { profile, isAdmin, user } = useAuth();
  const [loc, setLoc] = useState<'HM' | 'PU'>('HM');
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [staff, setStaff] = useState<UserProfile[]>([]);
  const [editCtx, setEditCtx] = useState<{ day: string; blk: string; si: number } | null>(null);

  // ── Initial data fetch + realtime ──────────────────────────────
  useEffect(() => {
    // Fetch schedules
    supabase.from('schedules').select('*').then(({ data }) => {
      if (data) setSchedules(data as ScheduleEntry[]);
    });

    // Fetch users
    supabase.from('users').select('*').then(({ data }) => {
      if (data) setStaff(data as UserProfile[]);
    });

    // Realtime: schedules
    const schedChannel = supabase
      .channel('schedules-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const entry = payload.new as ScheduleEntry;
          setSchedules(prev => {
            const idx = prev.findIndex(s => s.id === entry.id);
            return idx >= 0 ? prev.map(s => s.id === entry.id ? entry : s) : [...prev, entry];
          });
        } else if (payload.eventType === 'DELETE') {
          setSchedules(prev => prev.filter(s => s.id !== payload.old.id));
        }
      })
      .subscribe();

    // Realtime: users
    const usersChannel = supabase
      .channel('users-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const u = payload.new as UserProfile;
          setStaff(prev => {
            const idx = prev.findIndex(x => x.id === u.id);
            return idx >= 0 ? prev.map(x => x.id === u.id ? u : x) : [...prev, u];
          });
        } else if (payload.eventType === 'DELETE') {
          setStaff(prev => prev.filter(x => x.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(schedChannel);
      supabase.removeChannel(usersChannel);
    };
  }, []);

  const getSlotData = (day: string, blk: string, si: number): ScheduleEntry => {
    return schedules.find(s =>
      s.location === loc && s.day === day && s.block === blk && s.slotIndex === si
    ) || {
      day: day as ScheduleEntry['day'],
      slotIndex: si,
      location: loc,
      block: blk,
      staffIds: [],
      studentCount: 0,
    };
  };

  const updateSchedule = async (entry: ScheduleEntry) => {
    if (!isAdmin || !user) return;
    const id = entry.id || `${loc}_${entry.day}_${entry.block}_${entry.slotIndex}`.replace(/\s+/g, '_');
    const record = { ...entry, id };

    const { error } = await supabase.from('schedules').upsert(record, { onConflict: 'id' });
    if (error) { console.error('Schedule update error:', error); return; }

    // Log the action
    await supabase.from('logs').insert({
      timestamp: new Date().toISOString(),
      userId: user.id,
      userName: profile?.name || user.email,
      action: 'UPDATE_SCHEDULE',
      details: `Updated ${loc} ${entry.day} ${entry.block} slot ${entry.slotIndex}`,
    });
  };

  const toggleStaff = async (staffId: string) => {
    if (!editCtx || !isAdmin) return;
    const entry = getSlotData(editCtx.day, editCtx.blk, editCtx.si);
    const newStaffIds = entry.staffIds.includes(staffId)
      ? entry.staffIds.filter(sid => sid !== staffId)
      : [...entry.staffIds, staffId];
    await updateSchedule({ ...entry, staffIds: newStaffIds });
  };

  const handleStudentChange = async (day: string, blk: string, si: number, val: number) => {
    if (!isAdmin) return;
    const entry = getSlotData(day, blk, si);
    await updateSchedule({ ...entry, studentCount: Math.max(0, val) });
  };

  const calcRatio = (staffIds: string[], students: number) => {
    const teachers = staffIds.filter(sid => {
      const s = staff.find(x => x.id === sid);
      return s && TEACHER_ROLES.includes(s.role);
    }).length;
    if (!teachers || !students) return null;
    return students / teachers;
  };

  const getRatioStatus = (ratio: number | null) => {
    if (ratio === null) return 'none';
    if (ratio > 10) return 'bad';
    if (ratio > 6) return 'warn';
    return 'ok';
  };

  const cfg = CFG[loc];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-white">
      {/* Header */}
      <header className="bg-blue-900 text-white p-4 px-6 flex items-center justify-between shadow-md z-10 shrink-0">
        <div className="flex items-center gap-8">
          <h1 className="text-xl font-bold tracking-tight">排班管理系统</h1>
          <div className="flex bg-blue-800/50 p-1 rounded-full border border-blue-700 shadow-inner">
            {(['HM', 'PU'] as const).map(l => (
              <button
                key={l}
                className={cn(
                  "px-6 py-1.5 rounded-full text-sm font-bold transition-all duration-300",
                  loc === l ? "bg-white text-blue-900 shadow-lg scale-105" : "text-white hover:bg-white/10"
                )}
                onClick={() => setLoc(l)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Timetable Grid */}
      <div className="flex-1 p-6 overflow-hidden flex flex-col bg-slate-50">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-auto flex-1 custom-scrollbar">
          <table className="w-full border-separate border-spacing-0">
            <thead>
              <tr className="bg-slate-100">
                <th className="sticky top-0 left-0 z-30 bg-blue-900 text-white text-xs font-bold text-center py-4 px-2 w-16 border-b border-r border-blue-800">日期</th>
                <th className="sticky top-0 left-16 z-30 bg-slate-800 text-blue-200 text-[10px] font-bold text-center py-4 px-2 w-20 border-b border-r border-slate-700">区块</th>
                {cfg.slots.map((slot, i) => (
                  <th key={i} className={cn(
                    "sticky top-0 z-20 text-[11px] py-4 px-4 min-w-[140px] text-center border-b border-r border-slate-200 font-bold uppercase tracking-wider",
                    cfg.quiet.includes(i) ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-600"
                  )}>
                    {slot}
                    {cfg.quiet.includes(i) && <div className="text-[9px] font-medium opacity-70 mt-1">空班时段</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map(day => (
                <React.Fragment key={day}>
                  {cfg.blocks.map((blk, bi) => (
                    <tr key={`${day}-${blk}`} className="group hover:bg-slate-50/50 transition-colors">
                      {bi === 0 && (
                        <td className="sticky left-0 z-10 bg-white text-center font-black text-sm text-slate-700 p-4 border-b border-r border-slate-200 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.1)]" rowSpan={cfg.blocks.length}>
                          {day}
                        </td>
                      )}
                      <td className="sticky left-16 z-10 bg-slate-50 text-center text-[11px] font-black text-slate-500 p-3 border-b border-r border-slate-200 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.1)]">
                        {blk}
                      </td>
                      {cfg.slots.map((_slot, si) => {
                        const entry = getSlotData(day, blk, si);
                        const ratio = calcRatio(entry.staffIds, entry.studentCount);
                        const status = getRatioStatus(ratio);
                        const isQuiet = cfg.quiet.includes(si);

                        return (
                          <td
                            key={si}
                            onClick={() => isAdmin && setEditCtx({ day, blk, si })}
                            className={cn(
                              "p-3 border-b border-r border-slate-100 transition-all duration-200 relative min-w-[140px] align-top",
                              isAdmin ? "cursor-pointer hover:bg-blue-50/50" : "cursor-default",
                              status === 'bad' ? "bg-red-50/50" : status === 'warn' ? "bg-yellow-50/50" : "bg-white",
                              isQuiet && "bg-orange-50/20"
                            )}
                          >
                            <div className="flex flex-wrap gap-1.5 mb-3">
                              {entry.staffIds.map(sid => {
                                const s = staff.find(x => x.id === sid);
                                if (!s) return null;
                                const pal = PALETTES[s.pal];
                                return (
                                  <span
                                    key={sid}
                                    style={{ backgroundColor: pal.bg, color: pal.fg, borderColor: `${pal.fg}20` }}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm border"
                                  >
                                    {s.name}
                                  </span>
                                );
                              })}
                              {isAdmin && entry.staffIds.length === 0 && (
                                <span className="text-[10px] text-slate-300 font-medium italic">点击排班...</span>
                              )}
                            </div>

                            {(entry.staffIds.length > 0 || entry.studentCount > 0) && (
                              <div className="mt-auto pt-3 border-t border-slate-100/80 flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold text-slate-400">学生</span>
                                  <input
                                    type="number"
                                    value={entry.studentCount}
                                    disabled={!isAdmin}
                                    onChange={e => handleStudentChange(day, blk, si, parseInt(e.target.value) || 0)}
                                    className="w-10 p-1 border border-slate-200 rounded-md text-[11px] text-center font-bold text-blue-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none shadow-inner disabled:bg-transparent disabled:border-none"
                                  />
                                </div>
                                {ratio !== null && (
                                  <div className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-black border flex items-center gap-1",
                                    status === 'bad' ? "bg-red-100 text-red-800 border-red-200" :
                                    status === 'warn' ? "bg-yellow-100 text-yellow-800 border-yellow-200" :
                                    "bg-green-100 text-green-800 border-green-200"
                                  )}>
                                    {status === 'bad' && <AlertTriangle className="w-3 h-3" />}
                                    1:{ratio.toFixed(1)}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editCtx && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-blue-900 p-6 text-white">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-bold">{editCtx.day} | {editCtx.blk}</h3>
                  <p className="text-blue-200 text-sm mt-1">{cfg.slots[editCtx.si]}</p>
                </div>
                <button onClick={() => setEditCtx(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  人员分配
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {staff.map(s => {
                    const pal = PALETTES[s.pal];
                    const isSelected = getSlotData(editCtx.day, editCtx.blk, editCtx.si).staffIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleStaff(s.id)}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-2xl border-2 transition-all duration-200 text-left",
                          isSelected
                            ? "bg-blue-50 border-blue-500 shadow-md scale-[1.02]"
                            : "bg-white border-slate-100 hover:border-blue-200 hover:bg-slate-50"
                        )}
                      >
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ backgroundColor: pal.bg, color: pal.fg }}>
                          {s.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{s.name}</p>
                          <p className="text-[9px] text-slate-500 truncate">{s.role}</p>
                        </div>
                        {isSelected && <CheckCircle className="w-4 h-4 text-blue-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setEditCtx(null)}
                className="px-8 py-3 bg-blue-900 hover:bg-blue-800 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-900/20 transition-all active:scale-95"
              >
                保存并关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
