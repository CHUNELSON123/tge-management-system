ALTER TABLE "businesses"
  ADD COLUMN "co_owner_member_id" UUID,
  ADD COLUMN "city" VARCHAR(150),
  ADD COLUMN "country" VARCHAR(150),
  ADD COLUMN "city_fr" VARCHAR(150),
  ADD COLUMN "country_fr" VARCHAR(150);

ALTER TABLE "businesses"
  ADD CONSTRAINT "businesses_co_owner_member_id_fkey"
  FOREIGN KEY ("co_owner_member_id") REFERENCES "members"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Old location text could contain a street address. Require owners to replace it
-- with city and country before the location appears publicly.
UPDATE "businesses" SET "address" = NULL, "address_fr" = NULL, "address_public" = FALSE
WHERE "address" IS NOT NULL OR "address_fr" IS NOT NULL;

CREATE TABLE "business_directory_visits" (
  "id" UUID NOT NULL,
  "business_id" UUID,
  "visit_type" VARCHAR(20) NOT NULL,
  "visited_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "business_directory_visits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "business_directory_visits_business_id_fkey"
    FOREIGN KEY ("business_id") REFERENCES "businesses"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "business_directory_visits_visit_type_check"
    CHECK ("visit_type" IN ('directory', 'profile'))
);

CREATE INDEX "business_directory_visits_business_id_visited_at_idx"
  ON "business_directory_visits"("business_id", "visited_at");
CREATE INDEX "business_directory_visits_visit_type_visited_at_idx"
  ON "business_directory_visits"("visit_type", "visited_at");
