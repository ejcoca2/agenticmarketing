-- Add promptHash to Asset for image generation cache lookup (model+prompt+size+quality+brandProfileId)
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "promptHash" TEXT;

CREATE INDEX IF NOT EXISTS "Asset_orgId_promptHash_idx" ON "Asset"("orgId", "promptHash");
