#!/bin/bash
# =============================================================
# Volt Chat — Deploy Script for Kubernetes (Cloud / kubeadm)
#
# Usage:
#   # Standard registry (image per repo):
#   ./deploy.sh --registry docker.io/myuser
#   ./deploy.sh --registry gcr.io/my-project
#
#   # Single ECR/ACR repo with tag-based naming:
#   ./deploy.sh --registry 1234.dkr.ecr.ap-south-1.amazonaws.com/volt-chat \
#               --backend-tag volt-chat-backend \
#               --frontend-tag volt-chat-frontend
#
#   # Skip build (images already in registry or Docker):
#   ./deploy.sh --registry <reg> --skip-build
#   ./deploy.sh --skip-build          # local containerd mode
#
#   # Override image tag (default: latest):
#   ./deploy.sh --registry docker.io/myuser --tag v1.2.0
# =============================================================
set -e

REGISTRY=""
TAG="latest"
BACKEND_TAG=""       # override image tag for backend  (e.g. volt-chat-backend)
FRONTEND_TAG=""      # override image tag for frontend (e.g. volt-chat-frontend)
SKIP_BUILD=0
NAMESPACE="volt-chat"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'
log_step() { echo -e "\n${CYAN}${BOLD}▶ $1${NC}"; }
log_ok()   { echo -e "${GREEN}✅ $1${NC}"; }
log_warn() { echo -e "${YELLOW}⚠  $1${NC}"; }
log_err()  { echo -e "${RED}❌ $1${NC}"; exit 1; }

usage() {
  echo -e "${BOLD}Usage:${NC}"
  echo "  ./deploy.sh --registry <registry>                           # Standard (one repo per image)"
  echo "  ./deploy.sh --registry <ecr-repo> --backend-tag <tag> \\   # ECR single-repo style"
  echo "              --frontend-tag <tag>"
  echo "  ./deploy.sh --skip-build                                    # Local containerd (no registry)"
  echo "  ./deploy.sh --registry <registry> --skip-build             # Images already pushed"
  echo ""
  echo -e "${BOLD}Examples:${NC}"
  echo "  ./deploy.sh --registry docker.io/myuser"
  echo "  ./deploy.sh --registry gcr.io/my-project --tag v1.0.0"
  echo "  ./deploy.sh --registry 1234.dkr.ecr.ap-south-1.amazonaws.com/volt-chat \\"
  echo "              --backend-tag volt-chat-backend --frontend-tag volt-chat-frontend"
  echo "  ./deploy.sh --registry 1234.dkr.ecr.ap-south-1.amazonaws.com/volt-chat \\"
  echo "              --backend-tag volt-chat-backend --frontend-tag volt-chat-frontend \\"
  echo "              --skip-build"
  exit 0
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --registry)     REGISTRY="${2:-}";     shift 2 ;;
    --tag)          TAG="${2:-latest}";    shift 2 ;;
    --backend-tag)  BACKEND_TAG="${2:-}";  shift 2 ;;
    --frontend-tag) FRONTEND_TAG="${2:-}"; shift 2 ;;
    --aws-region)   AWS_REGION="${2:-}";   shift 2 ;;
    --skip-build)   SKIP_BUILD=1;          shift   ;;
    --help|-h)      usage ;;
    *)              log_warn "Unknown argument: $1"; shift ;;
  esac
done

# ── Resolve final image references ─────────────────────────────
if [[ -n "$REGISTRY" ]]; then
  # If explicit per-image tags given (ECR single-repo style): REGISTRY:TAG
  if [[ -n "$BACKEND_TAG" && -n "$FRONTEND_TAG" ]]; then
    FULL_BACKEND="${REGISTRY}:${BACKEND_TAG}"
    FULL_FRONTEND="${REGISTRY}:${FRONTEND_TAG}"
  else
    # Standard: REGISTRY/image-name:TAG
    FULL_BACKEND="${REGISTRY}/volt-chat-backend:${TAG}"
    FULL_FRONTEND="${REGISTRY}/volt-chat-frontend:${TAG}"
  fi
  PULL_POLICY="Always"
else
  # No registry — local containerd mode
  FULL_BACKEND="volt-chat-backend:latest"
  FULL_FRONTEND="volt-chat-frontend:latest"
  PULL_POLICY="Never"
fi

