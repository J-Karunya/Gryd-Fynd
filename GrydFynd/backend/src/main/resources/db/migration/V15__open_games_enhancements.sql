-- ============================================================
-- V15: Open Games Privacy, Host Controls, Venue Check-In & Match Feed
-- ============================================================

ALTER TABLE open_games
    ADD COLUMN IF NOT EXISTS share_host_phone BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS locked_by_host   BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS status_reason    VARCHAR(255);

ALTER TABLE open_game_participants
    ADD COLUMN IF NOT EXISTS checked_in    BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS open_game_messages (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_id         UUID         NOT NULL REFERENCES open_games(id) ON DELETE CASCADE,
    sender_user_id  UUID         NOT NULL REFERENCES users(id),
    sender_role     VARCHAR(20)  NOT NULL DEFAULT 'PLAYER',
    message         VARCHAR(500) NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_open_game_messages_game_time
    ON open_game_messages (game_id, created_at ASC);
