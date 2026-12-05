-- ==========================================================================
-- 26_products_missing_columns.sql — v5.28.9
-- Colonnes envoyées par l'application mais absentes de public.stk_products :
-- qr_code (QR Code de l'étiquette) et rack_location (emplacement saisi dans la fiche article).
-- Script idempotent : sans effet si les colonnes existent déjà.
-- ==========================================================================

DO $$
BEGIN
  IF to_regclass('public.stk_products') IS NOT NULL THEN
    ALTER TABLE public.stk_products ADD COLUMN IF NOT EXISTS qr_code TEXT;
    ALTER TABLE public.stk_products ADD COLUMN IF NOT EXISTS rack_location TEXT;
    CREATE INDEX IF NOT EXISTS idx_stk_products_qr_code ON public.stk_products (qr_code);
  END IF;
END $$;

-- Rafraîchit le cache de schéma de l'API REST (évite « schema cache »)
NOTIFY pgrst, 'reload schema';
