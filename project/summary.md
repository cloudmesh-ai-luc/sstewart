# Synthetic 911 Emergency Message Analysis System
**Author:** Samaira Stewart
**Supervisor:** Gregor von Laszewski
**Keywords:** AI‑Assisted Emergency Messaging, Cloud Computing, DevOps, FastAPI, React, Docker Compose, MariaDB, Ollama, Llama 3.2:1b, Synthetic Data

## Project Overview
The Synthetic 911 Emergency Message Analysis System is an educational prototype that demonstrates how cloud‑hosted software can receive, store, and analyze synthetic emergency text messages.  Users submit messages through a React front‑end; the backend validates and persists them in MariaDB, then an AI model (hosted via Ollama) provides a suggested priority and incident category.  The system emphasizes human‑in‑the‑loop decision making, with operators reviewing AI recommendations before final priority changes.

## Cloud Computing
The application is containerized and deployed with **Docker Compose** on three environments: a local development machine (Docker Desktop), a Jetstream2 OpenStack virtual machine, and optionally other public clouds (e.g., AWS).  The repository includes detailed deployment guides for each cloud, covering VM provisioning, security‑group configuration, floating IP setup, and persistent Docker volumes for the database and AI model.

## DevOps
Automation is driven by a comprehensive **Makefile** that orchestrates environment configuration, Docker image building, service startup, and test execution (`make test`).  CI is defined in the GitHub Actions workflow (`.github/workflows/publish.yml`) which builds the MkDocs site on each push.  The project includes extensive scripts for setting up the configuration (`scripts/setup_911_env.sh`), creating the initial administrator account, and performing smoke‑test verification of the deployment.

## AI
AI assistance is provided via a locally‑hosted **Ollama** service running the **Llama 3.2:1b** model.  After a message is stored, the FastAPI backend sends the text to Ollama with a system prompt that explains the educational purpose and requests a structured recommendation: suggested priority, category, brief explanation, and confidence score.  The model output is validated with a Pydantic schema before being persisted, and deterministic safeguards raise the priority for high‑risk language.

## Cross‑Domain Integration
The system tightly couples cloud provisioning, DevOps automation, and AI assistance:
* **Cloud:** Jetstream2 (or local Multipass) provides the VM platform where Docker Compose runs the four services (frontend, API, MariaDB, Ollama).
* **DevOps:** Makefile targets, GitHub Actions CI, and Docker health checks ensure reproducible builds and automated testing across environments.
* **AI:** Ollama’s LLM is invoked as part of the backend workflow, with inference budgeting and fallback safeguards that keep the system functional even if the AI service is unavailable.
This integration showcases how a modern cloud‑native stack can incorporate AI‑driven decision support while preserving rigorous operational controls.

## References
- Repository URL: [https://github.com/cloudmesh-ai-luc/sstewart](https://github.com/cloudmesh-ai-luc/sstewart)  
- Report URL: [https://github.com/cloudmesh-ai-luc/sstewart/blob/main/project/project.md](https://github.com/cloudmesh-ai-luc/sstewart/blob/main/project/project.md)  
- Documentation/Manual URL: [https://cloudmesh-ai-luc.github.io/sstewart/](https://cloudmesh-ai-luc.github.io/sstewart/)