-- ============================================================
-- V14: Open Games & Social Matchmaking
-- Players can host Open Games on confirmed turf bookings and
-- invite individual players or small groups to join.
-- ============================================================

CREATE TABLE IF NOT EXISTS open_games (
    id                    UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id            UUID         NOT NULL UNIQUE REFERENCES booking_details(id) ON DELETE CASCADE,
    tenant_id             UUID         NOT NULL REFERENCES tenants(id),
    venue_id              UUID         NOT NULL REFERENCES venues(id),
    ground_id             UUID         NOT NULL REFERENCES grounds(id),
    host_user_id          UUID         NOT NULL REFERENCES users(id),
    sport_id              UUID         NOT NULL REFERENCES sports(id),
    title                 VARCHAR(140) NOT NULL,
    description           TEXT,
    skill_level           VARCHAR(30)  NOT NULL DEFAULT 'ALL_LEVELS',
    total_spots           INTEGER      NOT NULL,
    host_group_size       INTEGER      NOT NULL DEFAULT 1,
    spots_available       INTEGER      NOT NULL,
    cost_share_paise      INTEGER      NOT NULL DEFAULT 0,
    auto_approve          BOOLEAN      NOT NULL DEFAULT TRUE,
    status                VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    start_time            TIMESTAMPTZ  NOT NULL,
    end_time              TIMESTAMPTZ  NOT NULL,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_open_game_spots CHECK (total_spots >= 2 AND host_group_size >= 1 AND host_group_size < total_spots AND spots_available >= 0 AND spots_available <= total_spots),
    CONSTRAINT chk_open_game_cost  CHECK (cost_share_paise >= 0),
    CONSTRAINT chk_open_game_time  CHECK (start_time < end_time)
);

CREATE INDEX IF NOT EXISTS idx_open_games_status_time
    ON open_games (status, start_time ASC);

CREATE INDEX IF NOT EXISTS idx_open_games_tenant_time
    ON open_games (tenant_id, start_time ASC);

CREATE INDEX IF NOT EXISTS idx_open_games_host
    ON open_games (host_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS open_game_participants (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_id     UUID        NOT NULL REFERENCES open_games(id) ON DELETE CASCADE,
    user_id     UUID        NOT NULL REFERENCES users(id),
    role        VARCHAR(20) NOT NULL DEFAULT 'PLAYER',
    group_size  INTEGER     NOT NULL DEFAULT 1,
    status      VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
    note        VARCHAR(255),
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_participant_group_size CHECK (group_size >= 1 AND group_size <= 10),
    UNIQUE (game_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_open_game_participants_game_status
    ON open_game_participants (game_id, status, joined_at ASC);

CREATE INDEX IF NOT EXISTS idx_open_game_participants_user
    ON open_game_participants (user_id, joined_at DESC);
