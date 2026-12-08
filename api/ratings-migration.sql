-- Apply once to the existing database before deploying the updated Worker.
-- Adds an empty rating object to legacy rows without converting their selections.
ALTER TABLE survey_responses ADD COLUMN ratings TEXT NOT NULL DEFAULT '{}';
