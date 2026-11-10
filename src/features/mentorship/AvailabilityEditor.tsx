import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import { Badge } from '../../components/ui/Badge';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Tag,
} from 'lucide-react';
import { useMentorship } from '../../hooks/useMentorship';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const AvailabilityEditor: React.FC = () => {
  const {
    myMentorProfile,
    availabilities,
    updateMentorProfile,
    saveAvailabilitySlot,
    deleteAvailabilitySlot,
  } = useMentorship();

  const [savingSettings, setSavingSettings] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New slot form state
  const [newDay, setNewDay] = useState(3); // Wednesday
  const [newStartTime, setNewStartTime] = useState('14:00');
  const [newEndTime, setNewEndTime] = useState('17:00');
  const [addingSlot, setAddingSlot] = useState(false);

  // Settings form state (initialized from profile)
  const [isAccepting, setIsAccepting] = useState(myMentorProfile?.is_accepting_mentees ?? true);
  const [maxMentees, setMaxMentees] = useState(myMentorProfile?.max_active_mentees ?? 3);
  const [customIntro, setCustomIntro] = useState(myMentorProfile?.custom_intro ?? '');
  const [newTopic, setNewTopic] = useState('');
  const [topics, setTopics] = useState<string[]>(myMentorProfile?.mentorship_topics ?? []);

  // Sync state if profile loads asynchronously
  React.useEffect(() => {
    if (myMentorProfile) {
      setIsAccepting(myMentorProfile.is_accepting_mentees);
      setMaxMentees(myMentorProfile.max_active_mentees);
      setCustomIntro(myMentorProfile.custom_intro || '');
      setTopics(myMentorProfile.mentorship_topics || []);
    }
  }, [myMentorProfile]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await updateMentorProfile({
        is_accepting_mentees: isAccepting,
        max_active_mentees: maxMentees,
        mentorship_topics: topics,
        custom_intro: customIntro.trim() || null,
      });
      setSuccessMsg('Mentor profile settings saved successfully.');
    } catch (err: any) {
      console.error('Failed to save mentor settings:', err);
      setErrorMsg(err.message || 'Failed to update settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddTopic = () => {
    const trimmed = newTopic.trim();
    if (!trimmed) return;
    if (topics.includes(trimmed)) {
      setNewTopic('');
      return;
    }
    setTopics([...topics, trimmed]);
    setNewTopic('');
  };

  const handleRemoveTopic = (topicToRemove: string) => {
    setTopics(topics.filter(t => t !== topicToRemove));
  };

  const handleAddAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStartTime >= newEndTime) {
      setErrorMsg('Start time must be strictly before end time.');
      return;
    }

    setAddingSlot(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await saveAvailabilitySlot({
        day_of_week: newDay,
        start_time: `${newStartTime}:00`,
        end_time: `${newEndTime}:00`,
      });
      setSuccessMsg('New weekly availability window added.');
    } catch (err: any) {
      console.error('Failed to add slot:', err);
      setErrorMsg(err.message || 'Failed to add availability slot.');
    } finally {
      setAddingSlot(false);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      await deleteAvailabilitySlot(slotId);
      setSuccessMsg('Availability window removed.');
    } catch (err: any) {
      console.error('Failed to delete slot:', err);
      setErrorMsg(err.message || 'Failed to delete slot.');
    }
  };

  if (!myMentorProfile) {
    return (
      <Card variant="flat" className="py-12 text-center border border-slate-200">
        <CardContent className="space-y-2">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="font-semibold text-slate-800 text-sm">No Mentor Profile Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You must be an approved Alumni mentor to configure recurring weekly availability.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 text-xs">
      {/* Alert Banner */}
      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. Mentor Profile & Capacity Settings */}
      <Card variant="default" className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base text-slate-900 font-heading">
                Mentor Profile & Capacity Settings
              </CardTitle>
              <p className="text-xs text-slate-500">
                Configure your acceptance status, student capacity cap, and focus areas.
              </p>
            </div>
            <Badge
              variant={isAccepting ? 'success' : 'neutral'}
              size="sm"
            >
              {isAccepting ? 'Accepting Mentees' : 'Paused'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <form onSubmit={handleSaveSettings} className="space-y-4">
            {/* Toggle accepting */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="font-semibold text-slate-800 block">
                  Accepting New Mentees
                </span>
                <span className="text-[11px] text-slate-500 block">
                  When enabled, students can discover your profile and submit mentorship requests.
                </span>
              </div>
              <input
                type="checkbox"
                checked={isAccepting}
                onChange={e => setIsAccepting(e.target.checked)}
                className="w-4 h-4 text-[#FF6600] rounded-sm focus:ring-[#FF6600]"
              />
            </div>

            {/* Max active mentees */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-slate-700 font-semibold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Maximum Active Mentees Capacity (1 to 10):
                </label>
                <span className="font-mono font-bold text-[#FF6600]">
                  {maxMentees} students
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={maxMentees}
                onChange={e => setMaxMentees(Number(e.target.value))}
                className="w-full accent-[#FF6600]"
              />
            </div>

            {/* Mentorship Topics */}
            <div className="space-y-2">
              <label className="text-slate-700 font-semibold flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-slate-400" />
                Mentorship Topics:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {topics.map((t, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#0099FF]/10 text-[#0099FF] border border-[#0099FF]/20"
                  >
                    <span>{t}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTopic(t)}
                      className="hover:text-rose-600"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="e.g. System Design, Resume Review"
                  value={newTopic}
                  onChange={e => setNewTopic(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTopic();
                    }
                  }}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg flex-1 focus:outline-hidden focus:ring-1 focus:ring-[#FF6600]"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddTopic}
                  className="text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Add
                </Button>
              </div>
            </div>

            {/* Custom Intro */}
            <div className="space-y-1">
              <label className="text-slate-700 font-semibold">
                Custom Mentorship Intro / Expectations:
              </label>
              <Textarea
                value={customIntro}
                onChange={e => setCustomIntro(e.target.value)}
                placeholder="Share your mentoring philosophy, what you expect students to prepare, or preferred communication norms."
                minHeight={84}
                maxHeight={200}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={savingSettings}
                className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    Saving...
                  </>
                ) : (
                  'Save Settings'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Recurring Weekly Availability Windows */}
      <Card variant="default" className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="text-base text-slate-900 font-heading">
            Recurring Weekly Availability Schedule
          </CardTitle>
          <p className="text-xs text-slate-500">
            Define weekly hours when students may book 45-minute mentorship sessions. The platform automatically enforces 15-minute buffers between bookings.
          </p>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {/* Existing windows list */}
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-800 text-[11px] uppercase tracking-wider">
              Current Weekly Windows ({availabilities.length}):
            </h4>

            {availabilities.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-3 rounded-lg bg-slate-50 border border-slate-200">
                No availability slots configured yet. Add your first window below.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {availabilities.map(av => (
                  <div
                    key={av.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs"
                  >
                    <div className="space-y-0.5">
                      <span className="font-semibold text-slate-900 block">
                        {DAY_NAMES[av.day_of_week]}
                      </span>
                      <div className="flex items-center gap-1.5 text-slate-600 font-mono text-[11px]">
                        <Clock className="w-3 h-3 text-[#FF6600]" />
                        <span>
                          {av.start_time.slice(0, 5)} - {av.end_time.slice(0, 5)}
                        </span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteSlot(av.id)}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add slot form */}
          <form onSubmit={handleAddAvailability} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h4 className="font-semibold text-slate-800 text-xs">
              Add Weekly Availability Window
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Day of Week:</label>
                <select
                  value={newDay}
                  onChange={e => setNewDay(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {DAY_NAMES.map((day, idx) => (
                    <option key={idx} value={idx}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Start Time:</label>
                <input
                  type="time"
                  value={newStartTime}
                  onChange={e => setNewStartTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">End Time:</label>
                <input
                  type="time"
                  value={newEndTime}
                  onChange={e => setNewEndTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={addingSlot}
                className="text-xs bg-[#FF6600] hover:bg-[#e65c00] text-white"
              >
                {addingSlot ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Add Window
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
