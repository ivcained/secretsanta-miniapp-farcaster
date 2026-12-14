-- NS IRL support: a chain can be marked NS-only, and a user can flip the
-- NS IRL switch on their profile (self-declared, no badge verification).

ALTER TABLE gift_chains ADD COLUMN IF NOT EXISTS is_ns BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ns_mode BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_gift_chains_is_ns ON gift_chains(is_ns);
