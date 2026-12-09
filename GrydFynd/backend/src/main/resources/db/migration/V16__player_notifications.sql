-- ============================================================
-- V16: Player Notifications, Pre-Slot Reminders & Attendance Confirmation
-- ============================================================

ALTER TABLE booking_details
    ADD COLUMN IF NOT EXISTS attendance_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS attendance_confirmed_at TIMESTAMPTZ;

ALTER TABLE open_game_participants
    DROP CONSTRAINT IF EXISTS chk_participant_group_size,
    ADD CONSTRAINT chk_participant_group_size CHECK (group_size >= 1 AND group_size <= 20);

CREATE TABLE IF NOT EXISTS notifications (
    id                           UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category                     VARCHAR(40)  NOT NULL,
    title                        VARCHAR(160) NOT NULL,
    message                      TEXT         NOT NULL,
    booking_id                   UUID         REFERENCES booking_details(id) ON DELETE CASCADE,
    open_game_id                 UUID         REFERENCES open_games(id) ON DELETE CASCADE,
    action_url                   VARCHAR(255),
    is_read                      BOOLEAN      NOT NULL DEFAULT FALSE,
    requires_attendance_response BOOLEAN      NOT NULL DEFAULT FALSE,
    attendance_response          VARCHAR(30),
    responded_at                 TIMESTAMPTZ,
    dedup_key                    VARCHAR(150) UNIQUE,
    created_at                   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read_time
    ON notifications (user_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_booking
    ON notifications (booking_id)
    WHERE booking_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_open_game
    ON notifications (open_game_id)
    WHERE open_game_id IS NOT NULL;
