-- Apply once to the existing database; all saved answers remain unchanged.
ALTER TABLE survey_responses ADD COLUMN module_comments TEXT NOT NULL DEFAULT '{}';
