BEGIN;

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'STUDENT';

ALTER TABLE public.module
    ADD COLUMN IF NOT EXISTS creator_id bigint REFERENCES public.users (id);

COMMIT;
