# Changelog

## 2026-12-22: bug check
Needs the database, all three functions and the site redeployed (see RUNBOOK, "Putting changes live").

Survey
- Fixed a dead end: going back, un-picking an answer and reloading could leave a gap that made Finish fail every time. It now returns to the unanswered group.
- A server error when opening the link shows "Try again" instead of starting a survey that might not save.
- Each new group starts at the top of the page on phones. Keyboard and screen reader use improved.

Dashboard
- "Add a list": spreadsheet cells with commas stay together, a blank group no longer pushes the company into the group column, a header row is skipped, and bad email addresses are reported.
- Invites go out in batches, so more than 200 at once works. Anyone not reached stays selected.
- "Select all" can now be un-ticked, and deleted people no longer count as selected.
- Clicking an old sign-in link while already signed in opens the dashboard. A connection problem no longer says "No access".
- Viewers no longer see people's private survey links on the page.
- Fits on a phone screen. Fixed "a Anchor" and "a Architect".

Server
- Emails that hit Resend's rate limit are retried.
- Sending a reminder can no longer reopen a profile someone finished at that moment.
- The database blocks dashboard users from writing results. They can still clear them for a retake.
