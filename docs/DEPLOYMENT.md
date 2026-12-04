# Render deployment

The Render Blueprint in `render.yaml` defines the static React site, public API,
and private Python crop-model service. The API and model are placed in the same
region; the model service is not exposed to the public internet.

## Before deploying

1. Rotate any Resend or Twilio credentials that were previously stored in
   `server/.env.example`. The example file is not a secret store.
2. Confirm `git rev-parse --show-toplevel` points to the Agrivision project
   before pushing. In the current workspace it resolves to the user's home
   directory, so do not push from that root; use a clean repository rooted at
   this project to avoid publishing unrelated files. Connect that repository
   to your Render account.
3. Create a production MongoDB database (for example, MongoDB Atlas) and allow
   network access from Render. Keep its connection URI private.
4. In Render, create a new Blueprint and select `render.yaml`. If this project
   is inside a larger Git repository, set the Blueprint path to the project's
   relative path (for this workspace, `OneDrive/Desktop/Agrivision/render.yaml`).
   The API's persistent image disk and the 2 GB AI instance are paid resources;
   review Render's current pricing before confirming resource creation.

## Set service environment values

Render may ask for the Blueprint's `sync: false` values during setup. Use
temporary valid URLs for values whose final service URL is not known yet, then
replace them in the service settings after creation. Do not commit credentials
or paste them into source files.

### `agrivision-api`

- `MONGODB_URI`: production MongoDB connection URI (for example, the Atlas
  `mongodb+srv://...` URI). Never use `mongodb://localhost:27017` on Render;
  localhost refers to the API container, not a MongoDB server. Add the Render
  API's outbound IP addresses to the database provider's network allowlist.
- `CLIENT_ORIGIN`: exact public URL of `agrivision-web`, including `https://`.
- `AI_SERVICE_URL`: private address of `agrivision-ai`, including protocol and
  port, in the form `http://<private-hostname>:10000`. Get the hostname from
  the AI service's **Connect → Internal** details.
- Optional integrations: `GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `RESEND_API_KEY`
  with `NOTIFICATION_FROM_EMAIL`, and the three `TWILIO_*` values.

Render generates `JWT_SECRET` for the API. Keep the API's `CLIENT_ORIGIN`
matched to the website's actual Render URL.

### `agrivision-web`

- `VITE_API_BASE_URL`: the public API URL followed by `/api/v1`, for example
  `https://<api-hostname>/api/v1`.

This is a build-time setting: redeploy the static site after changing it.
Likewise, redeploy the API after changing its environment settings.

## Initialize Atlas collections

The API's Mongoose schemas define the collections and indexes. After setting a
valid `MONGODB_URI` for Atlas in the environment where you run the command,
initialize them with:

```powershell
npm.cmd --workspace server run build
npm.cmd --workspace server run db:init
```

The initializer creates collections and indexes for the registered models; it
does not seed sample users or farm data. It must be run from a network that
Atlas permits.

## Verify the deployment

- Open `https://<api-hostname>/api/v1/health`; it should report `status: "ok"`.
- Check the AI service's internal `/health` endpoint from the API service or
  inspect the AI service logs for the loaded model.
- Open the website, register a test account, and verify login, logout, and one
  authenticated API request.
- Test a crop image upload and confirm the saved diagnosis image remains
  available after an API redeploy.

The AI service downloads its pinned model during startup. The first startup can
take several minutes. The API disk stores uploaded diagnosis images; increase
its size from Render if usage grows. MongoDB remains a separately managed
production dependency.
