export type SkillLevel = 'ALL_LEVELS' | 'BEGINNER' | 'INTERMEDIATE' | 'COMPETITIVE';

export type OpenGameStatus = 'OPEN' | 'FULL' | 'CLOSED' | 'CANCELLED' | 'COMPLETED';

export type ParticipantStatus =
  | 'CONFIRMED'
  | 'PENDING'
  | 'WAITLISTED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface OpenGameSummary {
  gameId: string;
  bookingId: string | null;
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
  shareHostPhone: boolean;
  lockedByHost: boolean;
  statusReason: string | null;
  status: OpenGameStatus;
  startTime: string;
  endTime: string;
  timezone: string;
  hostUserId: string | null;
  hostName: string;
  hostPhone: string | null;
  myStatus: ParticipantStatus | null;
  myRole: 'HOST' | 'PLAYER' | null;
  myGroupSize: number | null;
}

export interface OpenGameParticipant {
  participantId: string;
  userId: string | null;
  playerName: string;
  playerPhone: string | null;
  role: 'HOST' | 'PLAYER';
  groupSize: number;
  status: ParticipantStatus;
  note: string | null;
  checkedIn: boolean;
  checkedInAt: string | null;
  joinedAt: string;
}

export interface OpenGameMessageItem {
  messageId: string;
  senderUserId: string | null;
  senderName: string;
  senderRole: 'HOST' | 'PLAYER' | 'VENUE_STAFF';
  message: string;
  createdAt: string;
  mine: boolean;
}

export interface OpenGameDetail {
  game: OpenGameSummary;
  participants: OpenGameParticipant[];
  messages: OpenGameMessageItem[];
  viewerIsHost: boolean;
  viewerIsConfirmed: boolean;
  viewerCanSeeRoster: boolean;
  viewerCanSeeContacts: boolean;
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
  pendingRequests: number;
  checkedInPlayers: number;
  spotsAvailable: number;
  costShareDisplay: string;
  autoApprove: boolean;
  statusReason: string | null;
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
  shareHostPhone?: boolean;
}

export interface UpdateOpenGameInput {
  title?: string;
  description?: string;
  skillLevel?: SkillLevel;
  totalSpots?: number;
  costSharePaise?: number;
  autoApprove?: boolean;
  shareHostPhone?: boolean;
  lockedByHost?: boolean;
}

export interface JoinOpenGameInput {
  groupSize: number;
  note?: string;
}
