ALTER TABLE "businesses"
  ADD COLUMN "name_fr" VARCHAR(250),
  ADD COLUMN "description_fr" TEXT,
  ADD COLUMN "co_owner_name" VARCHAR(200),
  ADD COLUMN "business_stage" VARCHAR(40) NOT NULL DEFAULT 'operating',
  ADD COLUMN "address_fr" TEXT,
  ADD COLUMN "social_links" JSONB,
  ADD COLUMN "owner_name_public" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "description_public" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "address_public" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "website_url_public" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "social_links_public" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "email_public" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN "phone_public" BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE "business_categories"
  ADD COLUMN "name_fr" VARCHAR(150);

CREATE TABLE "business_tracking_entries" (
  "id" UUID NOT NULL,
  "business_id" UUID NOT NULL,
  "actor_user_id" UUID NOT NULL,
  "entry_type" VARCHAR(30) NOT NULL,
  "details" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "business_tracking_entries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "business_tracking_entries_entry_type_check" CHECK ("entry_type" IN ('referral', 'growth', 'outcome'))
);

CREATE INDEX "business_tracking_entries_business_id_created_at_idx" ON "business_tracking_entries"("business_id", "created_at");
CREATE INDEX "business_tracking_entries_actor_user_id_idx" ON "business_tracking_entries"("actor_user_id");

ALTER TABLE "business_tracking_entries"
  ADD CONSTRAINT "business_tracking_entries_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "business_tracking_entries_actor_user_id_fkey"
  FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
