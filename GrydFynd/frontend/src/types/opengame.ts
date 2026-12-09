export type SkillLevel = 'ALL_LEVELS' | 'BEGINNER' | 'INTERMEDIATE' | 'COMPETITIVE';

export type OpenGameStatus = 'OPEN' | 'FULL' | 'CANCELLED' | 'COMPLETED';

export type ParticipantStatus =
  | 'CONFIRMED'
  | 'PENDING'
  | 'WAITLISTED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface OpenGameSummary {
  gameId: string;
  bookingId: string;
  bookingReference: string | null;
  venueId: string;
  venueName: string;
  city: string | null;
  groundId: string;
  groundName: string;
  sportName: string;
  title: string;
  description: string | null;
  skillLevel: SkillLevel;
  totalSpots: number;
  hostGroupSize: number;
  spotsAvailable: number;
  confirmedCount: number;
  pendingCount: number;
  waitlistCount: number;
  costSharePaise: number;
  costShareDisplay: string;
  autoApprove: boolean;
  status: OpenGameStatus;
  startTime: string;
  endTime: string;
  timezone: string;
  hostUserId: string;
  hostName: string;
  myStatus: ParticipantStatus | null;
  myRole: 'HOST' | 'PLAYER' | null;
  myGroupSize: number | null;
}

export interface OpenGameParticipant {
  participantId: string;
  userId: string;
  playerName: string;
  playerPhone: string | null;
  role: 'HOST' | 'PLAYER';
  groupSize: number;
  status: ParticipantStatus;
  note: string | null;
  joinedAt: string;
}

export interface OpenGameDetail {
  game: OpenGameSummary;
  participants: OpenGameParticipant[];
}

export interface OwnerOpenGame {
  gameId: string;
  bookingId: string;
  bookingReference: string | null;
  venueId: string;
  venueName: string;
  groundId: string;
  groundName: string;
  sportName: string;
  title: string;
  skillLevel: SkillLevel;
  hostName: string;
  hostPhone: string | null;
  totalSpots: number;
  confirmedPlayers: number;
  spotsAvailable: number;
  status: OpenGameStatus;
  startTime: string;
  endTime: string;
  timezone: string;
}

export interface CreateOpenGameInput {
  bookingId: string;
  title: string;
  description?: string;
  skillLevel: SkillLevel;
  totalSpots: number;
  hostGroupSize: number;
  costSharePaise: number;
  autoApprove: boolean;
}

export interface JoinOpenGameInput {
  groupSize: number;
  note?: string;
}