# ── Validate no leading slash ───────────────────────────────────
[[ "$FULL_BACKEND"  == /* ]] && log_err "Backend image has a leading slash: ${FULL_BACKEND}\nCheck your --registry value."
[[ "$FULL_FRONTEND" == /* ]] && log_err "Frontend image has a leading slash: ${FULL_FRONTEND}\nCheck your --registry value."

# ── Prerequisites ───────────────────────────────────────────────
log_step "Checking prerequisites..."
command -v kubectl >/dev/null 2>&1 || log_err "kubectl not found."
kubectl cluster-info >/dev/null 2>&1 || log_err "Cannot reach Kubernetes cluster. Check kubeconfig."
log_ok "kubectl + cluster reachable"

echo -e "  Backend  image : ${CYAN}${FULL_BACKEND}${NC}"
echo -e "  Frontend image : ${CYAN}${FULL_FRONTEND}${NC}"
echo -e "  Pull policy    : ${CYAN}${PULL_POLICY}${NC}"

# ── Build & Push ────────────────────────────────────────────────
if [[ $SKIP_BUILD -eq 1 && -n "$REGISTRY" ]]; then
  # Images already in registry — nothing to do here
  log_warn "--skip-build: skipping build and push. Images must already exist in registry."

elif [[ $SKIP_BUILD -eq 1 && -z "$REGISTRY" ]]; then
  # Local containerd mode — build locally if images missing in Docker
  command -v docker >/dev/null 2>&1 || log_err "docker not found."
  if ! docker image inspect "${FULL_BACKEND}" >/dev/null 2>&1; then
    log_step "Building backend locally: ${FULL_BACKEND}"
    docker build -t "${FULL_BACKEND}" ./server && log_ok "Backend built"
  else
    log_ok "Backend already in Docker: ${FULL_BACKEND}"
  fi
  if ! docker image inspect "${FULL_FRONTEND}" >/dev/null 2>&1; then
    log_step "Building frontend locally: ${FULL_FRONTEND}"
    docker build -t "${FULL_FRONTEND}" ./client && log_ok "Frontend built"
  else
    log_ok "Frontend already in Docker: ${FULL_FRONTEND}"
  fi

else
  # Normal build + push
  command -v docker >/dev/null 2>&1 || log_err "docker not found."

  log_step "Building backend image: ${FULL_BACKEND}"
  docker build -t "${FULL_BACKEND}" ./server
  log_ok "Backend image built"

  log_step "Building frontend image: ${FULL_FRONTEND}"
  docker build -t "${FULL_FRONTEND}" ./client
  log_ok "Frontend image built"

  if [[ -n "$REGISTRY" ]]; then
    log_step "Pushing images to registry..."
    docker push "${FULL_BACKEND}"
    docker push "${FULL_FRONTEND}"
    log_ok "Images pushed to ${REGISTRY}"
  fi
fi

# ── Load into containerd (local mode only) ──────────────────────
if [[ "$PULL_POLICY" == "Never" ]]; then
  command -v ctr >/dev/null 2>&1 || log_err "ctr (containerd CLI) not found."

  load_images() {
    local NODE="$1"
    local SSH_CMD=""
    [[ "$NODE" != "local" ]] && SSH_CMD="ssh -o StrictHostKeyChecking=no ${NODE}"

    log_step "Loading images into containerd on: ${NODE}"

    # busybox for init container
    if ! ${SSH_CMD} ctr -n k8s.io images ls 2>/dev/null | grep -q "busybox:1.36"; then
      docker pull busybox:1.36 -q
      docker save busybox:1.36 | ${SSH_CMD} ctr -n k8s.io images import -
      log_ok "busybox:1.36 → ${NODE}"
    else
      log_ok "busybox:1.36 already on ${NODE}"
    fi

    docker save "${FULL_BACKEND}"  | ${SSH_CMD} ctr -n k8s.io images import - && log_ok "backend  → ${NODE}"
    docker save "${FULL_FRONTEND}" | ${SSH_CMD} ctr -n k8s.io images import - && log_ok "frontend → ${NODE}"
  }

  load_images "local"

  WORKERS=$(kubectl get nodes \
    --selector='!node-role.kubernetes.io/control-plane' \
    -o jsonpath='{.items[*].metadata.name}' 2>/dev/null || true)

  for NODE in $WORKERS; do
    if ssh -o ConnectTimeout=5 -o StrictHostKeyChecking=no -o BatchMode=yes "$NODE" true 2>/dev/null; then
      load_images "$NODE"
    else
      log_warn "Cannot SSH to $NODE — load manually:"
      log_warn "  docker save busybox:1.36      | ssh $NODE 'ctr -n k8s.io images import -'"
      log_warn "  docker save ${FULL_BACKEND}   | ssh $NODE 'ctr -n k8s.io images import -'"
      log_warn "  docker save ${FULL_FRONTEND}  | ssh $NODE 'ctr -n k8s.io images import -'"
    fi
  done
fi

# ── Patch manifests ─────────────────────────────────────────────
log_step "Patching manifests → image: backend=${FULL_BACKEND}, frontend=${FULL_FRONTEND}, pullPolicy=${PULL_POLICY}"

sed -i "s|image:.*volt-chat-backend.*|image: ${FULL_BACKEND}|g"    k8s/03-backend.yaml
sed -i "s|imagePullPolicy:.*|imagePullPolicy: ${PULL_POLICY}|" k8s/03-backend.yaml

sed -i "s|image:.*volt-chat-frontend.*|image: ${FULL_FRONTEND}|g"  k8s/04-frontend.yaml
sed -i "s|imagePullPolicy:.*|imagePullPolicy: ${PULL_POLICY}|" k8s/04-frontend.yaml

# Guard: fail fast if image name got a leading slash
grep -E "image: /" k8s/03-backend.yaml k8s/04-frontend.yaml 2>/dev/null \
  && log_err "Image name has a leading slash after patching — check --registry value."

log_ok "Manifests patched"

# ── Clean up stale PV ───────────────────────────────────────────
if kubectl get pv mongodb-pv >/dev/null 2>&1; then
  PV_STATUS=$(kubectl get pv mongodb-pv -o jsonpath='{.status.phase}')
  if [[ "$PV_STATUS" == "Released" || "$PV_STATUS" == "Failed" ]]; then
    log_warn "PV mongodb-pv is '${PV_STATUS}' — deleting for clean rebind..."
    kubectl delete pv mongodb-pv --grace-period=0 --force 2>/dev/null || true
    sleep 2
  fi
fi

# ── ECR imagePullSecret (auto-create when ECR registry detected) ────────────
if [[ "$PULL_POLICY" == "Always" && "$REGISTRY" == *".dkr.ecr."* ]]; then
  if [[ -z "$AWS_REGION" ]]; then
    AWS_REGION=$(echo "$REGISTRY" | sed 's/.*\.dkr\.ecr\.//;s/\.amazonaws.*//')
    log_warn "AWS region auto-detected from registry URL: ${AWS_REGION}"
  fi

  log_step "Creating ECR imagePullSecret: ecr-pull-secret in ${NAMESPACE}..."
  kubectl apply -f k8s/00-namespace.yaml 2>/dev/null || true

  if ECR_PASSWORD=$(aws ecr get-login-password --region "${AWS_REGION}" 2>/dev/null); then
    ECR_SERVER=$(echo "$REGISTRY" | cut -d/ -f1)
    kubectl create secret docker-registry ecr-pull-secret \
      --docker-server="${ECR_SERVER}" \
      --docker-username=AWS \
      --docker-password="${ECR_PASSWORD}" \
      --namespace="${NAMESPACE}" \
      --dry-run=client -o yaml | kubectl apply -f -
    log_ok "imagePullSecret ecr-pull-secret created/refreshed"
  else
    log_warn "Could not get ECR token — create secret manually:"
    log_warn "  aws ecr get-login-password --region ${AWS_REGION} | \\"
    log_warn "  kubectl create secret docker-registry ecr-pull-secret \\"
    log_warn "    --docker-server=\$(echo ${REGISTRY} | cut -d/ -f1) \\"
    log_warn "    --docker-username=AWS --docker-password-stdin -n ${NAMESPACE}"
  fi
fi

# ── Apply manifests ─────────────────────────────────────────────
log_step "Applying Kubernetes manifests..."
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap-secret.yaml
kubectl apply -f k8s/02-mongodb.yaml
kubectl apply -f k8s/03-backend.yaml
kubectl apply -f k8s/04-frontend.yaml
log_ok "All manifests applied"

# ── Wait ────────────────────────────────────────────────────────
log_step "Waiting for rollout..."
kubectl rollout status deployment/mongodb-deployment  -n "${NAMESPACE}" --timeout=180s && log_ok "MongoDB  ✓"
kubectl rollout status deployment/backend-deployment  -n "${NAMESPACE}" --timeout=180s && log_ok "Backend  ✓"
kubectl rollout status deployment/frontend-deployment -n "${NAMESPACE}" --timeout=120s && log_ok "Frontend ✓"

# ── Summary ─────────────────────────────────────────────────────
log_step "Deployment complete! ⚡"

NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="ExternalIP")].address}' 2>/dev/null || true)
[[ -z "$NODE_IP" ]] && \
  NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}' 2>/dev/null || echo "<NODE_IP>")

echo -e "\n${BOLD}Access Volt Chat:${NC}"
echo -e "  NodePort : ${CYAN}http://${NODE_IP}:30080${NC}"
echo -e "  Ingress  : kubectl apply -f k8s/05-ingress.yaml\n"
echo -e "${BOLD}Useful commands:${NC}"
echo "  kubectl get pods   -n ${NAMESPACE} -o wide"
echo "  kubectl get svc    -n ${NAMESPACE}"
echo "  kubectl logs -f deploy/backend-deployment  -n ${NAMESPACE}"
echo "  kubectl logs -f deploy/frontend-deployment -n ${NAMESPACE}"
echo "  kubectl apply -f k8s/06-hpa.yaml   # enable auto-scaling"
