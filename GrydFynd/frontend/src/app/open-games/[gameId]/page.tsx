'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import { useAuth } from '@/hooks/useAuth';
import { hasPlayerAccess } from '@/lib/auth/roles';
import {
  cancelOpenGame,
  decideOpenGameParticipant,
  fetchOpenGameDetail,
  joinOpenGame,
  postOpenGameMessage,
  updateOpenGame,
  withdrawFromOpenGame,
} from '@/lib/api/opengames';
import type { OpenGameDetail, SkillLevel } from '@/types/opengame';
import { CalendarIcon, MapPinIcon, PhoneIcon, ShieldCheckIcon, UsersIcon } from '@/components/ui/Icons';

const SKILL_LABEL: Record<SkillLevel, string> = {
  ALL_LEVELS: 'All Levels',
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  COMPETITIVE: 'Competitive',
};

function formatDateTimeRange(startIso: string, endIso: string, tz?: string) {
  const zone = tz || 'Asia/Kolkata';
  const d = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: zone,
  }).format(new Date(startIso));
  const t = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
  });
  return `${d} · ${t.format(new Date(startIso))} – ${t.format(new Date(endIso))}`;
}

function formatMsgTime(iso: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export default function OpenGameLobbyPage() {
  const params = useParams();
  const gameId = params.gameId as string;
  const { user, isAuthenticated } = useAuth();
  const isPlayer = isAuthenticated && hasPlayerAccess(user);

  const [detail, setDetail] = useState<OpenGameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const [groupSize, setGroupSize] = useState(1);
  const [note, setNote] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);

  // Host Edit Controls
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editSkill, setEditSkill] = useState<SkillLevel>('ALL_LEVELS');
  const [editTotalSpots, setEditTotalSpots] = useState(10);
  const [editCostInr, setEditCostInr] = useState('0');
  const [editAutoApprove, setEditAutoApprove] = useState(true);
  const [editShareHostPhone, setEditShareHostPhone] = useState(false);

  // Coordination Feed
  const [chatText, setChatText] = useState('');

  const syncEditFields = useCallback((d: OpenGameDetail) => {
    setEditTitle(d.game.title);
    setEditDescription(d.game.description ?? '');
    setEditSkill(d.game.skillLevel);
    setEditTotalSpots(d.game.totalSpots);
    setEditCostInr(String(Math.round(d.game.costSharePaise / 100)));
    setEditAutoApprove(d.game.autoApprove);
    setEditShareHostPhone(d.game.shareHostPhone);
  }, []);

  const load = useCallback(async () => {
    if (!gameId) return;
    setLoading(true);
    const res = await fetchOpenGameDetail(gameId);
    if (res.ok && res.data) {
      setDetail(res.data);
      syncEditFields(res.data);
      setError(null);
    } else if (!res.ok) {
      setError(res.error ?? 'Could not load Open Game.');
    }
    setLoading(false);
  }, [gameId, syncEditFields]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!detail?.game) return;
    const cap =
      detail.game.spotsAvailable > 0
        ? detail.game.spotsAvailable
        : Math.min(4, Math.max(1, detail.game.totalSpots - detail.game.hostGroupSize));
    if (groupSize > cap) {
      setGroupSize(Math.max(1, cap));
    }
  }, [detail?.game, groupSize]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setActing(true);
    setActionMsg(null);
    setError(null);
    const res = await joinOpenGame(gameId, {
      groupSize,
      note: note.trim() || undefined,
    });
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      const st = res.data.game.myStatus;
      setActionMsg(
        st === 'CONFIRMED'
          ? 'Your spot is confirmed on the squad.'
          : st === 'PENDING'
          ? 'Your request has been sent to the host for approval.'
          : 'Added to the waitlist. You will be promoted automatically if a spot opens.'
      );
      setNote('');
    } else if (!res.ok) {
      setError(res.error ?? 'Could not join game.');
    }
  };

  const handleDecision = async (participantId: string, approve: boolean, label?: string) => {
    setActing(true);
    setError(null);
    const res = await decideOpenGameParticipant(gameId, participantId, approve);
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      setActionMsg(label ?? (approve ? 'Player approved and added to roster.' : 'Player removed from roster.'));
    } else if (!res.ok) {
      setError(res.error ?? 'Action failed.');
    }
  };

  const handleWithdraw = async () => {
    setActing(true);
    setError(null);
    const res = await withdrawFromOpenGame(gameId);
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      setActionMsg('You have left this Open Game.');
    } else if (!res.ok) {
      setError(res.error ?? 'Could not withdraw.');
    }
  };

  const handleCancelGame = async () => {
    setActing(true);
    setError(null);
    const res = await cancelOpenGame(gameId);
    setActing(false);
    setConfirmCancel(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      setActionMsg('Open Game cancelled.');
    } else if (!res.ok) {
      setError(res.error ?? 'Could not cancel Open Game.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActing(true);
    setError(null);
    const res = await updateOpenGame(gameId, {
      title: editTitle.trim(),
      description: editDescription.trim(),
      skillLevel: editSkill,
      totalSpots: editTotalSpots,
      costSharePaise: Math.max(0, Math.round(Number(editCostInr || '0') * 100)),
      autoApprove: editAutoApprove,
      shareHostPhone: editShareHostPhone,
    });
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      syncEditFields(res.data);
      setEditing(false);
      setActionMsg('Match settings updated.');
    } else if (!res.ok) {
      setError(res.error ?? 'Failed to update match settings.');
    }
  };

  const handleToggleLock = async () => {
    if (!detail) return;
    setActing(true);
    setError(null);
    const res = await updateOpenGame(gameId, {
      lockedByHost: !detail.game.lockedByHost,
    });
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      setActionMsg(res.data.game.lockedByHost ? 'Registrations paused.' : 'Registrations reopened.');
    } else if (!res.ok) {
      setError(res.error ?? 'Failed to update registration status.');
    }
  };

  const handlePostMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setActing(true);
    setError(null);
    const res = await postOpenGameMessage(gameId, chatText.trim());
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      setChatText('');
    } else if (!res.ok) {
      setError(res.error ?? 'Could not send message.');
    }
  };

  const game = detail?.game;
  const participants = detail?.participants ?? [];
  const messages = detail?.messages ?? [];
  const isHost = Boolean(detail?.viewerIsHost);
  const canSeeRoster = Boolean(detail?.viewerCanSeeRoster);
  const confirmedList = participants.filter((p) => p.status === 'CONFIRMED');
  const pendingList = participants.filter((p) => p.status === 'PENDING');
  const waitlistList = participants.filter((p) => p.status === 'WAITLISTED');
  const canJoin =
    Boolean(isPlayer && game && !isHost) &&
    (game?.status === 'OPEN' || game?.status === 'FULL') &&
    (!game?.myStatus || game.myStatus === 'WITHDRAWN' || game.myStatus === 'REJECTED');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />

      <main className="flex-1 py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link href="/open-games" className="font-semibold text-brand-700 hover:underline">
              Open Games
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-medium truncate">
              {game?.title ?? 'Match Lobby'}
            </span>
          </div>

          {loading ? (
            <div className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          ) : error && !game ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {error}
            </div>
          ) : game ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Left 2 columns: Match Details + Roster + Coordination Feed */}
              <div className="lg:col-span-2 space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-brand-50 px-3 py-0.5 text-xs font-semibold text-brand-700 border border-brand-200">
                        {game.sportName}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-700">
                        {SKILL_LABEL[game.skillLevel]}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-600">
                        {game.autoApprove ? 'Instant Join' : 'Host Approval Required'}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                        game.status === 'OPEN'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : game.status === 'FULL' || game.status === 'CLOSED'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : game.status === 'COMPLETED'
                          ? 'bg-slate-100 text-slate-700 border border-slate-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {game.status === 'CLOSED' ? 'PAUSED' : game.status}
                    </span>
                  </div>

                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">{game.title}</h1>
                    <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MapPinIcon className="w-4 h-4 text-slate-400" />
                        <Link
                          href={`/venues/${game.venueId}`}
                          className="font-semibold text-slate-800 hover:text-brand-700"
                        >
                          {game.venueName}
                        </Link>
                        {game.city && <span>· {game.city}</span>}
                        <span className="text-slate-400">({game.groundName})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4 text-slate-400" />
                        <span>{formatDateTimeRange(game.startTime, game.endTime, game.timezone)}</span>
                      </div>
                    </div>
                  </div>

                  {game.statusReason && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
                      Status note: {game.statusReason}
                    </div>
                  )}

                  {game.description && (
                    <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-sm text-slate-700 leading-relaxed">
                      {game.description}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <div className="text-xs text-slate-500">Confirmed Squad</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {game.confirmedCount} / {game.totalSpots}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Open Spots</div>
                      <div className="text-base font-bold text-brand-700 mt-0.5">
                        {game.spotsAvailable} left
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Cost Share</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">
                        {game.costShareDisplay}
                      </div>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {actionMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                    {actionMsg}
                  </div>
                )}

                {/* Host Edit Form */}
                {isHost && editing && (
                  <form
                    onSubmit={handleSaveSettings}
                    className="rounded-2xl border border-brand-200 bg-white p-5 shadow-xs space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">Edit Match Details</h2>
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={140}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Skill</label>
                        <select
                          value={editSkill}
                          onChange={(e) => setEditSkill(e.target.value as SkillLevel)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          <option value="ALL_LEVELS">All Levels</option>
                          <option value="BEGINNER">Beginner</option>
                          <option value="INTERMEDIATE">Intermediate</option>
                          <option value="COMPETITIVE">Competitive</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Total Spots</label>
                        <input
                          type="number"
                          min={Math.max(2, game.confirmedCount)}
                          max={30}
                          value={editTotalSpots}
                          onChange={(e) => setEditTotalSpots(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Cost Share (₹)</label>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={editCostInr}
                          onChange={(e) => setEditCostInr(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Match Notes</label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4 text-xs text-slate-700">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editAutoApprove}
                          onChange={(e) => setEditAutoApprove(e.target.checked)}
                          className="rounded border-slate-300 text-brand-600"
                        />
                        Instant join confirmation
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editShareHostPhone}
                          onChange={(e) => setEditShareHostPhone(e.target.checked)}
                          className="rounded border-slate-300 text-brand-600"
                        />
                        Share my phone with confirmed squad
                      </label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="submit"
                        disabled={acting}
                        className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}

                {/* Pending Requests (Host Only) */}
                {isHost && pendingList.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs space-y-3">
                    <h2 className="text-sm font-bold text-slate-900">
                      Pending Join Requests ({pendingList.length})
                    </h2>
                    <div className="divide-y divide-slate-100">
                      {pendingList.map((p) => (
                        <div key={p.participantId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {p.playerName}{' '}
                              <span className="text-xs font-medium text-slate-500">
                                ({p.groupSize} {p.groupSize === 1 ? 'player' : 'players'})
                              </span>
                            </div>
                            {p.playerPhone && (
                              <div className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                                <PhoneIcon className="w-3 h-3 text-slate-400" />
                                {p.playerPhone}
                              </div>
                            )}
                            {p.note && <p className="text-xs text-slate-600 mt-0.5">{p.note}</p>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={acting || game.spotsAvailable < p.groupSize}
                              onClick={() => handleDecision(p.participantId, true, 'Player approved and added to squad.')}
                              className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={acting}
                              onClick={() => handleDecision(p.participantId, false, 'Join request declined.')}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Squad Roster (Privacy Scoped) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                      <UsersIcon className="w-4 h-4 text-slate-500" />
                      Squad Roster ({game.confirmedCount} of {game.totalSpots} filled)
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <ShieldCheckIcon className="w-3.5 h-3.5 text-brand-600" />
                      {isHost
                        ? 'Host view'
                        : canSeeRoster
                        ? 'Teammate contacts protected'
                        : 'Privacy protected'}
                    </span>
                  </div>

                  {!canSeeRoster ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 space-y-2">
                      <div className="text-sm font-semibold text-slate-900">
                        Hosted by {game.hostName}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {game.confirmedCount} player(s) are currently confirmed for this slot. Participant details and the match coordination feed are private and unlock only once your spot is confirmed.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {confirmedList.map((p) => (
                        <div key={p.participantId} className="py-3 flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {p.playerName}
                              </span>
                              {p.role === 'HOST' && (
                                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 border border-brand-200">
                                  Host
                                </span>
                              )}
                              <span className="text-xs font-medium text-slate-500">
                                {p.groupSize} {p.groupSize === 1 ? 'spot' : 'spots'}
                              </span>
                              {p.checkedIn && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                                  Checked In
                                </span>
                              )}
                            </div>
                            {p.note && p.role !== 'HOST' && (
                              <p className="text-xs text-slate-500 mt-0.5">{p.note}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {p.playerPhone && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                                <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                                {p.playerPhone}
                              </span>
                            )}
                            {isHost && p.role !== 'HOST' && (
                              <button
                                type="button"
                                disabled={acting}
                                onClick={() =>
                                  handleDecision(
                                    p.participantId,
                                    false,
                                    `${p.playerName} removed from squad.`
                                  )
                                }
                                className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Match Coordination Chat (Host & Confirmed Players Only) */}
                {canSeeRoster && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        Match Coordination Feed
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Coordinate arrival, equipment, or turf instructions privately without sharing phone numbers.
                      </p>
                    </div>

                    {messages.length === 0 ? (
                      <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
                        No updates yet. Post an introductory note for your squad below.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {messages.map((m) => (
                          <div
                            key={m.messageId}
                            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                              m.senderRole === 'VENUE_STAFF'
                                ? 'border-blue-200 bg-blue-50/70'
                                : m.mine
                                ? 'border-brand-200 bg-brand-50/60'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-semibold text-slate-900">
                                {m.senderName}
                                {m.senderRole === 'HOST' && (
                                  <span className="ml-1.5 text-[10px] font-semibold text-brand-700 uppercase">
                                    Host
                                  </span>
                                )}
                                {m.senderRole === 'VENUE_STAFF' && (
                                  <span className="ml-1.5 text-[10px] font-semibold text-blue-700 uppercase">
                                    Venue
                                  </span>
                                )}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {formatMsgTime(m.createdAt)}
                              </span>
                            </div>
                            <p className="text-slate-700 leading-relaxed">{m.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {game.status !== 'CANCELLED' && (
                      <form onSubmit={handlePostMessage} className="flex gap-2">
                        <input
                          type="text"
                          maxLength={500}
                          value={chatText}
                          onChange={(e) => setChatText(e.target.value)}
                          placeholder="Write an update for the squad..."
                          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={acting || !chatText.trim()}
                          className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                        >
                          Send
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {isHost && waitlistList.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5">
                    <h2 className="text-sm font-bold text-slate-900">
                      Waitlist ({waitlistList.length})
                    </h2>
                    <div className="divide-y divide-slate-100 text-xs">
                      {waitlistList.map((p) => (
                        <div key={p.participantId} className="py-2 flex items-center justify-between">
                          <span className="font-medium text-slate-800">
                            {p.playerName} ({p.groupSize} {p.groupSize === 1 ? 'spot' : 'spots'})
                          </span>
                          <span className="text-slate-500">Waitlisted</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column: Join / Manage Action Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                {isHost ? (
                  <>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                        Host Controls
                      </div>
                      <h2 className="text-base font-bold text-slate-900 mt-1">
                        You are hosting this match
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {game.bookingReference
                          ? `Backed by confirmed booking ${game.bookingReference}.`
                          : 'Backed by your confirmed venue slot.'}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {game.status !== 'CANCELLED' && game.status !== 'COMPLETED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditing((v) => !v)}
                            className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                          >
                            {editing ? 'Close Editor' : 'Edit Match Details'}
                          </button>

                          <button
                            type="button"
                            disabled={acting}
                            onClick={handleToggleLock}
                            className="w-full rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            {game.lockedByHost ? 'Reopen Joins' : 'Pause New Joins'}
                          </button>
                        </>
                      )}

                      {game.bookingId && (
                        <Link
                          href={`/bookings/${game.bookingId}`}
                          className="block w-full text-center rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          View Turf Booking
                        </Link>
                      )}
                    </div>

                    {game.status !== 'CANCELLED' && game.status !== 'COMPLETED' && (
                      confirmCancel ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-2.5">
                          <p className="text-xs text-red-800 font-medium">
                            Cancel this Open Game invite? Your underlying turf reservation stays active.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={acting}
                              onClick={handleCancelGame}
                              className="flex-1 rounded-lg bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Confirm Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancel(false)}
                              className="flex-1 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700"
                            >
                              Keep Game
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(true)}
                          className="w-full rounded-xl border border-red-200 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                        >
                          Cancel Open Game
                        </button>
                      )
                    )}
                  </>
                ) : !isAuthenticated ? (
                  <div className="space-y-3">
                    <h2 className="text-base font-bold text-slate-900">Want to play?</h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Sign in with a Player account to reserve {game.spotsAvailable > 0 ? 'one or more spots' : 'a waitlist spot'} at {game.venueName}.
                    </p>
                    <Link
                      href={`/login?role=player&next=/open-games/${game.gameId}`}
                      className="block w-full text-center rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                    >
                      Sign in as Player to Join
                    </Link>
                  </div>
                ) : !isPlayer ? (
                  <div className="space-y-2">
                    <h2 className="text-base font-bold text-slate-900">Player Participation</h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      You are signed in to a Facility Partner workspace. Use <Link href="/owner/open-games" className="font-semibold text-brand-700 underline">Owner Open Games</Link> to manage venue matches and player check-ins.
                    </p>
                  </div>
                ) : canJoin ? (
                  <form onSubmit={handleJoin} className="space-y-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {game.spotsAvailable > 0 ? 'Join This Open Game' : 'Join the Waitlist'}
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {game.costSharePaise === 0
                          ? 'Host has covered the turf booking.'
                          : `Suggested split: ${game.costShareDisplay} per player settled on court.`}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                          Players Joining (Including You)
                        </label>
                        <span className="text-[11px] font-medium text-slate-500">
                          {game.spotsAvailable > 0
                            ? `${game.spotsAvailable} of ${game.totalSpots} left`
                            : 'Waitlist open'}
                        </span>
                      </div>
                      {(() => {
                        const maxOptionCount =
                          game.spotsAvailable > 0
                            ? Math.min(20, game.spotsAvailable)
                            : Math.min(4, Math.max(1, game.totalSpots - game.hostGroupSize));
                        return (
                          <select
                            value={groupSize}
                            onChange={(e) => setGroupSize(Number(e.target.value))}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                          >
                            {Array.from({ length: maxOptionCount }, (_, i) => i + 1).map((n) => (
                              <option key={n} value={n}>
                                {n === 1 ? 'Just me (1 player)' : `Me + ${n - 1} (${n} players)`}
                                {game.spotsAvailable === 0 ? ' · Waitlist' : ''}
                              </option>
                            ))}
                          </select>
                        );
                      })()}
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {game.spotsAvailable > 0
                          ? `${game.confirmedCount} of ${game.totalSpots} spots already filled — up to ${game.spotsAvailable} player(s) can join now.`
                          : `All ${game.totalSpots} spots are currently filled. Join the waitlist to be added automatically if a spot opens.`}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Quick Note for Host (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={255}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Position, skill level, or gear info"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                      />
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Privacy: your contact number is shared only with the host and venue check-in desk, never with other players.
                    </p>

                    <button
                      type="submit"
                      disabled={acting}
                      className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      {acting
                        ? 'Submitting...'
                        : game.spotsAvailable === 0
                        ? 'Join Waitlist'
                        : game.autoApprove
                        ? 'Confirm My Spot'
                        : 'Request to Join'}
                    </button>
                  </form>
                ) : game.myStatus ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3">
                      <div className="text-xs font-semibold text-brand-800 uppercase tracking-wider">
                        Your Status: {game.myStatus}
                      </div>
                      <p className="text-xs text-slate-700 mt-1">
                        {game.myStatus === 'CONFIRMED'
                          ? `Confirmed for ${game.myGroupSize ?? 1} spot(s). Use the match feed to coordinate with your squad.`
                          : game.myStatus === 'PENDING'
                          ? 'Waiting for the host to review your request.'
                          : 'You are on the waitlist and will be promoted automatically if spots open.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={acting}
                      onClick={handleWithdraw}
                      className="w-full rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Leave Open Game
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                    This Open Game is currently {game.status.toLowerCase()}.
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
