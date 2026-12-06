# VaultPulse PG & Building Command

[![Cloud](https://img.shields.io/badge/Cloud-AWS%20EKS%20%7C%20Route%2053-FF9900?style=for-the-badge&logo=amazonaws)](https://aws.amazon.com/)
[![Containers](https://img.shields.io/badge/Containers-Docker%20%7C%20Kubernetes-326CE5?style=for-the-badge&logo=kubernetes)](https://kubernetes.io/)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-Jenkins%20%7C%20Trivy-D24939?style=for-the-badge&logo=jenkins)](https://www.jenkins.io/)
[![Stack](https://img.shields.io/badge/Stack-Spring%20Boot%20%7C%20React%20%7C%20PostgreSQL-10B981?style=for-the-badge)](#tech-stack)

**VaultPulse PG & Building Command** is a full-stack PG hostel and residential building operations platform built on **AWS EKS (`ap-south-1`)**, **Spring Boot**, **React (Vite)**, and **PostgreSQL**, delivered through an automated **Jenkins + Trivy + Docker + Kubernetes** pipeline.

* **Live Production Domain:** `https://premanand.online`
* **Primary Focus:** Zero-spreadsheet PG/Building bed management, owner passkey protection, resident self-service, and DevSecOps cloud deployment.

---

## Visual Overview

![Modern Residential Building Elevation](https://thearchitectsdiary.com/wp-content/uploads/2022/11/JD-Architects-1.jpg)

---

## Problem Statement & Solution

Managing PG accommodations, shared rooms, individual beds, monthly rent collection, electricity meter splits, room-leave requests, visitor passes, and resident complaints across manual registers or chat threads causes missed payments and poor visibility.

**VaultPulse PG & Building Command** solves this with strict role isolation:
* **Protected Owner Vault:** Only the building owner with the valid security passkey (`prem2005`) can unlock the admin command center.
* **Admin-Approved Resident Portal:** Only residents whose email is added by the owner can log in—unauthorized visitors are blocked automatically.
* **Real-Time Telemetry KPIs:** Live counters for Total Beds, Occupied/Booked Beds, Vacant Beds, Collected Rent, Pending Rent, Electricity Meter Units, and Open Tickets.

---

## Detailed Feature Breakdown

### 1. Owner / Building Admin Command Center (`ADMIN`)
* **Dedicated Owner Passkey Gate:** Separate owner login screen requiring the owner security password before issuing an admin session.
* **Interactive Building & Room Map:** Filter by building name, view floor-wise room cards, and click any individual bed card to inspect or edit it immediately.
* **Complete Room & Bed CRUD:**
  * Add new rooms and beds with building, floor, room number, bed code, monthly rent, and optional resident details.
  * Update resident assignment, phone/email, rent amount, electricity meter units (`INR 9/unit` auto-split), occupancy status (`VACANT`, `OCCUPIED`, `LEAVE_REQUESTED`), and rent status (`PAID`, `PENDING`).
  * Delete retired beds or rooms cleanly.
* **Authorized Customer Roster:** Add or revoke resident emails and link them to their room and bed.
* **Building Notice Board:** Publish announcements (water tank cleaning, rent due reminders, maintenance alerts) visible to all residents.
* **Unified Resident Inbox:** View rent payment receipts, room leave requests, visitor gate passes, maintenance complaints, and direct messages—reply and mark tickets `RESOLVED`.
* **Statement Export:** One-click export of building occupancy and rent summary (`vaultpulse-pg-statement.txt`).

### 2. Customer / Resident Self-Service Portal (`CUSTOMER`)
* **Owner-Verified Login:** Sign in using an owner-approved resident email address.
* **Room, Bed & Utility Breakdown:** View assigned building, floor, room, bed code, base monthly rent, electricity meter units, utility share, and live payment status.
* **One-Click Rent + Utility Payment:** Pay total monthly dues directly from the portal, automatically generating a payment receipt in the owner inbox.
* **Room Leave / Vacating Notice:** Submit a vacating request with reason/date, updating bed status to `LEAVE_REQUESTED` and alerting the owner.
* **Visitor Gate Pass Request:** Submit guest name and visit purpose for owner logging.
* **Direct Messaging, Complaints & Feedback:** Send messages or maintenance issues directly to the owner and track admin replies.

---

## System Architecture & CI/CD Pipeline

    Developer (GitHub main)
            |
            v
    Jenkins CI/CD Pipeline
      |-- Stage 1: Maven Build & Unit/Compile Verification (Spring Boot)
      |-- Stage 2: Docker Image Build (Backend & Frontend)
      |-- Stage 3: Trivy Container & Filesystem Security Scan
      |-- Stage 4: Artifact / Image Registry Push
            |
            v
    AWS EKS Cluster (ap-south-1)
      |-- Frontend Deployment (React + Nginx)
      |-- Backend Deployment (Spring Boot REST API)
      |-- PostgreSQL StatefulSet + PersistentVolumeClaim
            |
            v
    AWS Route 53 DNS (premanand.online)

### Pipeline Stages Summary
1. **Infrastructure Provisioning (`VaultPulse-01-Infra-EKS`):** Terraform provisions VPC, subnets, IAM roles, and the AWS EKS cluster.
2. **Build, Quality & Security (`VaultPulse-02-Build-Quality-S3`):** Compiles Java/React code, runs Trivy vulnerability scans, and packages container images.
3. **Continuous Deployment (`VaultPulse-03-CD-Deploy-EKS`):** Applies Kubernetes manifests to roll out zero-downtime updates to EKS.

---

## Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React, Vite, Axios, Custom Glassmorphism CSS, Inline SVG Brand Logo |
| **Backend** | Java 17+, Spring Boot, Spring Web, Spring Data JPA |
| **Database** | PostgreSQL (Persistent Storage on Kubernetes) |
| **Cloud & Networking** | AWS EKS (`ap-south-1`), AWS Route 53 (`premanand.online`), Terraform |
| **DevSecOps & CI/CD** | Jenkins (`.jdp`), Docker, Trivy Vulnerability Scanner, Kubernetes |

---

## REST API Endpoints (`/api/pg`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/pg/auth/owner-login` | Validates owner security passkey and opens Admin session |
| `POST` | `/api/pg/auth/customer-login` | Verifies owner-approved resident email |
| `GET / POST` | `/api/pg/units` | List all rooms/beds or add a new bed |
| `PUT / DELETE` | `/api/pg/units/{id}` | Update or remove a specific room/bed |
| `POST` | `/api/pg/units/{id}/pay-rent` | Mark rent + utility share paid and log receipt |
| `POST` | `/api/pg/units/{id}/leave-request` | Submit room leave notice and notify owner |
| `GET / POST` | `/api/pg/residents` | Manage allowed resident emails |
| `GET / POST` | `/api/pg/announcements` | Publish or fetch building notices |
| `GET / POST` | `/api/pg/messages` | Direct messages, complaints, feedback, and visitor passes |
| `PATCH` | `/api/pg/messages/{id}/resolve` | Owner reply and ticket resolution |
| `GET` | `/api/pg/summary` | Live occupancy, rent, meter, and alert KPIs |

---

## Operations, Monitoring & Cost Hygiene

### Kubernetes Health Verification
    kubectl get pods -A
    kubectl get svc,ingress -A

### Website Uptime & Log Monitoring
* **Uptime Monitoring:** Configure an HTTP monitor (e.g., UptimeRobot or AWS CloudWatch Synthetics) against `https://premanand.online` to detect downtime immediately.
* **Application Logs:** Inspect backend Spring Boot logs via `kubectl logs` for authentication or database events.
* **AWS Cost Optimization:** Scale EKS worker node groups to `0` (`desiredSize=0`) when demos or testing sessions are finished to prevent idle EC2 charges.

---

## Author

**Premanand Dalavi** — Cloud & DevOps Engineer  
GitHub: [https://github.com/premanand-dalvi](https://github.com/premanand-dalvi)
