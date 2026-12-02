ALTER TABLE "pages" ADD COLUMN "title_fr" VARCHAR(250), ADD COLUMN "content_fr" TEXT;
ALTER TABLE "news" ADD COLUMN "title_fr" VARCHAR(250), ADD COLUMN "summary_fr" TEXT, ADD COLUMN "content_fr" TEXT;
ALTER TABLE "website_entries" ADD COLUMN "title_fr" VARCHAR(250), ADD COLUMN "summary_fr" TEXT, ADD COLUMN "content_fr" TEXT;