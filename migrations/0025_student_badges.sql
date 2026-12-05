-- F84 : badges d'effort (symboliques) — mémoire des badges DÉJÀ décernés.
--
-- POURQUOI CETTE TABLE EXISTE
-- Les badges ne sont pas une donnée saisie : ils se CALCULENT à partir de données
-- déjà présentes (présences, devoirs rendus, exercices terminés, évaluations passées).
-- On pourrait donc les recalculer à chaque affichage, sans rien stocker.
-- Mais deux choses seraient alors impossibles :
--   1. « earned_at » resterait la date de la dernière consultation, pas la date réelle
--      d'obtention — un élève verrait son badge changer de date chaque jour ;
--   2. on ne pourrait pas distinguer un badge NOUVEAU (jamais vu) d'un badge ancien,
--      donc aucun accroche visuel à la première obtention.
-- Cette table est donc un JOURNAL D'OBTENTION, pas une source de vérité : la règle
-- d'attribution reste dans le code (src/lib/badges.ts). Supprimer une ligne ici ne
-- « retire » pas un badge gagné — la synchronisation le réinscrirait à la prochaine
-- visite. C'est volontaire : un badge ne se perd pas sur une erreur de manipulation.
--
-- CE QUE CETTE TABLE NE CONTIENT PAS — ET POURQUOI
--  * aucun point, aucun score, aucune monnaie : le badge est purement symbolique ;
--  * aucun rang, aucune comparaison entre élèves : il n'existe aucune colonne
--    permettant de classer les élèves entre eux, donc aucun classement ne peut
--    être construit par accident ;
--  * aucun montant, aucun avantage : rien à convertir en récompense matérielle.
-- La contrainte UNIQUE(student_id, code) garantit qu'un badge n'est décerné qu'une
-- fois — l'attribution est idempotente, une route relue dix fois n'écrit rien.
--
-- ANNÉE SCOLAIRE : volontairement absente. Un badge est un souvenir durable du
-- parcours de l'élève ; il ne se « réinitialise » pas au changement d'année.

CREATE TABLE IF NOT EXISTS student_badges (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  code TEXT NOT NULL,                      -- identifiant stable du badge (ex. premier_pas, serie_presence)
  earned_at TIMESTAMPTZ DEFAULT now(),     -- date serveur de la PREMIÈRE obtention (jamais modifiée ensuite)
  seen_at TIMESTAMPTZ,                     -- NULL = badge jamais vu par la famille (pastille « nouveau »)
  UNIQUE (student_id, code)
);

-- Lecture naturelle : tous les badges d'un élève (écran élève / parent)
CREATE INDEX IF NOT EXISTS idx_student_badges_student ON student_badges(student_id);

-- Comptage des badges « nouveaux » (pastille) sans parcourir la table
CREATE INDEX IF NOT EXISTS idx_student_badges_unseen ON student_badges(student_id) WHERE seen_at IS NULL;

COMMENT ON TABLE  student_badges            IS 'F84 — badges d''effort décernés (symboliques, sans point ni classement)';
COMMENT ON COLUMN student_badges.code       IS 'Identifiant du badge, défini dans src/lib/badges.ts (BADGE_CATALOG)';
COMMENT ON COLUMN student_badges.earned_at  IS 'Date serveur de première obtention — jamais réécrite';
COMMENT ON COLUMN student_badges.seen_at    IS 'NULL = badge jamais affiché à la famille (pastille nouveau)';
