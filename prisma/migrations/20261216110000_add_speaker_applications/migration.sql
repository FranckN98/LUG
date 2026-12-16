CREATE TABLE "speaker_applications" (
    "id" TEXT NOT NULL,
    "submission_key" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "organization" TEXT,
    "theme" TEXT NOT NULL,
    "talk_title" TEXT NOT NULL,
    "talk_summary" TEXT NOT NULL,
    "languages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "linkedin_url" TEXT,
    "cv_url" TEXT,
    "related_content_url" TEXT,
    "privacy_acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "newsletter_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "confirmation_email_sent" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "status" TEXT NOT NULL DEFAULT 'received',
    "internal_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "speaker_applications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "speaker_applications_submission_key_key" ON "speaker_applications"("submission_key");
CREATE INDEX "speaker_applications_status_created_at_idx" ON "speaker_applications"("status", "created_at");
CREATE INDEX "speaker_applications_theme_created_at_idx" ON "speaker_applications"("theme", "created_at");
CREATE INDEX "speaker_applications_email_idx" ON "speaker_applications"("email");