# 3mber Connect

Reach this machine's 3mber Code from any browser: a hosted site on Vercel plus your own Cloudflare Tunnel. There is no 3mber account and no relay in between — pairing is direct to this machine's environment, like any other remote connection.

## How it fits together

- **Vercel serves the web app only.** It is static hosting: no 3mber Code data is stored there, and the pairing secret travels in the URL fragment, which is never sent to Vercel.
- **cloudflared runs on this machine.** It exposes the local server at a public HTTPS hostname. Regular traffic goes directly between the browser and this machine through the tunnel.
- **The browser pairs once.** Opening a connection link creates a device-bound session on this environment. Revoke it anytime under **Settings → Connections → Authorized clients**.

## Prerequisites

- A [Vercel](https://vercel.com) project for this repository with **Root Directory** `apps/web` and environment variable `VITE_HOSTED_APP_CHANNEL=latest`, plus the custom domain `app.tribuneo.xyz` (project Settings → Domains). Add the DNS record Vercel shows (`CNAME app` → `cname.vercel-dns.com`) in Cloudflare with the proxy turned **off** (DNS only). The production URL is detected automatically at build time.
- The domain `tribuneo.xyz`, whose DNS is already on Cloudflare. A tunnel's public hostname must be a Cloudflare zone hostname; this setup uses `connect.tribuneo.xyz`.
- A tunnel token: in Cloudflare Zero Trust → **Networks → Tunnels**, create a remotely managed tunnel, add a **Public Hostname** (`connect.tribuneo.xyz`) routed to `http://localhost:3773`, and copy the tunnel token.

## Set it up

1. Deploy the web app to Vercel as above.
2. Create the Cloudflare tunnel and public hostname. If the local backend is not on port 3773, use the local target shown in the settings card.
3. In 3mber Code, open **Settings → Connections** and find **3mber Connect**:
   - Paste the tunnel token, the public URL (`https://connect.tribuneo.xyz`), and the hosted site URL (`https://app.tribuneo.xyz`).
   - Turn the tunnel on and choose **Save**. `cloudflared` downloads automatically on first start; the tunnel runs only while 3mber Code runs.
   - Choose **Test connection**, then **Copy connection link** and open it in a browser on the device you want to pair.
4. Set the repository variable `VITE_HOSTED_APP_URL` to `https://app.tribuneo.xyz` so desktop builds generate 3mber Connect pairing links by default (already configured for this fork). The settings card field overrides it for this feature.

## Security notes

- The public hostname is reachable by anyone, but reaching it is not access: a valid pairing credential (or an existing session) is still required for every request.
- Treat a copied connection link like a password until it is paired. It is single-use and expires quickly. Revoke paired devices under **Authorized clients**.
- The tunnel token stays on this machine and is never shown again after saving. If it leaks, rotate it in Cloudflare and save the new token here.
- Turn the tunnel off in the settings card when you do not need remote access.

## Troubleshooting

- **Tunnel starting / not ready**: `cloudflared` is still connecting to the Cloudflare edge; wait a few seconds and test again.
- **Origin unreachable**: the public hostname's tunnel target does not reach 3mber Code. Check the target port in the Cloudflare tunnel's public hostname settings.
- **Could not reach the hostname**: the hostname does not resolve or is not routed to this tunnel in Cloudflare DNS.
- **A different environment answered**: the hostname routes to another machine or service. Point it at this tunnel.
- **cloudflared unavailable**: the status reason in the card says why. Automatic download needs internet access once; a system `cloudflared` on `PATH` is used when present.
