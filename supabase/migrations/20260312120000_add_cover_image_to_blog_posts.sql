-- Migration: Add cover_image column to blog_posts table
-- Created at: 2026-03-12 12:00:00

-- UP MIGRATION
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image TEXT;

-- DOWN MIGRATION (Uncomment to revert)
-- ALTER TABLE blog_posts DROP COLUMN IF EXISTS cover_image;