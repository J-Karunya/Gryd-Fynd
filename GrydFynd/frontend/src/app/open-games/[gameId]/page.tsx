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
  withdrawFromOpenGame,
} from '@/lib/api/opengames';
import type { OpenGameDetail, SkillLevel } from '@/types/opengame';
import { CalendarIcon, MapPinIcon, PhoneIcon, UsersIcon } from '@/components/ui/Icons';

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

  const load = useCallback(async () => {
    if (!gameId) return;
    setLoading(true);
    const res = await fetchOpenGameDetail(gameId);
    if (res.ok && res.data) {
      setDetail(res.data);
      setError(null);
    } else if (!res.ok) {
      setError(res.error ?? 'Could not load Open Game.');
    }
    setLoading(false);
  }, [gameId]);

  useEffect(() => {
    load();
  }, [load]);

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
          : 'Added to the waitlist. You will be moved up if a spot opens.'
      );
      setNote('');
    } else if (!res.ok) {
      setError(res.error ?? 'Could not join game.');
    }
  };

  const handleDecision = async (participantId: string, approve: boolean) => {
    setActing(true);
    setError(null);
    const res = await decideOpenGameParticipant(gameId, participantId, approve);
    setActing(false);
    if (res.ok && res.data) {
      setDetail(res.data);
      setActionMsg(approve ? 'Player approved and added to roster.' : 'Request declined.');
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

  const game = detail?.game;
  const participants = detail?.participants ?? [];
  const isHost = Boolean(user && game && user.id === game.hostUserId);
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
              {/* Left 2 columns: Match Details + Roster */}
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
                          : game.status === 'FULL'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {game.status}
                    </span>
                  </div>

                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">{game.title}</h1>
                    <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                      <div className="flex items-center gap-2">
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

                {/* Pending Requests (visible to Host or requester) */}
                {pendingList.length > 0 && (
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
                            {p.note && <p className="text-xs text-slate-600 mt-0.5">{p.note}</p>}
                          </div>
                          {isHost && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={acting || game.spotsAvailable < p.groupSize}
                                onClick={() => handleDecision(p.participantId, true)}
                                className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={acting}
                                onClick={() => handleDecision(p.participantId, false)}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                Decline
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Confirmed Roster */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                      <UsersIcon className="w-4 h-4 text-slate-500" />
                      Confirmed Squad ({game.confirmedCount} players)
                    </h2>
                  </div>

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
                          </div>
                          {p.note && p.role !== 'HOST' && (
                            <p className="text-xs text-slate-500 mt-0.5">{p.note}</p>
                          )}
                        </div>
                        {p.playerPhone && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                            <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                            {p.playerPhone}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {waitlistList.length > 0 && (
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

                    <Link
                      href={`/bookings/${game.bookingId}`}
                      className="block w-full text-center rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Turf Booking
                    </Link>

                    {game.status !== 'CANCELLED' && (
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
                      Sign in with a Player account to reserve {game.spotsAvailable > 0 ? 'one or more spots' : 'a waitlist spot'} and coordinate with {game.hostName}.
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
                    <p className="text-xs text-slate-600">
                      You are currently signed in to a Facility Partner workspace. Use a Player account to join matches.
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
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Players Joining (Including You)
                      </label>
                      <select
                        value={groupSize}
                        onChange={(e) => setGroupSize(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                      >
                        {Array.from(
                          { length: Math.min(6, Math.max(1, game.totalSpots - game.hostGroupSize)) },
                          (_, i) => i + 1
                        ).map((n) => (
                          <option key={n} value={n}>
                            {n === 1 ? 'Just me (1 player)' : `Me + ${n - 1} (${n} players)`}
                          </option>
                        ))}
                      </select>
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

                    <button
                      type="submit"
                      disabled={acting}
                      className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      {acting
                        ? 'Submitting...'
                        : game.spotsAvailable < groupSize
                        ? 'Join Waitlist'
                        : game.autoApprove
                        ? 'Confirm My Spot'
                        : 'Request to Join'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3">
                      <div className="text-xs font-semibold text-brand-800 uppercase tracking-wider">
                        Your Status: {game.myStatus}
                      </div>
                      <p className="text-xs text-slate-700 mt-1">
                        {game.myStatus === 'CONFIRMED'
                          ? `Confirmed for ${game.myGroupSize ?? 1} spot(s). Contact numbers are now shared in the roster.`
                          : game.myStatus === 'PENDING'
                          ? 'Waiting for the host to review your request.'
                          : 'You are on the waitlist and will be promoted if spots open up.'}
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
