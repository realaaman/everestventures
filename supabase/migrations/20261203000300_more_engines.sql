-- More AI engines: Grok and Google AI Mode (Claude and Copilot already exist).
alter type ai_engine add value if not exists 'grok';
alter type ai_engine add value if not exists 'google_ai_mode';
