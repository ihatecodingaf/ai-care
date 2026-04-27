# How to Share CareCompanion AI Demo

## Option A — Share with anyone using ngrok (Recommended for demos)

ngrok creates a public URL from your laptop in 30 seconds.

### Step 1 — Install ngrok (one time)
- Go to https://ngrok.com/download
- Download the free version for your OS
- Sign up for a free account (needed for stable URLs)

### Step 2 — Start the app
```bash
cd ~/Documents/Claude/projects/"Remote Healthcare"/carecompanion-ai
python3 server.py
```

### Step 3 — In a NEW terminal window, run ngrok
```bash
ngrok http 3000
```

### Step 4 — Copy your public URL
ngrok will show something like:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

Share `https://abc123.ngrok.io` with anyone — they can open it on any device.

> Note: The free ngrok URL changes each time you restart ngrok.
> For a permanent URL, use ngrok's paid plan or deploy to a server.

---

## Option B — Deploy to a cloud server (Permanent URL)

If you want the demo always available without your laptop:

1. Get a cheap VPS (DigitalOcean Droplet ~$6/month, or Hetzner ~$4/month)
2. Upload the `carecompanion-ai` folder to the server
3. Run `python3 server.py` on the server (use `screen` or `nohup` to keep it running)
4. Point your domain/subdomain to the server IP

---

## Important notes

- **Voice + Video calls require Chrome** — tell demo recipients to use Chrome
- The demo runs entirely locally — no data leaves your machine
- All patient data is fictional and for demo purposes only
