-- F80 : preuve d'acceptation des textes juridiques (base de l'établissement).
--
-- POURQUOI CETTE MIGRATION EXISTE
-- Une clause d'acceptation n'est opposable que si l'on peut démontrer QUI a accepté,
-- QUOI (quelle version), et QUAND. Sans ces trois éléments, l'éditeur ne peut pas
-- prouver le consentement et les conditions générales deviennent inopposables.
-- On conserve donc la version acceptée et l'horodatage serveur (jamais l'horodatage
-- du navigateur, qui est modifiable).
--
-- L'adresse IP n'est PAS stockée ici : elle figure déjà dans le journal d'audit
-- (`audit_log`), avec la même finalité. La dupliquer multiplierait la donnée
-- personnelle sans utilité probante supplémentaire — contraire au principe de
-- minimisation (art. 5 loi n° 2004-63 ; art. 5-1-c RGPD).
--
-- Les colonnes sont nullables : les comptes créés AVANT cette migration n'ont pas
-- d'acceptation enregistrée. L'application ne la leur réclame pas rétroactivement
-- pour ne pas bloquer un accès en cours d'année ; elle la réclame à la prochaine
-- acceptation explicite.

ALTER TABLE public.user_accounts
  ADD COLUMN IF NOT EXISTS terms_version     TEXT,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;

COMMENT ON COLUMN public.user_accounts.terms_version     IS 'Version des textes juridiques acceptée (ex. 2026-11-28)';
COMMENT ON COLUMN public.user_accounts.terms_accepted_at IS 'Horodatage serveur de l''acceptation';

-- Recherche des comptes sans acceptation (audit de conformité)
CREATE INDEX IF NOT EXISTS idx_user_accounts_terms
  ON public.user_accounts (terms_accepted_at)
  WHERE terms_accepted_at IS NULL;
