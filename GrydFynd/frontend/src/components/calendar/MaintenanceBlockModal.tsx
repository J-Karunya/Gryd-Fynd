'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createMaintenanceBlock } from '@/lib/api/maintenance';
import type { CalendarGround } from '@/types/calendar';
import { toVenueIsoDateTime } from '@/lib/calendar/timezone';

interface MaintenanceBlockModalProps {
  open: boolean;
  grounds: CalendarGround[];
  venueTimezone: string;
  initialGroundId?: string;
  initialDateStr: string;
  initialStartHHmm?: string;
  initialEndHHmm?: string;
  onClose: () => void;
  onCreated: () => void;
}

export function MaintenanceBlockModal({
  open,
  grounds,
  venueTimezone,
  initialGroundId,
  initialDateStr,
  initialStartHHmm = '14:00',
  initialEndHHmm = '16:00',
  onClose,
  onCreated,
}: MaintenanceBlockModalProps) {
  const [groundId, setGroundId] = useState(initialGroundId || grounds[0]?.groundId || '');
  const [dateStr, setDateStr] = useState(initialDateStr);
  const [startTime, setStartTime] = useState(initialStartHHmm);
  const [endTime, setEndTime] = useState(initialEndHHmm);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setGroundId(initialGroundId || grounds[0]?.groundId || '');
      setDateStr(initialDateStr);
      setStartTime(initialStartHHmm);
      setEndTime(initialEndHHmm);
      setReason('');
      setNotes('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [open, initialGroundId, initialDateStr, initialStartHHmm, initialEndHHmm, grounds]);

  const durationMinutes = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
  }, [startTime, endTime]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!groundId) {
      setError('Please select a ground.');
      return;
    }
    if (durationMinutes <= 0) {
      setError('End time must be strictly after start time.');
      return;
    }
    if (!reason.trim()) {
      setError('Please enter a maintenance reason.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const startIso = toVenueIsoDateTime(dateStr, startTime, venueTimezone);
    const endIso = toVenueIsoDateTime(dateStr, endTime, venueTimezone);

    const res = await createMaintenanceBlock(groundId, {
      startTime: startIso,
      endTime: endIso,
      reason: reason.trim(),
      notes: notes.trim() || undefined,
    });

    if (res.ok) {
      setIsSubmitting(false);
      onCreated();
      onClose();
    } else {
      setError(
        res.status === 409
          ? `Slot conflict: ${res.error}. Existing bookings were not modified.`
          : res.error || 'Failed to schedule maintenance block.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Schedule Maintenance Block"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-gray-200">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Schedule Maintenance Block</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Timezone: <span className="font-semibold text-gray-700">{venueTimezone}</span> • Blocks slot across all channels
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label htmlFor="maint-ground" className="block text-xs font-semibold text-gray-700 mb-1">
              Ground / Court
            </label>
            <select
              id="maint-ground"
              value={groundId}
              onChange={(e) => setGroundId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {grounds.map((g) => (
                <option key={g.groundId} value={g.groundId}>
                  {g.name} ({g.sportName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="maint-date" className="block text-xs font-semibold text-gray-700 mb-1">
                Date
              </label>
              <input
                id="maint-date"
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="maint-start" className="block text-xs font-semibold text-gray-700 mb-1">
                Start
              </label>
              <input
                id="maint-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="maint-end" className="block text-xs font-semibold text-gray-700 mb-1">
                End
              </label>
              <input
                id="maint-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2 border border-gray-200 flex items-center justify-between">
            <span>Selected Duration:</span>
            <span className="font-bold text-gray-900">
              {durationMinutes > 0 ? `${durationMinutes} minutes` : 'Invalid interval'}
            </span>
          </div>

          <div>
            <label htmlFor="maint-reason" className="block text-xs font-semibold text-gray-700 mb-1">
              Reason *
            </label>
            <input
              id="maint-reason"
              type="text"
              required
              maxLength={200}
              placeholder="e.g. Turf surface repair, Floodlight replacement"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="maint-notes" className="block text-xs font-semibold text-gray-700 mb-1">
              Operational Notes (optional)
            </label>
            <textarea
              id="maint-notes"
              rows={2}
              maxLength={2000}
              placeholder="Internal notes for venue staff"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-lg border border-gray-300 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Create Maintenance Block'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
