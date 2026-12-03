# DiamondPOS v0.3.85 — Mechanic phone repair notes

Update Store Server first, then all tills. The server adds schema48 for paired mechanic devices and takes its normal pre-migration backup. No website upload or transcription API key.

1. Add/confirm the mechanic in Work Orders → Work order settings.
2. In Mechanic phone access, choose that mechanic and Create phone pairing code.
3. On their phone on store Wi-Fi, open the displayed /mechanic address and enter a phone name and code.
4. Search/open a WO, tap Diagnosis or Work performed, use the phone keyboard microphone (or type), review and Save repair notes.
5. Reopen/refresh the ticket in POS to verify. Use Remove phone access to revoke.

Phone access is limited to assigned/unassigned repair details and those two notes fields. It cannot take payments, change prices/stages or edit closed/cancelled tickets. Codes expire in 10 minutes; paired phones expire in 90 days. Conflicts retain unsaved text. Update all tills for note-save revision checks; older notes writers are blocked while active phones exist. Keyboard microphone availability/requirements depend on the device. Physical phone/dictation testing remains after deployment.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.85&target=main

## Git commands

Preserve local edits first.

```bash
cd /drives/c/dev/DiamondPOS
git status
git pull --ff-only origin main
npm ci
npm run typecheck
npm test
npm run build
```

Only if publishing via Git instead of the release page:

```bash
git tag v0.3.85
git push origin v0.3.85
```
