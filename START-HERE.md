# DiamondPOS v0.3.77 — conditional kiosk questions

1. Update Store Server and tills, then reload the kiosk page and close older tabs.
2. Work Order Settings → Customer kiosk · Repair intake questions → Mowers.
3. Put Does it run? first as Yes/No. Click Set first question: No submits / Yes shows follow-ups. Main Save settings.
4. Repeat for Handhelds if desired. Existing groups stay unchanged until you apply rules.

No submits immediately without Send; Yes reveals follow-ups. Hidden questions/answers are omitted from that saved/printed submission. Custom show/finish rules can use earlier choice questions. Not sure requires manual Send unless separately configured to finish. A required visible question before the terminal one must be answered first.

No website upload/new migration (schema47 unchanged). Old snapshots stay unchanged. Test on a non-live ticket and confirm No sends once / Yes asks follow-ups before store use; actual device visual interaction not tested here.483 regression checks/typecheck/build checked before commit.

Publish after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.77&target=main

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
git tag v0.3.77
git push origin v0.3.77
```
