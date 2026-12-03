# v0.3.85 validation

536 regression checks, typecheck and build passed.

New tests exercise real SQLite/Express: schema47→48 backup/data preservation; staff pairing authorization; separate phone credentials; one-use/replaced/expired codes; pairing attempt limits; hashed secrets and safe device listings; assigned/unassigned/tag-number lookup; forbidden other-mechanic jobs and general POS APIs; no customer contact/internal-note/financial fields; cross-origin rejection; selective notes-only updates with attributed history; idempotent phone retries; invalid sizes and stale baselines; both-direction phone/counter conflicts; legacy-client notes guard; closed/reassigned tickets; revocation, disconnect, expiry and mechanic removal/reactivation; persistence after reopening the DB.

The actual embedded phone script runs in a DOM stub/VM: plain-text ticket rendering, edit/save payloads, unsaved-field preservation after rejection, before-unload protection, and baseline reset only on successful save. No audio capture/transcription request occurs.

Physical visual/dictation testing remains on Android/iPhone over store Wi-Fi. A headless visual check was attempted, but /usr/bin/chromium has no underlying browser executable in this environment. The isolated preview server was stopped. No actual phone microphone, live store data, customer messages, QuickBooks or physical printing was used.

Update server first (additive schema48), then all tills. Pair at Work Order Settings and verify a dictated diagnosis/work-performed save appears on the POS ticket and printed work order. Include a conflicting counter edit and Remove phone access in the store test.
