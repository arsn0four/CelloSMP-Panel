# 🟨 CelloSMP Panel

A self-hosted, full-featured **Minecraft Server Management Panel** built with **React + Node.js**, designed to be deployed on Oracle Cloud Free Tier (or any Linux VPS).

It gives you a clean, dark-themed dashboard to control your Minecraft server — start/stop, console, file manager, player management, plugins, worlds, bots, backups, scheduler, and user access controls — all from your browser on desktop or mobile.

---

## 📋 Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Pages & Tabs](#pages--tabs)
5. [Roles & Permissions](#roles--permissions)
6. [Local Development](#local-development)
7. [Deploying to Oracle Cloud Free Tier](#deploying-to-oracle-cloud-free-tier)
   - [Step 1 — Create Oracle Cloud Account](#step-1--create-oracle-cloud-account)
   - [Step 2 — Launch a Compute Instance](#step-2--launch-a-compute-instance)
   - [Step 3 — Connect via SSH](#step-3--connect-via-ssh)
   - [Step 4 — Open Firewall Ports](#step-4--open-firewall-ports)
   - [Step 5 — Install Dependencies](#step-5--install-dependencies)
   - [Step 6 — Upload & Configure the Panel](#step-6--upload--configure-the-panel)
   - [Step 7 — Build & Start with PM2](#step-7--build--start-with-pm2)
   - [Step 8 — Set Up Nginx (Reverse Proxy)](#step-8--set-up-nginx-reverse-proxy)
   - [Step 9 — SSL with Let's Encrypt](#step-9--ssl-with-lets-encrypt)
   - [Step 10 — Keep Everything Running](#step-10--keep-everything-running)
8. [Environment Variables](#environment-variables)
9. [API Endpoints Reference](#api-endpoints-reference)
10. [Worlds Feature](#worlds-feature)
11. [Updating the Panel](#updating-the-panel)
12. [Troubleshooting](#troubleshooting)
13. [Security Best Practices](#security-best-practices)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🖥️ **Console** | Live server console with command input via WebSocket |
| 📁 **File Manager** | Browse, edit, upload, and delete server files |
| 👥 **Players** | See online players, kick, ban, op/deop |
| 🧩 **Plugins** | Upload `.jar` plugins, enable/disable, delete |
| 🌍 **Worlds** | View, upload, create, set-default, and delete worlds |
| 🤖 **Bots** | Manage Discord/in-game bots |
| 💾 **Backups** | Create, download, and delete server backups |
| ⏰ **Scheduler** | Schedule recurring server commands |
| 👤 **Users** | Manage panel user accounts and roles (owner only) |
| 📊 **Dashboard** | Real-time TPS, CPU, RAM, player count, uptime |
| 📱 **Responsive** | Full support for mobile, tablet, and desktop |
| 🔐 **Auth** | JWT-based login with role-based access control |

---

## 🛠️ Tech Stack

### Frontend
- **React 18** — UI framework
- **Zustand** — lightweight global state management
- **React Router v6** — client-side routing
- **Socket.IO Client** — real-time WebSocket communication
- **Axios** — HTTP API requests
- **Monaco Editor** — VS Code-style file editor
- **React Dropzone** — drag-and-drop file/world uploads
- **Recharts** — dashboard charts
- **React Hot Toast** — toast notifications
- **Tabler Icons** — icon set (via CDN in `public/index.html`)

### Backend
- **Node.js + Express** — REST API server
- **Socket.IO** — real-time events (console output, server stats)
- **PM2** — process manager, keeps backend alive on crashes/reboots
- **JWT** — authentication tokens
- **child_process** — spawns and communicates with the Minecraft server process

### Infrastructure
- **Nginx** — reverse proxy; serves React build, proxies `/api` and `/socket.io`
- **Let's Encrypt / Certbot** — free SSL certificate
- **Oracle Cloud Free Tier** — free AMD or Arm VM (4 GB RAM, 2 vCPU)

---

## 📁 Project Structure

```
cellosmp-panel/
├── frontend/                  # React app
│   ├── public/
│   │   └── index.html         # Tabler Icons CDN, meta tags
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx     # App shell: sidebar, top bar, mobile nav
│   │   │   └── UI.jsx         # Shared UI components (Card, Btn, Badge…)
│   │   ├── hooks/
│   │   │   ├── useSocket.js   # WebSocket connection + event handlers
│   │   │   └── useBreakpoint.js # Responsive breakpoint hook
│   │   ├── pages/
│   │   │   ├── Home.jsx       # Landing / marketing page
│   │   │   ├── Login.jsx      # Login page
│   │   │   ├── Dashboard.jsx  # Stats, charts, server controls
│   │   │   ├── Console.jsx    # Live console terminal
│   │   │   ├── Files.jsx      # File manager + Monaco editor
│   │   │   ├── Players.jsx    # Online players management
│   │   │   ├── Plugins.jsx    # Plugin upload/manage
│   │   │   ├── Worlds.jsx     # ← NEW: World management
│   │   │   ├── Bots.jsx       # Bot management
│   │   │   ├── Backups.jsx    # Backup create/restore
│   │   │   ├── Scheduler.jsx  # Scheduled commands
│   │   │   └── Users.jsx      # Panel user management
│   │   ├── store/
│   │   │   └── index.js       # Zustand global store
│   │   ├── utils/
│   │   │   └── api.js         # Axios instance with auth interceptor
│   │   ├── App.jsx            # Router + page switching logic
│   │   ├── index.css          # Global CSS variables & base styles
│   │   └── index.js           # React entry point
│   └── package.json
├── backend/                   # Node.js API (you build this separately)
│   ├── routes/
│   │   ├── worlds.js          # GET/POST/DELETE /api/worlds/* endpoints
│   │   └── ...
│   ├── .env.example
│   └── package.json
├── nginx.conf                 # Nginx server block template
├── setup.sh                   # One-command server setup script
└── README.md                  # This file
```

---

## 📄 Pages & Tabs

### 🏠 Home
Public landing page showcasing the panel features. Accessible without login.

### 🔑 Login
JWT authentication. Stores token in `localStorage`. Redirects to `/panel` on success.

### 📊 Dashboard
- Server status (online/offline/starting)
- Real-time TPS, CPU %, RAM usage, player count
- Start / Stop / Restart buttons
- Live charts (TPS history, memory usage)

### 💻 Console
- Live terminal output streamed via Socket.IO
- Command input bar with Enter-to-send
- Auto-scroll to bottom
- Monospace font, ANSI-style color filtering

### 📁 Files
- Browse server file system
- Upload files via drag-and-drop
- Edit text files with Monaco Editor (syntax highlighting)
- Delete files and folders

### 👥 Players
- List of currently online players with ping and gamertag
- Kick, ban, op/deop actions
- Chat / message player directly

### 🧩 Plugins
- Upload `.jar` files (drag-and-drop or file picker)
- List installed plugins with file size
- Delete plugins (restart required to apply)

### 🌍 Worlds *(NEW)*
Full world management tab — see full details in the [Worlds Feature](#worlds-feature) section below.

### 🤖 Bots
Manage Discord bots or in-game automation bots linked to the server.

### 💾 Backups
- Create named backups (zips the server world folders)
- View backup list with size and date
- Download backups to your local machine
- Delete old backups

### ⏰ Scheduler
Schedule recurring console commands (e.g. `/save-all` every 10 minutes, announcements, etc.)

### 👤 Users *(Owner only)*
- Create / delete panel user accounts
- Assign roles: Owner, Admin, Moderator
- Reset passwords

---

## 🔐 Roles & Permissions

| Tab | Owner | Admin | Moderator |
|---|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ |
| Console | ✅ | ✅ | ✅ |
| Players | ✅ | ✅ | ✅ |
| Files | ✅ | ✅ | ❌ |
| Plugins | ✅ | ✅ | ❌ |
| Worlds | ✅ | ✅ | ❌ |
| Bots | ✅ | ✅ | ❌ |
| Backups | ✅ | ✅ | ❌ |
| Scheduler | ✅ | ✅ | ❌ |
| Users | ✅ | ❌ | ❌ |

---

## 💻 Local Development

### Prerequisites
- Node.js 20+
- npm 9+
- A running Minecraft server (or mock backend)

### 1. Clone / extract the project

```bash
unzip cellosmp-panel.zip
cd cellosmp-panel
```

### 2. Install & start the backend

```bash
cd backend
cp .env.example .env
# Edit .env with your settings
npm install
npm run dev    # starts on port 3001
```

### 3. Install & start the frontend

```bash
cd frontend
npm install
npm start      # starts on port 3000, proxies /api to localhost:3001
```

Open `http://localhost:3000` in your browser.

---

## ☁️ Deploying to Oracle Cloud Free Tier

Oracle Cloud's **Always Free** tier gives you a permanent VM at no cost. Here's the full A-to-Z guide.

### Step 1 — Create Oracle Cloud Account

1. Go to [cloud.oracle.com](https://cloud.oracle.com) and click **Start for Free**.
2. Fill in your details. A credit card is required for identity verification but **you will not be charged** for Always Free resources.
3. Verify your email and phone number.
4. Wait for account activation (can take a few minutes to a few hours).

---

### Step 2 — Launch a Compute Instance

1. Log in to [cloud.oracle.com](https://cloud.oracle.com).
2. Go to **Compute → Instances → Create Instance**.
3. Configure the instance:
   - **Name**: `cellosmp-panel` (or anything you like)
   - **Image**: Ubuntu 22.04 (Always Free eligible — look for the label)
   - **Shape**: `VM.Standard.A1.Flex` (Ampere ARM) — *Always Free, up to 4 OCPUs + 24 GB RAM total across all Arm instances*
     - Or `VM.Standard.E2.1.Micro` (AMD) — *2 micro instances free*
   - **OCPUs**: 2 (Arm) or 1 (AMD micro)
   - **RAM**: 12 GB (Arm) or 1 GB (AMD micro)
   - **Storage**: 50 GB boot volume (free)
4. **SSH Keys**: Upload your public key (`~/.ssh/id_rsa.pub`) or generate a new pair and download the private key. **Keep this file safe — you cannot recover it.**
5. Click **Create**. Wait ~2 minutes for the instance to reach Running state.
6. Note the **Public IP address** from the instance detail page.

---

### Step 3 — Connect via SSH

From your local terminal:

```bash
ssh -i /path/to/your-private-key.pem ubuntu@YOUR_PUBLIC_IP
```

If you get a permissions error on the key:
```bash
chmod 400 /path/to/your-private-key.pem
```

---

### Step 4 — Open Firewall Ports

Oracle Cloud has two firewall layers. You need to open both.

#### A) Oracle Cloud Security List (VCN)

1. Go to **Networking → Virtual Cloud Networks → your VCN → Security Lists → Default Security List**.
2. Add **Ingress Rules**:

| Port | Protocol | Description |
|---|---|---|
| 22 | TCP | SSH (already open) |
| 80 | TCP | HTTP |
| 443 | TCP | HTTPS |
| 25565 | TCP | Minecraft Java |
| 19132 | UDP | Minecraft Bedrock (optional) |

#### B) Ubuntu UFW (OS firewall)

SSH into your server and run:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 25565/tcp
sudo ufw enable
sudo ufw status
```

Also, Oracle Linux instances use `iptables` rules that block everything by default. Run these to flush the blocking rules:

```bash
sudo iptables -F
sudo iptables -P INPUT ACCEPT
sudo iptables -P FORWARD ACCEPT
sudo iptables -P OUTPUT ACCEPT
# Save rules so they persist after reboot
sudo apt install iptables-persistent -y
sudo netfilter-persistent save
```

---

### Step 5 — Install Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node -v   # should be v20.x.x
npm -v    # should be 9.x or 10.x

# Install PM2 globally
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Install Certbot for SSL
sudo apt install -y certbot python3-certbot-nginx

# Install Java (for Minecraft server)
sudo apt install -y openjdk-21-jre-headless
java -version
```

---

### Step 6 — Upload & Configure the Panel

#### Option A: Upload from your local machine

```bash
# From your local machine
scp -i /path/to/key.pem -r cellosmp-panel/ ubuntu@YOUR_PUBLIC_IP:~/cellosmp-panel
```

#### Option B: Clone from GitHub (if you push it there)

```bash
git clone https://github.com/yourusername/cellosmp-panel.git ~/cellosmp-panel
```

#### Configure environment

```bash
cd ~/cellosmp-panel/backend
cp .env.example .env
nano .env
```

Fill in your `.env` (see [Environment Variables](#environment-variables) section below).

---

### Step 7 — Build & Start with PM2

You can use the included setup script:

```bash
cd ~/cellosmp-panel
bash setup.sh
```

Or do it manually:

```bash
# Install backend dependencies
cd ~/cellosmp-panel/backend
npm install

# Build the React frontend
cd ~/cellosmp-panel/frontend
npm install
npm run build

# Copy the build to the web root Nginx will serve
sudo mkdir -p /var/www/cellosmp-panel
sudo cp -r ~/cellosmp-panel/frontend/build/* /var/www/cellosmp-panel/

# Start backend with PM2
cd ~/cellosmp-panel/backend
pm2 start index.js --name cellosmp-panel
pm2 save
pm2 startup   # follow the printed command to enable auto-start on reboot
```

Verify the backend is running:
```bash
pm2 status
pm2 logs cellosmp-panel
```

---

### Step 8 — Set Up Nginx (Reverse Proxy)

Copy the included config:

```bash
sudo cp ~/cellosmp-panel/nginx.conf /etc/nginx/sites-available/cellosmp-panel
sudo ln -s /etc/nginx/sites-available/cellosmp-panel /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default   # remove default site
```

Edit the config to set your domain:

```bash
sudo nano /etc/nginx/sites-available/cellosmp-panel
# Replace all instances of "your-domain.com" with your actual domain or IP
```

If you don't have a domain yet and want to test with just your IP, simplify the config to plain HTTP:

```nginx
server {
    listen 80;
    server_name YOUR_PUBLIC_IP;

    root /var/www/cellosmp-panel;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }

    client_max_body_size 100M;
}
```

Test and reload Nginx:

```bash
sudo nginx -t           # should say "syntax is ok"
sudo systemctl reload nginx
sudo systemctl enable nginx
```

Your panel should now be accessible at `http://YOUR_PUBLIC_IP`.

---

### Step 9 — SSL with Let's Encrypt

> Requires a real domain name pointed at your server's IP via an A record in your DNS provider.

```bash
sudo certbot --nginx -d your-domain.com
```

Certbot will automatically:
- Obtain a free SSL certificate
- Modify your Nginx config for HTTPS
- Set up auto-renewal

Test auto-renewal:
```bash
sudo certbot renew --dry-run
```

Your panel is now at `https://your-domain.com` with a valid SSL cert. 🎉

---

### Step 10 — Keep Everything Running

| What | Command |
|---|---|
| View panel backend logs | `pm2 logs cellosmp-panel` |
| Restart backend | `pm2 restart cellosmp-panel` |
| Stop backend | `pm2 stop cellosmp-panel` |
| Check PM2 status | `pm2 status` |
| Restart Nginx | `sudo systemctl restart nginx` |
| View Nginx logs | `sudo tail -f /var/log/nginx/error.log` |
| Reboot server | `sudo reboot` (PM2 startup handles auto-restart) |

---

## 🔧 Environment Variables

Create `backend/.env` from `backend/.env.example`:

```env
# Server
PORT=3001
NODE_ENV=production

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_now
JWT_EXPIRES_IN=7d

# Minecraft server
MC_SERVER_DIR=/home/ubuntu/minecraft
MC_START_CMD=java -Xms1G -Xmx3G -jar server.jar nogui

# Panel admin (first-run default user)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=changeme123

# Backups
BACKUP_DIR=/home/ubuntu/backups
MAX_BACKUPS=10
```

> ⚠️ **Change `JWT_SECRET` and `ADMIN_PASSWORD` before deploying!** Never leave defaults in production.

---

## 📡 API Endpoints Reference

All endpoints are prefixed with `/api`. Authentication via `Authorization: Bearer <token>` header.

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Login, returns JWT token |
| GET | `/auth/me` | Get current user info |

### Server Control
| Method | Path | Description |
|---|---|---|
| GET | `/server/status` | Get server status, TPS, players |
| POST | `/server/start` | Start the Minecraft server |
| POST | `/server/stop` | Stop the server |
| POST | `/server/restart` | Restart the server |
| POST | `/server/command` | Send a console command |

### Worlds
| Method | Path | Description |
|---|---|---|
| GET | `/worlds` | List all world folders |
| POST | `/worlds/create` | Create a new blank world |
| POST | `/worlds/upload` | Upload a `.zip` world archive |
| POST | `/worlds/:name/set-default` | Set default world in `server.properties` |
| GET | `/worlds/:name/download` | Download world as `.zip` |
| DELETE | `/worlds/:name` | Delete a world folder |

### Plugins
| Method | Path | Description |
|---|---|---|
| GET | `/plugins` | List plugins |
| POST | `/plugins/upload` | Upload a `.jar` plugin |
| DELETE | `/plugins/:file` | Delete a plugin |

### Files
| Method | Path | Description |
|---|---|---|
| GET | `/files` | List directory contents |
| GET | `/files/read` | Read a file |
| POST | `/files/write` | Write/save a file |
| POST | `/files/upload` | Upload a file |
| DELETE | `/files` | Delete a file |

### Backups
| Method | Path | Description |
|---|---|---|
| GET | `/backups` | List backups |
| POST | `/backups/create` | Create a backup |
| GET | `/backups/:id/download` | Download a backup |
| DELETE | `/backups/:id` | Delete a backup |

### Players
| Method | Path | Description |
|---|---|---|
| GET | `/players` | List online players |
| POST | `/players/kick` | Kick a player |
| POST | `/players/ban` | Ban a player |
| POST | `/players/op` | Op a player |

### Users (Owner only)
| Method | Path | Description |
|---|---|---|
| GET | `/users` | List panel users |
| POST | `/users` | Create a panel user |
| PUT | `/users/:id` | Update user / reset password |
| DELETE | `/users/:id` | Delete a panel user |

---

## 🌍 Worlds Feature

The **Worlds** tab (owner + admin only) provides full world lifecycle management:

### What you can do

| Action | Description |
|---|---|
| **View all worlds** | See every world folder in your server directory with size, environment type, and seed |
| **Upload a world** | Drag-and-drop a `.zip` file containing a world folder — ideal for adding BedWars, SkyWars, OneBlock maps |
| **Create a world** | Generate a fresh blank world with a custom name, optional seed, and environment (Overworld / Nether / End) |
| **Set as Default** | Updates `server.properties` to use that world as the main world (requires restart) |
| **Download** | Zip and download any world to your local machine |
| **Delete** | Permanently remove a world (cannot delete the active default world) |

### World environments

- 🟢 **Overworld** (`normal`) — standard survival world
- 🟠 **Nether** (`nether`) — nether dimension world
- 🟣 **The End** (`the_end`) — end dimension world

### Multi-world plugin support

To use multiple worlds simultaneously on your server (e.g., BedWars + Survival + OneBlock), install one of these plugins:

- **[Multiverse-Core](https://dev.bukkit.org/projects/multiverse-core)** — most popular, works with Bukkit/Spigot/Paper
- **[MyWorlds](https://www.spigotmc.org/resources/myworlds.39594/)** — lightweight alternative

Once installed, worlds uploaded/created via this panel will be accessible via the plugin's world management commands (e.g. `/mv import WorldName normal`).

### Backend implementation notes

The worlds API endpoint (`/api/worlds`) should:
1. Scan the Minecraft server directory for folders containing a `level.dat` file (this identifies Minecraft world folders)
2. Read `server.properties` to determine which is the default world (`level-name=`)
3. Read each world's `level.dat` (NBT format) to extract the seed
4. Use `du -sb` or `fs.stat` recursively to calculate folder size

---

## 🔄 Updating the Panel

When you push changes to your panel:

```bash
# On the server
cd ~/cellosmp-panel
git pull   # if using git

# Rebuild frontend
cd frontend
npm install
npm run build
sudo cp -r build/* /var/www/cellosmp-panel/

# Restart backend if you changed backend code
pm2 restart cellosmp-panel
```

---

## 🐛 Troubleshooting

### Panel not loading / 502 Bad Gateway
```bash
pm2 status                  # is the backend running?
pm2 logs cellosmp-panel     # look for errors
sudo systemctl status nginx  # is nginx running?
```

### Can't connect to Minecraft server
- Check UFW: `sudo ufw status` — port 25565 must be open
- Check Oracle Security List — add TCP ingress for 25565
- Check `iptables -L` — Oracle instances block everything by default; see Step 4B

### Backend crashes on startup
```bash
pm2 logs cellosmp-panel --lines 50
# Usually a missing .env variable or wrong MC_SERVER_DIR path
```

### Frontend shows blank page
```bash
# Check if the build exists
ls /var/www/cellosmp-panel/
# If empty, rebuild:
cd ~/cellosmp-panel/frontend && npm run build
sudo cp -r build/* /var/www/cellosmp-panel/
```

### WebSocket (console) not connecting
- Make sure the `/socket.io/` location block is in your Nginx config with the `Upgrade` headers
- Check: `sudo nginx -t` for config errors

### SSL certificate fails
- Make sure your domain's DNS A record points to the server's public IP
- Wait for DNS propagation (can take up to 48h): `dig your-domain.com`

### World upload fails
- Check `client_max_body_size 100M;` is in your Nginx config
- Large worlds may need a higher limit: `client_max_body_size 500M;`

---

## 🔒 Security Best Practices

- **Change default credentials** — update `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env` before deploying
- **Strong JWT secret** — generate one: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- **HTTPS only** — always use Certbot SSL in production; never run over plain HTTP
- **Firewall** — only expose necessary ports (22, 80, 443, 25565)
- **SSH keys only** — disable password SSH auth: `PasswordAuthentication no` in `/etc/ssh/sshd_config`
- **Regular backups** — use the Backups tab to back up your worlds before making changes
- **Keep Node.js updated** — run `sudo apt update && sudo apt upgrade` regularly
- **PM2 log rotation** — `pm2 install pm2-logrotate` to prevent logs from filling your disk

---

## 📜 License

This project is private and intended for personal/community use on CelloSMP.

---

## 🙏 Credits

Built with ❤️ for CelloSMP. Inspired by [Aternos](https://aternos.org), [Pterodactyl](https://pterodactyl.io), and [Minehut](https://minehut.com).
# CelloSMP-Panel
