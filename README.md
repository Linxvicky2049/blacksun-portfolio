# BLACKSUN // DIGITAL UNIVERSE

Responsive personal portfolio for OKAFOR VICTOR SOMTO. The site features a touch-friendly, horizontally scrollable project menu, live project previews, tool logos, hidden-on-load project support, Firebase sign-in, and a super-admin editor.

The hero portrait is an accessible, clickable toggle: both image changes use perspective-lit 3D shards to transition between Victor's portrait and `assets/victor-avatar.png`, with no on-image prompt. The account button uses the illustrated `victor-avatar.jpg`. Motion includes subtle orbiting artwork, pointer-reactive 3D tilt, staggered project cards, and scroll reveals; the portrait transition and other effects respect the device's reduced-motion preference.

The full-screen `assets/black-sun-abstract.png` artwork is revealed through a moving Canvas 2D mask. The mask smoothly morphs between a circular spotlight and an organic, dust-edged warp, tracks mouse, pen, and touch input, and fades after interaction. The image uses a full-viewport cover fit, the canvas is capped at 2x device pixel ratio, and the decorative layer never intercepts site controls. Reduced-motion users receive a simplified experience; if the artwork or canvas cannot load, the dark background remains usable. The responsive layout supports desktop browsers, tablets, and Android/iOS mobile browsers. Technology badges use Devicon brand marks where available, with accessible text fallbacks; social and repository actions use recognizable inline brand icons.

## Run locally

```bash
npm install
copy .env.example .env
npm start
```

Open `http://localhost:3000`.

## Selected projects and previews

The maintained project list is in `portfolio-data.json`. It includes project repositories, live websites, and CodePen practice work with direct links. Gaming Hub Africa and 3D BOUNCE are kept in the second and third positions in the project menu. Project cards show a lazy-loaded, non-interactive live-site thumbnail when an embeddable preview URL is available, with original project-specific concept artwork behind it as a fallback. These illustrations are not represented as screenshots. Projects without a confirmed working deployment are marked `Unverified`; their submitted direct links remain available. The submitted 3D BOUNCE Replit URL currently reports that no app is live, so it remains linked with labeled concept artwork until a working deployment is restored. The VelNut deployment currently loads an empty app shell, so it also uses concept artwork until a working build is published. ArtisanLink includes an expandable case study and direct staging and repository links. Its staging server denies iframe embedding, so the portfolio uses labeled concept artwork and opens the live site directly. The Student Profile API departments route also uses concept artwork rather than presenting its current "COMING SOON" response as a live preview.

The selected project's live preview is shown in a larger iframe, with a direct link available if an external site blocks embedding. The cursor reveal uses independently moving, softly shaded 3D lava-lamp blobs over the existing background image and respects reduced-motion preferences.

## Firebase sign-in, admin edits, and update emails

The account UI uses Firebase Authentication for Google and email/password sign-in. Email/password registrations trigger Firebase's verification email. Only the email configured in `ADMIN_EMAIL`, after Firebase reports that its email is verified, can access the admin editor or save website changes. Other verified accounts may explicitly opt in to project-update emails.

1. Create a Firebase project.
2. In Firebase Authentication, enable **Google** and **Email/Password** providers and add the deployed site domain to Authorized domains.
3. Create a Cloud Firestore database.
4. Create a Firebase service account and provide its JSON to the backend as `FIREBASE_SERVICE_ACCOUNT_JSON`. Keep this credential only in the server's environment.
5. Copy the Firebase web app values into the `FIREBASE_*` variables in `.env`.
6. Set `ADMIN_EMAIL` to the single super-admin email. Register that address in the site and verify it through Firebase's email.
7. Configure `EMAIL_SERVICE`, `EMAIL_USER`, and `EMAIL_PASSWORD` so the backend can send portfolio update notices and contact-form messages.

Edit `.env` (or copy `.env.example` to recreate it) and replace each `REPLACE_WITH_...` value. The required settings are labeled in the file; `.env` is ignored by Git and should never be committed. Placeholder values are treated as unset by the server until you replace them.

The admin workspace includes a project form for adding, updating, and removing projects, plus a full JSON editor for the rest of the portfolio content. Each project must include a GitHub repository URL or live project URL. If a repository URL is entered, it must be a repository owned by `Linxvicky2049`. Draft edits are published only after selecting **Save website updates**. The server validates projects, stores saved content in Firestore, and emails opted-in verified subscribers after a successful save. Never place the Firebase service-account JSON or SMTP password in frontend code or source control.

## Deployment

GitHub Pages can serve the static portfolio and `portfolio-data.json`, but it cannot run Express, verify Firebase ID tokens, persist admin changes, or send update/contact emails. For the integrated admin and auth features, deploy the Express app and frontend together on a Node.js host (for example Render or Railway), and configure all server environment variables there.

If the frontend and backend are hosted separately, set `window.BLACKSUN_API_URL` in `index.html` to the backend's HTTPS origin and set `CORS_ORIGIN` to the exact frontend origin.

## CV files

The supplied resume is available at `assets/OKAFOR_VICTOR_SOMTO_Resume.docx` and mirrored at `assets/cv/OKAFOR_VICTOR_SOMTO_CV.docx`. A verified PDF source has not been provided; the project does not generate a fabricated PDF.

## Checks

```bash
node --check server.js
node --check script.js
npm start
```

The contact API returns a direct-email fallback when SMTP credentials are missing. Firebase login and persistent admin editing require the Firebase settings and service account described above.


## Responsive interaction and icon system

- Desktop: pointer-driven reveal with six separately spaced, independently bobbing lava blobs and soft 3D highlights.
- Tablet and mobile: pointer/touch events share the same renderer with smaller reveal radii and orientation-aware canvas resizing.
- The reveal is a decorative fixed layer and uses `pointer-events: none`, so scrolling, navigation, buttons, and forms remain usable.
- Scrollbars use a thin dark track with cyan-to-violet thumbs while retaining native scrolling.
- Skill badges use Devicon SVGs for recognized technologies. Unsupported or unavailable icons fall back to readable two-letter marks and retain the technology name.
- GitHub, LinkedIn, and email actions include inline SVG brand icons, so their core marks do not depend on a third-party icon font.

## Professional credential
The portfolio includes a TS Academy Software Development certificate (six-month training programme, issued 31 October 2026) at `assets/certificates/TS-Academy-Software-Development-Certificate.pdf`. The credential is presented in the Credentials section and is available to view or download. The resume DOCX files include the same training entry.
