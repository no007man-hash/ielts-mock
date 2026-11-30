# IELTS Mock

Offline Android app with full IELTS mock tests in the Cambridge format (Listening, Reading, Writing, Speaking).

Every push to `main` builds `IELTS-Mock.apk` with GitHub Actions and attaches it to a new release.

- Tests live in `app/src/main/assets/tests/tN.js`.
- `python3 build_html.py` assembles `app/src/main/assets/index.html` from `src/`.
