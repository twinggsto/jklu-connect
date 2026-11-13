import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { useMentorship } from '../../hooks/useMentorship';
import type { MentorshipRequest, AvailableBookingSlot } from '../../types/mentorship';

interface BookingModalProps {
  request: MentorshipRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  activeBookingCount?: number;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  request,
  isOpen,
  onClose,
  onSuccess,
  activeBookingCount = 0,
}) => {
  const { getAvailableSlots, bookSession } = useMentorship();

  // Target date for slot search (defaults to tomorrow)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultDateStr = tomorrow.toISOString().split('T')[0];

  // 14-day max horizon
  const maxHorizonDate = new Date();
  maxHorizonDate.setDate(maxHorizonDate.getDate() + 14);
  const maxHorizonDateStr = maxHorizonDate.toISOString().split('T')[0];

  const [targetDateStr, setTargetDateStr] = useState(defaultDateStr);
  const [slots, setSlots] = useState<AvailableBookingSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableBookingSlot | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && request) {
      setSlotsLoading(true);
      setErrorMsg(null);
      setSelectedSlot(null);

      getAvailableSlots(request.mentor_id, targetDateStr)
        .then(res => {
          setSlots(res);
        })
        .catch(err => {
          console.error('Failed to load slots:', err);
          setErrorMsg('Failed to fetch available slots.');
        })
        .finally(() => {
          setSlotsLoading(false);
        });
    }
  }, [isOpen, request, targetDateStr, getAvailableSlots]);

  if (!request) return null;

  const handleBook = async () => {
    if (!selectedSlot) {
      setErrorMsg('Please select an available 45-minute booking slot.');
      return;
    }

    setBookingLoading(true);
    setErrorMsg(null);

    try {
      await bookSession(request.id, selectedSlot.startIso);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Session booking error:', err);
      if (
        err.code === '23P01' ||
        err.message?.includes('SLOT_UNAVAILABLE') ||
        err.message?.includes('SCHEDULE_COLLISION')
      ) {
        setErrorMsg('This time slot has already been booked. Please choose another time.');
        setSelectedSlot(null);
        // Refresh available slots automatically
        if (request) {
          getAvailableSlots(request.mentor_id, targetDateStr)
            .then(res => setSlots(res))
            .catch(() => {});
        }
      } else if (err.message?.includes('STUDENT_BOOKING_CAP_EXCEEDED')) {
        setErrorMsg('Booking limit reached: You cannot hold more than 2 active sessions simultaneously.');
      } else if (err.message?.includes('MENTOR_CAPACITY_EXCEEDED')) {
        setErrorMsg('Mentor capacity reached: This mentor has reached their maximum active mentees capacity.');
      } else if (err.message?.includes('SLOT_NOT_IN_AVAILABILITY')) {
        setErrorMsg('Selected slot falls outside the mentor configured availability window.');
      } else {
        setErrorMsg(err.message || 'Failed to schedule mentorship session.');
      }
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={open => !open && onClose()}>
      <SheetContent side="right" className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0">
        {/* Cal.com-Style Sheet Header */}
        <div className="p-6 border-b border-zinc-200/80 bg-zinc-50/50 space-y-3 flex-shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="mono" size="sm" className="bg-zinc-100 text-zinc-800 border-zinc-200 font-mono">
              Active Bookings: {activeBookingCount} / 2 Max
            </Badge>
            <Badge variant="mono" size="sm" className="bg-orange-50 text-[#D94E28] border-orange-200 font-mono">
              14-Day Booking Horizon
            </Badge>
          </div>

          <div>
            <SheetTitle className="text-xl font-heading font-semibold text-zinc-900 tracking-tight">
              Schedule Mentorship Session
            </SheetTitle>
            <SheetDescription className="text-xs text-zinc-500 font-sans mt-0.5">
              Select an open 45-minute calendar slot with {request.mentor?.full_name || 'Alumni Mentor'}.
            </SheetDescription>
          </div>

          {/* Timezone & 24h Advance Notice Indicator */}
          <div className="flex items-center justify-between text-xs text-zinc-500 pt-1 font-mono">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>Timezone: IST UTC+5:30</span>
            </span>
            <span className="text-[11px] text-zinc-400">
              Min 24h Advance Notice
            </span>
          </div>
        </div>

        {/* Sheet Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs sm:text-sm font-sans">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
              <span className="text-xs">{errorMsg}</span>
            </div>
          )}

          {/* Topic Summary */}
          <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-1">
            <span className="text-xs font-semibold text-zinc-700 uppercase tracking-wider block">
              Mentorship Topic:
            </span>
            <p className="text-xs text-zinc-900 font-medium">
              {request.topic}
            </p>
          </div>

          {/* Date Picker (Calendar Horizon) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              Select Date (Within 14-Day Horizon):
            </label>
            <input
              type="date"
              value={targetDateStr}
              min={defaultDateStr}
              max={maxHorizonDateStr}
              onChange={e => setTargetDateStr(e.target.value)}
              className="w-full px-3 py-2 text-sm text-zinc-900 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] bg-white transition-colors"
            />
          </div>

          {/* Slots Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
                Available 45-Minute Slots:
              </label>
              <span className="text-[11px] text-zinc-400 font-mono">
                Duration: 45m + 15m buffer
              </span>
            </div>

            {slotsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="w-full h-12 rounded-xl" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="p-6 rounded-xl bg-zinc-50 border border-zinc-200/80 text-center text-zinc-500 space-y-1">
                <p className="font-medium text-xs text-zinc-700">No open slots on this date.</p>
                <p className="text-[11px] text-zinc-400">
                  The mentor does not have active availability on this date or existing bookings reserve this window. Try selecting another date within the 14-day horizon.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
                {slots.map((slot, idx) => {
                  const isSelected = selectedSlot?.startIso === slot.startIso;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all duration-150 ease-spring active:scale-[0.99] ${
                        isSelected
                          ? 'bg-orange-50/80 border-[#D94E28] text-zinc-900 ring-2 ring-[#D94E28]/20 shadow-sm'
                          : 'bg-white border-zinc-200/80 hover:border-zinc-300 text-zinc-800 shadow-[0_1px_2px_rgba(15,23,42,0.02)]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <span className="font-mono text-xs font-semibold block text-zinc-900">
                          {slot.displayTime}
                        </span>
                        <span className="text-[10px] text-zinc-400 font-sans">
                          {slot.displayDate}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200/60">
                          +15m Mentor Buffer
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-[#D94E28]" strokeWidth={2} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cancellation Policy Reassurance */}
          <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-1.5 text-xs text-zinc-600 font-sans">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
              <span>Platform Scheduling Guarantees</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-zinc-500">
              <li>Sessions run for exactly 45 minutes with automatic 15-minute post-session buffer.</li>
              <li>Exclusion constraints prevent concurrent bookings across mentors and students.</li>
              <li>Free cancellation up to 24 hours before session start. Cancellations within 24h require a documented reason.</li>
            </ul>
          </div>
        </div>

        {/* Cal.com-Style Footer */}
        <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end gap-2 flex-shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={bookingLoading}
            className="text-xs"
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!selectedSlot || bookingLoading}
            onClick={handleBook}
            className="text-xs"
          >
            {bookingLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                Reserving Slot...
              </>
            ) : (
              'Confirm 45m Session'
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default BookingModal;
