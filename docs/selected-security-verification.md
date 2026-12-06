# Selected security verification

Rule: rewards need verified activity, paid plans need approval, and campaign
metrics need authorised managers. Existing settled records remain unchanged.

## Checked paths

- BloodHub and the mobile blood repository: offer donations with the default
  `offered` status; tested inserts and updates cannot self-confirm completion.
- Donation participant policies and reward trigger: read live definitions;
  fixed circular participant reads and blocked reopening completed donations.
- WeeklyChallenges, useGamification, and the mobile rewards repository: read
  enrollment and claim calls; database rejects invented progress and rewards
  without administrator verification. No existing challenges were present.
- Educational quiz on web and mobile: read both implementations and changed
  them to submit individual answers. Authenticated web flow awarded 30 points
  for three correct answers, displayed the result, and awarded zero on repeat.
  Mobile source was checked; a native mobile build was not run.
- Quiz reward functions: legacy score-based function is inaccessible to app
  users. Unknown articles and invalid answers are rejected by server grading.
- mzMonetization: tested one eligible 30-day trial and refused repeat trials
  and ineligible plans; server derives the owner and dates.
- Subscribe, MySubscriptions, mobile subscription repository: read pending
  creation and proof submission; tested proof remains pending and direct
  activation fails. Active free trial was read back on the subscriptions page.
- AdminSubscriptions: read administrator approval/rejection paths; existing
  administrator approval remains allowed by the server guard.
- DoctorDashboard, ClinicDashboard, mobile facility panels, impact repository,
  monetization repository: read subscription access; these read server-held
  status rather than accepting caller activation. No changes to settled plans.
- Regional content service and increment_content_clicks: removed fallback
  writes, required manager access, restricted updates to active content.
  Anonymous and ordinary authenticated calls were rejected in live tests.
- Background functions: searched relevant subscription, challenge, quiz,
  blood-match and click-counter calls; none bypass these guarded paths.
- Three selected legacy account seed sources: removed account creation using
  fixed passwords; future accounts must be provisioned through secure Auth.
  Verified the India seed account does not exist. Existing national-manager
  and five patient demo accounts remain pending permission to invalidate their
  previously exposed credentials; removing source alone does not secure them.

## Tests

- `src/lib/mzAdoption.test.ts`: 16 tests passed.
- `scripts/test_selected_security.py`: all authenticated live regression
  checks passed. Run only with disposable test session and documented temporary
  fixtures, never a real user's session. Fixture data was removed afterwards.
- Preview build log: build OK after changes.

Eight selected findings resolved; two credential findings remain active.
No findings outside the user's selection were changed or ignored.