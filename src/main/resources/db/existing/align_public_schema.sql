BEGIN;

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'STUDENT';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS onboarding_stage varchar(255);
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS age integer;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar varchar(255);
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS dyslexia boolean;

ALTER TABLE public.module
    ADD COLUMN IF NOT EXISTS creator_id bigint REFERENCES public.users (id);

COMMIT;
