<div align="center">

# ⚡ VaultPulse PayOps
### Cloud-Native Payment Operations & Real-Time Telemetry Platform

[![AWS EKS](https://img.shields.io/badge/AWS-EKS%20(ap--south--1)-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)](https://aws.amazon.com/eks/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Declarative%20YAML-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)](https://kubernetes.io/)
[![Jenkins](https://img.shields.io/badge/CI%2FCD-Jenkins%20Pipeline-D24939?style=for-the-badge&logo=jenkins&logoColor=white)](https://www.jenkins.io/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL%20StatefulSet-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![AWS WAF](https://img.shields.io/badge/Security-AWS%20WAF%20%2B%20ACM-DD344C?style=for-the-badge&logo=amazonaws&logoColor=white)](https://aws.amazon.com/waf/)

**End-to-end DevSecOps & Cloud Infrastructure portfolio project demonstrating automated CI/CD, modular Kubernetes manifests, persistent StatefulSet storage, and edge security on AWS.**

</div>

---

## 📌 Project Overview

**VaultPulse PayOps** is a containerized microservice platform simulating a real-time payment routing switch and operational telemetry ledger. Built to demonstrate production-grade **Cloud & DevOps engineering practices**, the project covers automated builds, security scanning, multi-replica Kubernetes deployments, persistent PostgreSQL storage, and load balancer edge protection.

### Key Capabilities
- **Real-Time Payment Switch Simulator:** Routes simulated UPI/NEFT payment payloads across AWS routing zones with configurable latency and risk scoring.
- **Persistent Settlement Ledger:** Stores transaction records in a Kubernetes `StatefulSet` backed by an AWS EBS (`gp2`) `PersistentVolumeClaim`, ensuring zero data loss across pod restarts.
- **Live Operational Telemetry (`/api/telemetry`):** Tracks processed volume, settled vs. fraud-held counts, retry queues, and switch latency (`ms`).
- **Modular Declarative Kubernetes (`k8s/`):** Clean, ordered YAML manifests replacing fragile monolithic charts for predictable rollouts.

---

## 🏗️ System Architecture

```text
                        ┌───────────────────────────────────────┐
                        │           End User / Client           │
                        └───────────────────┬───────────────────┘
                                            │ HTTPS (TLS via AWS ACM)
                                            ▼
                        ┌───────────────────────────────────────┐
                        │     AWS Load Balancer + AWS WAF       │
                        │   (Edge DDoS & OWASP Rule Filtering)  │
                        └───────────────────┬───────────────────┘
                                            │
                                            ▼
                        ┌───────────────────────────────────────┐
                        │      NGINX Ingress Controller         │
                        │      (ingress-nginx Namespace)        │
                        └─────────┬─────────────────┬───────────┘
                                  │ /               │ /api/*
                    ┌─────────────▼───┐         ┌───▼─────────────┐
                    │   Frontend UI   │         │   Backend API   │
                    │  (2 Replicas)   │         │  (2 Replicas)   │
                    │   React/Nginx   │         │   Spring Boot   │
                    └─────────────────┘         └───┬─────────────┘
                                                    │ JDBC (5432)
                                                    ▼
                                        ┌───────────────────────┐
                                        │   PostgreSQL 15       │
                                        │  StatefulSet (1 Pod)  │
                                        └───────────┬───────────┘
                                                    │
                                                    ▼
                                        ┌───────────────────────┐
                                        │  AWS EBS Volume (gp2) │
                                        │   5Gi Persistent PVC  │
                                        └───────────────────────┘

           
                                       
```

--

## 📸 Architecture, Telemetry, CI/CD & Cluster Proof

| Cloud Architecture & Live Dashboard | CI/CD Pipeline & Kubernetes Cluster Status |
| --- | --- |
|  |  |

---

## 🛠️ Tech Stack & Infrastructure

| Layer | Technology / Service | Purpose |
| --- | --- | --- |
| **Cloud & Orchestration** | AWS EKS (`ap-south-1`), EC2 | Managed Kubernetes control plane & worker nodes |
| **Edge Security & SSL** | AWS WAF, AWS ACM, Route 53 / DNS | HTTPS/TLS termination & Web Application Firewall rules |
| **Ingress & Monitoring** | `ingress-nginx`, `metrics-server` | Path-based traffic routing (`/`, `/api`) & resource metrics |
| **CI/CD Automation** | Jenkins (`application-pipeline.jdp`) | Automated build, quality/security gates & EKS rollout |
| **Code Quality & Security** | Maven, SonarQube, Trivy, Docker Hub | Static code analysis, container CVE scanning & image registry |
| **Application Tier** | Spring Boot (Java), React | REST API (`/api/transactions`, `/api/telemetry`) & Ops UI |
| **Database & Storage** | PostgreSQL `StatefulSet`, AWS EBS (`gp2`) | Stateful database with `5Gi` `ReadWriteOnce` (`Bound`) PVC |

---

## 📂 Repository Structure

```text
VaultPulse-PayOps-Project-v2/
├── application-pipeline.jdp      # Jenkins CI/CD declarative pipeline
├── k8s/                          # Modular Kubernetes manifests
│   ├── 00-namespace.yaml         # Isolated 'vaultpulse' namespace
│   ├── 01-postgres.yaml          # Headless Service + StatefulSet + gp2 PVC (5Gi)
│   ├── 02-backend.yaml           # Spring Boot Deployment (2 replicas) & ClusterIP
│   ├── 03-frontend.yaml          # Frontend UI Deployment (2 replicas) & ClusterIP
│   └── 04-ingress.yaml           # NGINX Ingress routing '/' and '/api'
├── backend/                      # Spring Boot REST API source & Dockerfile
├── frontend/                     # React Ops Dashboard source & Dockerfile
└── docs/                         # Architecture & cluster verification screenshots

```

---

## 🔄 CI/CD Pipeline Workflow

1. **Source Checkout:** Pulls latest commits from GitHub on push.
2. **Build & Unit Compile:** Packages the Spring Boot backend with Maven.
3. **Code Quality & Image Scan:** Runs SonarQube analysis and Trivy vulnerability scanning before registry push.
4. **Container Build & Push:** Builds versioned Docker images (`backend` & `frontend`) and pushes to Docker Hub.
5. **EKS Deployment:**
* Configures `kubectl` context for `vaultpulse-eks-cluster` (`ap-south-1`).
* Ensures `ingress-nginx` and `metrics-server` cluster add-ons are active.
* Applies declarative manifests (`kubectl apply -f k8s/ --recursive`).
* Updates running deployments with the newly built image tags (`kubectl set image`).



---

## 🔌 Core API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/transactions` | Creates and scores a simulated payment transaction in PostgreSQL |
| `GET` | `/api/transactions` | Fetches persistent transaction history from the settlement ledger |
| `GET` | `/api/telemetry` | Returns aggregated volume, settled/hold counts, and switch latency (`ms`) |

---

## 🧩 Real-World Engineering Challenges Solved

1. **Migrating from Complex Charts to Modular Manifests:**
* *Challenge:* Monolithic Helm templating caused YAML indentation/parsing failures during automated pipeline runs.
* *Resolution:* Refactored application workloads into five isolated, ordered manifests (`00-namespace.yaml` to `04-ingress.yaml`), simplifying debugging and improving rollout reliability.


2. **Resolving PostgreSQL `Pending` PVC on AWS EKS:**
* *Challenge:* Database pod remained in `Pending` state due to an unbound PersistentVolumeClaim lacking an explicit storage class.
* *Resolution:* Configured `storageClassName: gp2` with a `5Gi` EBS volume claim in `01-postgres.yaml`, achieving `Bound` status and verifying persistence across pod restarts.


3. **Edge Hardening with ACM & AWS WAF:**
* *Challenge:* Exposing raw HTTP load balancer endpoints lacked encryption and request filtering.
* *Resolution:* Configured TLS termination via AWS Certificate Manager (ACM) and attached AWS WAF rules to protect ingress traffic.



---

## 💻 Run Locally (Zero AWS Cost)

Recruiters or reviewers can test the full stack locally using Docker without provisioning AWS resources:

```bash
# 1. Clone the repository
git clone [https://github.com/premanand-dalvi/VaultPulse-PayOps-Project-v2.git](https://github.com/premanand-dalvi/VaultPulse-PayOps-Project-v2.git)
cd VaultPulse-PayOps-Project-v2

# 2. Start PostgreSQL, Backend, and Frontend locally
docker compose up --build -d

# 3. Verify API telemetry
curl http://localhost:8080/api/telemetry

```

---

## 💰 Cloud Cost Optimization Practice

* **Zero-Idle-Spend Discipline:** EKS worker node groups are scaled to `0` (`desiredSize=0`) immediately after testing and verification runs to prevent continuous EC2/NAT/ELB charges.
* **Reproducible Infrastructure:** Declarative `k8s/` manifests allow the entire application stack to be recreated cleanly within minutes whenever needed.

---

## 👤 Author

**Premanand Dalavi** — Aspiring Cloud & DevOps Engineer

* **GitHub:** [@premanand-dalvi](https://www.google.com/search?q=https://github.com/premanand-dalvi)

```

```
