import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { ScheduleEntry, CFG, DAYS } from '../types';
import { useAuth } from './AuthContext';
import { Calendar, Clock, MapPin, Layers, User as UserIcon } from 'lucide-react';

export const PersonalSchedule: React.FC = () => {
  const { user, profile } = useAuth();
  const [mySchedules, setMySchedules] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Fetch all schedules then filter client-side (staffIds is an array column)
    const fetchMine = async () => {
      const { data } = await supabase.from('schedules').select('*');
      if (data) {
        setMySchedules((data as ScheduleEntry[]).filter(s => s.staffIds.includes(user.id)));
      }
      setLoading(false);
    };

    fetchMine();

    // Realtime — re-filter on any schedule change
    const channel = supabase
      .channel('personal-schedules')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, () => {
        fetchMine();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const getDaySchedules = (day: string) =>
    mySchedules.filter(s => s.day === day).sort((a, b) => a.slotIndex - b.slotIndex);

  const totalHours = mySchedules.reduce(
    (acc, s) => acc + CFG[s.location].hours[s.slotIndex], 0
  );

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50 overflow-y-auto custom-scrollbar">
      <header className="bg-white border-b border-slate-200 p-8 shrink-0">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-3xl bg-blue-900 flex items-center justify-center text-white text-3xl font-black shadow-xl shadow-blue-900/20">
              {profile?.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">{profile?.name} 的日程</h1>
              <p className="text-slate-500 font-medium mt-1 flex items-center gap-2">
                <UserIcon className="w-4 h-4" />
                {profile?.role} | 本周总计 {totalHours.toFixed(1)} 小时
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {DAYS.map(day => {
            const daySchedules = getDaySchedules(day);
            if (daySchedules.length === 0) return null;

            return (
              <section key={day} className="space-y-4">
                <h2 className="text-xl font-black text-slate-800 flex items-center gap-3 px-2">
                  <Calendar className="w-6 h-6 text-blue-600" />
                  {day}
                </h2>
                <div className="grid gap-4">
                  {daySchedules.map(s => {
                    const slot  = CFG[s.location].slots[s.slotIndex];
                    const hours = CFG[s.location].hours[s.slotIndex];
                    return (
                      <div key={s.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center gap-6 hover:shadow-md transition-shadow duration-300">
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center gap-4">
                            <div className="px-4 py-1.5 bg-blue-50 text-blue-900 rounded-full text-sm font-black flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              {slot}
                            </div>
                            <div className="text-sm font-bold text-slate-400">
                              {hours.toFixed(1)} 小时
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-6">
                            <div className="flex items-center gap-2 text-slate-600">
                              <MapPin className="w-5 h-5 text-slate-400" />
                              <span className="text-sm font-bold">地点: {s.location}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                              <Layers className="w-5 h-5 text-slate-400" />
                              <span className="text-sm font-bold">区块: {s.block}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {mySchedules.length === 0 && (
            <div className="bg-white p-12 rounded-3xl shadow-sm border border-slate-100 text-center space-y-4">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                <Calendar className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">暂无排班</h3>
              <p className="text-slate-500 max-w-xs mx-auto">本周您还没有被分配任何排班任务。如有疑问请联系管理员。</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
