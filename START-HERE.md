# DiamondPOS v0.3.78 — In Shop stops at pickup

Update Store Server first, then tills. No new migration or website upload. The API now supplies the recorded closing time used by the Work Orders list.

Picked-up tickets stop at pickup, not today or last note edit. Open/Ready for Pick Up keep counting. Cancelled jobs stop at cancellation. Reopening resumes age from original check-in until next closing event. Closed stays under24hours show Less than1day; unknown/invalid old timestamps show a dash. Hover the In Shop value for pickup/cancellation time.

491 regression checks/typecheck/build passed. Actual Windows/store data still to confirm; inspect the same picked-up row on different days or after editing notes.

Publish after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.78&target=main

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

Only if publishing via Git instead of release page:

```bash
git tag v0.3.78
git push origin v0.3.78
```
