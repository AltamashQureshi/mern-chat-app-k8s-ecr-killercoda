<div align="center">

<!-- Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1E40AF,100:0EA5E9&height=200&section=header&text=⚡%20Volt%20Chat&fontSize=60&fontColor=ffffff&fontAlignY=38&desc=Production-Ready%20Real-Time%20Chat%20on%20Kubernetes&descAlignY=58&descSize=18" width="100%"/>

<!-- Badges -->
[![Kubernetes](https://img.shields.io/badge/Kubernetes-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)](https://kubernetes.io)
[![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com)
[![nginx](https://img.shields.io/badge/nginx-009639?style=for-the-badge&logo=nginx&logoColor=white)](https://nginx.org)
[![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](CONTRIBUTING.md)
[![Kubernetes Ready](https://img.shields.io/badge/Kubernetes-Production%20Ready-326CE5?style=flat-square&logo=kubernetes)](https://kubernetes.io)
[![HPA Enabled](https://img.shields.io/badge/HPA-Auto--Scaling%20Enabled-0EA5E9?style=flat-square)](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/)

<br/>

> **⚡ Volt Chat** is a production-grade, real-time group chat application built on the MERN stack, containerised with Docker, and fully orchestrated on Kubernetes — with zero minikube/local dependencies.

<br/>

[🚀 Quick Deploy](#-quick-deploy) • [📐 Architecture](#-architecture) • [📖 API Reference](#-api-reference) • [🔧 Configuration](#-configuration) • [📁 Project Structure](#-project-structure) • [🤝 Contributing](#-contributing)

</div>

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [📐 Architecture](#-architecture)
- [📁 Project Structure](#-project-structure)
- [🛠️ Tech Stack](#️-tech-stack)
- [🚀 Quick Deploy](#-quick-deploy)
- [☸️ Kubernetes Deployment](#️-kubernetes-deployment)
- [🔧 Configuration](#-configuration)
- [📖 API Reference](#-api-reference)
- [🔌 WebSocket Events](#-websocket-events)
- [🌐 Networking & DNS](#-networking--dns)
- [📈 Auto-Scaling (HPA)](#-auto-scaling-hpa)
- [🔒 Security](#-security)
- [🏗️ Production Checklist](#️-production-checklist)
- [🐛 Troubleshooting](#-troubleshooting)
- [🤝 Contributing](#-contributing)

---

## ✨ Features

<table>
<tr>
<td>

**💬 Real-Time Messaging**
- WebSocket-based via Socket.io 4
- Multi-room support
- Typing indicators
- System join/leave messages

</td>
<td>

**👥 Presence & Reactions**
- Live online/offline status
- Emoji reactions with real-time sync
- Room member counts
- Message history with pagination

</td>
<td>

**🔐 Auth & Security**
- JWT authentication (7-day expiry)
- bcryptjs password hashing
- Protected REST + WebSocket APIs
- CORS restricted to client origin

</td>
</tr>
<tr>
<td>

**☸️ Kubernetes-Native**
- 3-tier deployment (frontend / backend / DB)
- Rolling updates with zero downtime
- Health probes on all workloads
- HPA auto-scaling on CPU & memory

</td>
<td>

**🐳 Container-Ready**
- Multi-stage Docker builds
- Alpine-based minimal images
- Registry-agnostic (ECR, GCR, ACR, Docker Hub)
- `imagePullPolicy: Always`

</td>
<td>

**⚡ Performance**
- nginx SPA serving + API proxy
- MongoDB indexed by room + createdAt
- Init container dependency gating
- Graceful SIGTERM shutdown

</td>
</tr>
</table>

---

## 📐 Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Kubernetes Cluster                           │
│                       Namespace: volt-chat                           │
│                                                                      │
│  ┌──────────────────┐   ┌──────────────────┐   ┌─────────────────┐  │
│  │    FRONTEND       │   │     BACKEND       │   │    MONGODB      │  │
│  │  React 18 + nginx │──▶│ Node.js + Express │──▶│  MongoDB 7.0   │  │
│  │                   │   │  + Socket.io 4    │   │                 │  │
│  │  2 replicas       │   │  2 replicas       │   │  1 replica      │  │
│  │  NodePort :30080  │   │  ClusterIP :5000  │   │  ClusterIP      │  │
│  │  HPA: 2–6 pods    │   │  HPA: 2–8 pods    │   │  :27017         │  │
│  └──────────────────┘   └──────────────────┘   └─────────────────┘  │
│          │                       │                      │            │
│    ┌─────┴──────┐         ┌──────┴──────┐       ┌──────┴──────┐     │
│    │  ConfigMap │         │   Secret    │        │     PVC     │     │
│    │volt-chat-  │         │volt-chat-   │        │ mongodb-pvc │     │
│    │  config    │         │  secrets   │        │   (1Gi)     │     │
│    └────────────┘         └─────────────┘       └─────────────┘     │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    nginx Ingress Controller                   │   │
│  │          TLS Termination · WebSocket Upgrade · Routing        │   │
│  └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
         ▲
         │  NodePort :30080  OR  Ingress (domain)
         │
    External Users
```

### Request Flow

```
Browser ──▶ :30080 / Ingress
              │
         nginx pod (frontend)
              ├── /api/*       ──▶ backend-service:5000  ──▶ MongoDB
              ├── /socket.io/  ──▶ backend-service:5000  (WebSocket upgrade)
              └── /*           ──▶ index.html            (SPA fallback)
```

---

## 📁 Project Structure

```
volt-chat/
│
├── 📁 client/                          # React 18 frontend
│   ├── 📁 public/
│   │   └── index.html                  # HTML shell
│   ├── 📁 src/
│   │   ├── 📁 components/
│   │   │   ├── AuthPage.js             # Login + Register UI
│   │   │   ├── ChatApp.js              # Main chat interface
│   │   │   ├── Message.js              # Message bubble + reactions
│   │   │   └── Sidebar.js             # Online users panel
│   │   ├── 📁 context/
│   │   │   └── AuthContext.js          # JWT auth state (React Context)
│   │   ├── 📁 hooks/
│   │   │   └── useSocket.js            # Socket.io connection lifecycle hook
│   │   ├── App.js                      # Root router (Auth vs Chat)
│   │   ├── App.css                     # Electric dark theme
│   │   └── index.js                    # React DOM entry point
│   ├── Dockerfile                      # Multi-stage: Node build → nginx serve
│   ├── nginx.conf                      # SPA fallback + /api proxy + WS upgrade
│   ├── .env.example                    # Environment template
│   └── package.json
│
├── 📁 server/                          # Node.js backend
│   ├── 📁 middleware/
│   │   └── auth.js                     # JWT middleware (REST + Socket.io)
│   ├── 📁 models/
│   │   ├── User.js                     # Mongoose user schema + bcrypt hooks
│   │   └── Message.js                  # Mongoose message schema + reactions
│   ├── 📁 routes/
│   │   ├── auth.js                     # /api/auth/* endpoints
│   │   └── messages.js                 # /api/messages/* endpoints
│   ├── index.js                        # Express + Socket.io server entrypoint
│   ├── Dockerfile                      # Node 18 Alpine image
│   ├── .env.example                    # Environment template
│   └── package.json
│
├── 📁 k8s/                             # Kubernetes manifests (apply in order)
│   ├── 00-namespace.yaml               # Namespace: volt-chat
│   ├── 01-configmap-secret.yaml        # ConfigMap + Secret
│   ├── 02-mongodb.yaml                 # PV + PVC + Deployment + Service
│   ├── 03-backend.yaml                 # Deployment + ClusterIP Service
│   ├── 04-frontend.yaml                # Deployment + NodePort Service
│   ├── 05-ingress.yaml                 # Ingress (optional, domain-based)
│   └── 06-hpa.yaml                     # HorizontalPodAutoscaler
│
├── 📁 docs/                            # Documentation
│   ├── architecture-diagram.html       # Interactive architecture diagram
│   ├── api-document.docx               # Full API reference
│   ├── hld-document.docx               # High Level Design
│   └── lld-document.docx               # Low Level Design
│
├── deploy.sh                           # One-command build + push + deploy
├── .gitignore
└── README.md                           # You are here
```

---

## 🛠️ Tech Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Frontend** | React | 18.x | Component-based SPA |
| **Reverse Proxy** | nginx | Alpine | Static serving + API proxy |
| **API Server** | Express | 4.x | REST routing |
| **Real-Time** | Socket.io | 4.x | WebSocket + room management |
| **Database** | MongoDB + Mongoose | 7.x / 7.x | Document storage + ODM |
| **Auth** | JWT + bcryptjs | 9.x / 2.x | Stateless auth + password hashing |
| **HTTP Client** | Axios | 1.x | REST API calls from React |
| **Containers** | Docker | Multi-stage | Minimal Alpine-based images |
| **Orchestration** | Kubernetes | 1.28+ | Workload orchestration |
| **Namespace** | volt-chat | — | Resource isolation |

---

## 🚀 Quick Deploy

> **Prerequisites:** Docker · kubectl pointed at a live cluster · Container registry access

```bash
# Clone the repo
git clone https://github.com/your-org/volt-chat.git
cd volt-chat

# Build, push, and deploy in one command
./deploy.sh --registry docker.io/your-username

# With a versioned tag
./deploy.sh --registry docker.io/your-username --tag v1.0.0

# Skip build if images are already in the registry
./deploy.sh --registry docker.io/your-username --skip-build

# Check everything is running
kubectl get all -n volt-chat
```

---

## ☸️ Kubernetes Deployment

### Option A — Docker Hub

```bash
docker login
./deploy.sh --registry docker.io/<your-username>
```

### Option B — Amazon ECR

```bash
aws ecr get-login-password --region us-east-1 \
  | docker login --username AWS --password-stdin \
    123456789.dkr.ecr.us-east-1.amazonaws.com

./deploy.sh --registry 123456789.dkr.ecr.us-east-1.amazonaws.com/volt-chat
OR 
./deploy.sh \
  --registry 441953245974.dkr.ecr.ap-south-1.amazonaws.com/test01 \
  --backend-tag volt-chat-backend \
  --frontend-tag volt-chat-frontend \
  --aws-region ap-south-1
```

### Option C — Google Container Registry

```bash
gcloud auth configure-docker
./deploy.sh --registry gcr.io/<your-gcp-project>
```

### Option D — Azure Container Registry

```bash
az acr login --name <your-registry>
./deploy.sh --registry <your-registry>.azurecr.io
```

### Manual Step-by-Step

```bash
# 1. Build & push images
export REGISTRY=docker.io/your-username
docker build -t $REGISTRY/volt-chat-backend:latest  ./server
docker build -t $REGISTRY/volt-chat-frontend:latest ./client
docker push $REGISTRY/volt-chat-backend:latest
docker push $REGISTRY/volt-chat-frontend:latest

# 2. Update image refs in manifests
sed -i "s|image: volt-chat-backend:latest|image: $REGISTRY/volt-chat-backend:latest|g"  k8s/03-backend.yaml
sed -i "s|image: volt-chat-frontend:latest|image: $REGISTRY/volt-chat-frontend:latest|g" k8s/04-frontend.yaml

# 3. Apply in dependency order
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap-secret.yaml
kubectl apply -f k8s/02-mongodb.yaml
kubectl apply -f k8s/03-backend.yaml
kubectl apply -f k8s/04-frontend.yaml

# 4. Watch rollout
kubectl rollout status deployment/mongodb-deployment  -n volt-chat --timeout=180s
kubectl rollout status deployment/backend-deployment  -n volt-chat --timeout=180s
kubectl rollout status deployment/frontend-deployment -n volt-chat --timeout=120s

# 5. Access the app
kubectl get nodes -o wide   # grab EXTERNAL-IP
# Open http://<EXTERNAL-IP>:30080
```

### Enable Ingress (Domain-Based)

```bash
# 1. Install nginx ingress controller
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.9.4/deploy/static/provider/cloud/deploy.yaml

# 2. Edit k8s/05-ingress.yaml — replace 'volt-chat.yourdomain.com' with your domain

# 3. Apply
kubectl apply -f k8s/05-ingress.yaml

# 4. Get the assigned load balancer address
kubectl get ingress -n volt-chat
```

### Enable Auto-Scaling

```bash
# Install metrics-server (required for HPA)
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# Apply HPA for backend (2–8 pods) and frontend (2–6 pods)
kubectl apply -f k8s/06-hpa.yaml

# Monitor scaling
kubectl get hpa -n volt-chat -w
```

---

## 🔧 Configuration

All configuration is injected at runtime via Kubernetes ConfigMap and Secret. **No hardcoded values.**

### ConfigMap (`k8s/01-configmap-secret.yaml`)

| Key | Default | Description |
|-----|---------|-------------|
| `NODE_ENV` | `production` | Node environment |
| `PORT` | `5000` | Backend listen port |
| `MONGODB_URI` | `mongodb://mongodb-service:27017/chatapp` | In-cluster MongoDB URI |
| `CLIENT_URL` | `http://frontend-service` | Allowed CORS origin |

### Secret

| Key | Description | ⚠️ Action Required |
|-----|-------------|-------------------|
| `JWT_SECRET` | Base64-encoded JWT signing key | **Rotate before production!** |

```bash
# Generate a strong secret
openssl rand -base64 48

# Base64-encode it for the Secret manifest
echo -n "your-generated-secret" | base64
```

### Update `k8s/01-configmap-secret.yaml`

```yaml
# ConfigMap — update CLIENT_URL if using Ingress
data:
  CLIENT_URL: "https://volt-chat.yourdomain.com"

# Secret — always rotate JWT_SECRET
data:
  JWT_SECRET: "<your-base64-encoded-secret>"
```

---

## 📖 API Reference

> Base URL: `http://<NODE-IP>:30080` or your Ingress domain  
> All endpoints except `/api/auth/register` and `/api/auth/login` require:  
> `Authorization: Bearer <token>`

### Auth Endpoints

#### `POST /api/auth/register`
Create a new user account.

```json
// Request body
{ "username": "alice", "password": "securepass123" }

// 201 Created
{ "token": "eyJhbGci...", "user": { "_id": "...", "username": "alice", "isOnline": true } }
```

| Status | Meaning |
|--------|---------|
| `201` | Created — returns token + user |
| `400` | Missing fields or validation error |
| `409` | Username already taken |

---

#### `POST /api/auth/login`
Authenticate and receive a JWT.

```json
// Request body
{ "username": "alice", "password": "securepass123" }

// 200 OK
{ "token": "eyJhbGci...", "user": { "_id": "...", "username": "alice" } }
```

---

#### `GET /api/auth/me` 🔒
Returns the authenticated user's profile.

```json
// 200 OK
{ "user": { "_id": "...", "username": "alice", "isOnline": true, "lastSeen": "2024-..." } }
```

---

#### `GET /api/auth/users` 🔒
Returns all users except the requester, sorted by online status.

```json
// 200 OK
{ "users": [ { "_id": "...", "username": "bob", "isOnline": false } ] }
```

---

### Message Endpoints

#### `GET /api/messages/:room` 🔒
Paginated message history for a room.

```
GET /api/messages/general?page=1&limit=50
```

```json
// 200 OK
{
  "messages": [
    {
      "_id": "...",
      "content": "Hello!",
      "sender": { "_id": "...", "username": "alice", "avatar": null },
      "room": "general",
      "type": "text",
      "reactions": [{ "emoji": "👍", "users": ["user_id_1"] }],
      "createdAt": "2024-01-01T12:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 120 }
}
```

---

#### `DELETE /api/messages/:id` 🔒
Delete a message (author only).

```json
// 200 OK
{ "message": "Deleted" }
```

| Status | Meaning |
|--------|---------|
| `403` | Not the message author |
| `404` | Message not found |

---

#### `GET /health`
Kubernetes probe endpoint — no auth required.

```json
// 200 OK
{ "status": "ok", "uptime": 12345.67, "mongo": "connected" }
```

---

## 🔌 WebSocket Events

Connect with JWT auth:

```js
import { io } from 'socket.io-client';

const socket = io('http://<host>', {
  auth: { token: localStorage.getItem('token') },
  path: '/socket.io/'
});
```

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `room:join` | `{ room: string }` | Join a chat room |
| `room:leave` | `{ room: string }` | Leave a chat room |
| `message:send` | `{ content: string, room: string }` | Send a message |
| `message:react` | `{ messageId: string, emoji: string }` | Toggle emoji reaction |
| `typing:start` | `{ room: string }` | Broadcast typing started |
| `typing:stop` | `{ room: string }` | Broadcast typing stopped |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | `Message` object | New message in room |
| `message:updated` | `Message` object | Message updated (reactions) |
| `users:online` | `User[]` | Updated online user list |
| `room:members` | `{ room: string, count: number }` | Room member count changed |
| `typing:update` | `{ userId, username, isTyping }` | Typing status changed |
| `error` | `{ message: string }` | Server-side error |

---

## 🌐 Networking & DNS

### Cluster-Internal DNS

| Service | Short DNS | Full FQDN | Port | Type |
|---------|-----------|-----------|------|------|
| MongoDB | `mongodb-service` | `mongodb-service.volt-chat.svc.cluster.local` | 27017 | ClusterIP |
| Backend | `backend-service` | `backend-service.volt-chat.svc.cluster.local` | 5000 | ClusterIP |
| Frontend | `frontend-service` | `frontend-service.volt-chat.svc.cluster.local` | 80 | NodePort (30080) |

### nginx Proxy Rules (inside frontend pod)

```nginx
# API proxy
location /api/ {
  proxy_pass http://backend-service:5000;
}

# WebSocket upgrade for Socket.io
location /socket.io/ {
  proxy_pass         http://backend-service:5000;
  proxy_http_version 1.1;
  proxy_set_header   Upgrade $http_upgrade;
  proxy_set_header   Connection "Upgrade";
}

# SPA fallback
location / {
  try_files $uri $uri/ /index.html;
}
```

---

## 📈 Auto-Scaling (HPA)

Volt Chat ships with HorizontalPodAutoscaler for both tiers:

| HPA | Min | Max | CPU Trigger | Memory Trigger |
|-----|-----|-----|-------------|----------------|
| `backend-hpa` | 2 | 8 | ≥ 70% | ≥ 80% |
| `frontend-hpa` | 2 | 6 | ≥ 70% | — |

```bash
# Watch HPA in real time
kubectl get hpa -n volt-chat -w

# Describe for detailed metrics
kubectl describe hpa backend-hpa -n volt-chat
```

> **Note:** Requires [metrics-server](https://github.com/kubernetes-sigs/metrics-server) deployed in the cluster.

---

## 🔒 Security

| Area | Implementation |
|------|---------------|
| **Authentication** | JWT (HS256), 7-day expiry, validated on every request and socket connection |
| **Password Storage** | bcryptjs (10 salt rounds) — plaintext never persisted |
| **Secret Management** | Kubernetes Secret (base64); recommend [Sealed Secrets](https://github.com/bitnami-labs/sealed-secrets) or [Vault](https://www.vaultproject.io/) for production |
| **Network Isolation** | Backend and MongoDB exposed only via ClusterIP — unreachable from outside the cluster |
| **CORS** | Restricted to `CLIENT_URL` value from ConfigMap |
| **TLS** | Handled by nginx Ingress Controller + [cert-manager](https://cert-manager.io/) (opt-in via `k8s/05-ingress.yaml`) |
| **Image Pull** | `imagePullPolicy: Always` — always pulls from authenticated registry |

### Rotate JWT Secret

```bash
# 1. Generate new secret
NEW_SECRET=$(openssl rand -base64 48)
echo -n "$NEW_SECRET" | base64

# 2. Update k8s/01-configmap-secret.yaml with new base64 value

# 3. Apply and rolling-restart backend
kubectl apply -f k8s/01-configmap-secret.yaml
kubectl rollout restart deployment/backend-deployment -n volt-chat
```

---

## 🏗️ Production Checklist

```
[ ] Rotate JWT_SECRET from the default value
[ ] Set CLIENT_URL in ConfigMap to your actual domain
[ ] Enable TLS in k8s/05-ingress.yaml (cert-manager)
[ ] Replace hostPath PV with cloud StorageClass (EBS / GCE PD / Azure Disk)
[ ] Add Redis adapter to backend for Socket.io multi-replica state sharing
[ ] Configure imagePullSecrets if using a private registry
[ ] Deploy metrics-server and apply k8s/06-hpa.yaml
[ ] Set up PodDisruptionBudget to prevent simultaneous evictions
[ ] Use MongoDB Atlas or replica set for HA database
[ ] Configure cluster-level network policies to restrict inter-pod traffic
[ ] Set up centralised logging (Loki / CloudWatch / Stackdriver)
[ ] Set up monitoring (Prometheus + Grafana)
```

---

## 🐛 Troubleshooting

### Pods stuck in `Pending`

```bash
kubectl describe pod <pod-name> -n volt-chat
# Check Events section for resource constraints or unschedulable nodes
```

### Backend `CrashLoopBackOff`

```bash
kubectl logs deploy/backend-deployment -n volt-chat --previous
# Usually: MongoDB not reachable, or JWT_SECRET not set
```

### Frontend shows blank page / API 502

```bash
# Check backend is running
kubectl get pods -n volt-chat

# Check nginx proxy target
kubectl exec -it deploy/frontend-deployment -n volt-chat -- \
  wget -qO- http://backend-service:5000/health
```

### HPA not scaling

```bash
# Verify metrics-server is running
kubectl get pods -n kube-system | grep metrics-server

# Check HPA status
kubectl describe hpa backend-hpa -n volt-chat
# Look for "unable to get metrics" warning
```

### Socket.io WebSocket fails (Ingress)

Ensure the Ingress has the WebSocket upgrade annotations:

```yaml
annotations:
  nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
  nginx.ingress.kubernetes.io/proxy-send-timeout: "3600"
  nginx.ingress.kubernetes.io/proxy-http-version: "1.1"
```

### Useful Debug Commands

```bash
# All resources in namespace
kubectl get all -n volt-chat -o wide

# Pod logs (follow)
kubectl logs -f deploy/backend-deployment  -n volt-chat
kubectl logs -f deploy/frontend-deployment -n volt-chat
kubectl logs -f deploy/mongodb-deployment  -n volt-chat

# Exec into containers
kubectl exec -it deploy/backend-deployment  -n volt-chat -- sh
kubectl exec -it deploy/mongodb-deployment  -n volt-chat -- mongosh

# Port-forward for local debugging (no NodePort needed)
kubectl port-forward svc/frontend-service 8080:80   -n volt-chat
kubectl port-forward svc/backend-service  5001:5000 -n volt-chat

# Force rolling restart
kubectl rollout restart deployment/backend-deployment  -n volt-chat
kubectl rollout restart deployment/frontend-deployment -n volt-chat

# Scale manually
kubectl scale deployment/backend-deployment --replicas=4 -n volt-chat
```

### Teardown

```bash
# Remove all Volt Chat resources (namespace + namespaced resources)
kubectl delete namespace volt-chat

# Also remove the cluster-scoped PersistentVolume
kubectl delete pv mongodb-pv
```

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

```bash
# Fork the repo, then clone your fork
git clone https://github.com/your-username/volt-chat.git
cd volt-chat

# Create a feature branch
git checkout -b feature/your-feature-name

# Make your changes...

# Commit with conventional commits
git commit -m "feat: add private direct message support"
git commit -m "fix: socket reconnection on token refresh"
git commit -m "docs: update HPA configuration guide"

# Push and open a PR
git push origin feature/your-feature-name
```

### Conventional Commit Types

| Prefix | Use for |
|--------|---------|
| `feat` | New features |
| `fix` | Bug fixes |
| `docs` | Documentation changes |
| `chore` | Build / dependency updates |
| `refactor` | Code refactoring |
| `test` | Adding or updating tests |
| `perf` | Performance improvements |

---

## 📄 License

MIT © Volt Chat Contributors

---

## 🗺️ Roadmap

- [ ] **Redis Adapter** — Socket.io shared state for multi-replica backends
- [ ] **Private DMs** — Per-user socket rooms and DM collection
- [ ] **File Uploads** — S3/GCS-backed media attachments
- [ ] **Message Search** — MongoDB Atlas Search or Elasticsearch
- [ ] **GitHub Actions CI/CD** — Automated build + deploy on push to `main`
- [ ] **PodDisruptionBudget** — Cluster-maintenance resilience
- [ ] **Helm Chart** — Parameterised chart for easy multi-environment deployment
- [ ] **End-to-End Encryption** — Signal protocol or libsodium

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1E40AF,100:0EA5E9&height=100&section=footer" width="100%"/>

**Built with ⚡ on Kubernetes**

</div>
