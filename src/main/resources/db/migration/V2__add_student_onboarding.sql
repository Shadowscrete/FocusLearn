ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_stage varchar(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS age integer;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar varchar(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS dyslexia boolean;
