CREATE TABLE "member_professional_profiles" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "professional_title" VARCHAR(150),
    "organization" VARCHAR(200),
    "industry" VARCHAR(150),
    "years_experience" INTEGER,
    "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "entrepreneurial_stage" VARCHAR(50),
    "project_summary" TEXT,
    "support_needs" TEXT,
    "website_url" VARCHAR(1000),
    "social_links" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "member_professional_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "member_professional_profiles_member_id_key"
    ON "member_professional_profiles"("member_id");

ALTER TABLE "member_professional_profiles"
    ADD CONSTRAINT "member_professional_profiles_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
