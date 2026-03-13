-- Asset library: metadata for reuse, search, and public/private scope
-- Add columns: campaignId, conceptId, imageUrl, platform[], tags[], brandProfileId
-- Treat scope: "common" remains for backward compat; use "public" for new public assets

ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "campaignId" TEXT;
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "conceptId" TEXT;
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "platform" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "brandProfileId" TEXT;

CREATE INDEX IF NOT EXISTS "Asset_campaignId_idx" ON "Asset"("campaignId");
CREATE INDEX IF NOT EXISTS "Asset_brandProfileId_idx" ON "Asset"("brandProfileId");
CREATE INDEX IF NOT EXISTS "Asset_tags_idx" ON "Asset" USING GIN ("tags");
