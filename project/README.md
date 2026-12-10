# Synthetic 911 Emergency Message Analysis System

## Deployment Guide

This README explains how to deploy the Synthetic 911 Emergency Message Analysis System locally and on Jetstream2.

The application uses Docker Compose to run four services:

- **Frontend:** React, TypeScript, Vite, and Nginx.
- **Backend:** Python and FastAPI.
- **Database:** MariaDB.
- **AI Service:** Ollama running Llama 3.2:1b.

The same Compose configuration is used in both environments. The primary differences are the machine hosting Docker, the environment configuration, and the network settings.

> **Important:** This is an educational simulation that uses synthetic emergency messages. It is not connected to a PSAP, does not contact emergency services, and must not be used for real emergency communications or operational dispatch decisions.

---

# Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Repository Structure](#2-repository-structure)
3. [Environment Configuration](#3-environment-configuration)
4. [Local Deployment](#4-local-deployment)
5. [Jetstream2 Deployment](#5-jetstream2-deployment)
6. [Creating the Administrator Account](#6-creating-the-administrator-account)
7. [Verifying the Deployment](#7-verifying-the-deployment)
8. [Managing the Application](#8-managing-the-application)
9. [Troubleshooting](#9-troubleshooting)
10. [Data Persistence and Security](#10-data-persistence-and-security)
11. [References](#11-references)

---

# 1. Prerequisites

## 1.1 Local Deployment

The following software is required:

| Software | Purpose |
|---|---|
| Git | Clone the project repository. |
| Docker Desktop | Run Docker containers locally. |
| Docker Compose | Manage the multi-container application. |
| Terminal | Execute deployment and management commands. |

Docker Desktop includes Docker Compose on macOS and Windows.

Verify the installation:

```bash
docker --version
docker compose version
git --version
```

## 1.2 Jetstream2 Deployment

The following resources are required:

- An active Jetstream2 allocation.
- Access to the Jetstream2 Exosphere dashboard or OpenStack CLI.
- An Ubuntu 24.04 virtual machine.
- An SSH key pair configured for the instance.
- A floating IP address assigned to the instance.
- A security group allowing SSH and HTTP traffic.
- Sufficient VM memory and CPU resources to run MariaDB, Ollama, FastAPI, and the React frontend.

The project was deployed using a Jetstream2 virtual machine with approximately 2 vCPUs and 6 GB of available memory.

The AI model runs on CPU in this configuration. Model inference performance depends on the available VM resources.

---

# 2. Repository Structure

Clone the repository before beginning deployment.

The following files and directories are important to the deployment process:

```text
sstewart/
│
├── Dockerfile
├── compose.yaml
├── entrypoint.sh
├── requirements.txt
├── alembic.ini
│
├── alembic/
│   └── versions/
│
├── scripts/
│   └── setup_911_env.sh
│
├── src/
│   ├── backend/
│   │   └── app/
│   │       ├── api/
│   │       ├── services/
│   │       ├── models.py
│   │       ├── database.py
│   │       └── create_admin.py
│   │
│   └── frontend/
│       ├── Dockerfile
│       ├── nginx.conf
│       ├── package.json
│       └── src/
│
└── tests/
```

### Important configuration files

| File | Responsibility |
|---|---|
| `compose.yaml` | Defines all four application services, networking, health checks, and persistent volumes. |
| `Dockerfile` | Builds the Python/FastAPI backend image. |
| `src/frontend/Dockerfile` | Builds the React frontend and packages it with Nginx. |
| `src/frontend/nginx.conf` | Serves the frontend and proxies API requests to FastAPI. |
| `entrypoint.sh` | Waits for MariaDB, applies database migrations, and starts FastAPI. |
| `alembic.ini` | Configures database migrations. |
| `scripts/setup_911_env.sh` | Creates a starter configuration file. |
| `src/backend/app/create_admin.py` | Creates the initial administrator account. |

---

# 3. Environment Configuration

The application requires environment variables for database access, authentication, and deployment configuration.

Sensitive values should never be committed to GitHub.

The application uses the following configuration file location:

```text
~/.config/911/env
```

This location is used on both local and Jetstream deployments.

## 3.1 Create the Configuration Directory

Run:

```bash
mkdir -p ~/.config/911
chmod 700 ~/.config/911
```

You can also use the included setup script:

```bash
bash scripts/setup_911_env.sh
```

The script creates the initial configuration file if one does not already exist.

## 3.2 Configure Environment Variables

Open the configuration file:

```bash
nano ~/.config/911/env
```

Add the following configuration:

```dotenv
# MariaDB Configuration
MARIADB_HOST=mariadb
MARIADB_PORT=3306
MARIADB_DATABASE=911_analysis
MARIADB_USER=analysis_user
MARIADB_PASSWORD=CHANGE_ME_DATABASE_PASSWORD
MARIADB_ROOT_PASSWORD=CHANGE_ME_ROOT_PASSWORD

# Authentication Configuration
JWT_SECRET_KEY=CHANGE_ME_TO_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30

# Frontend Configuration
APP_PORT=8080
```

For a Jetstream deployment, change:

```dotenv
APP_PORT=80
```

The local deployment uses port 8080 by default in this guide to avoid conflicts with other services using port 80.

Generate a secure JWT secret with:

```bash
openssl rand -hex 32
```

Replace the placeholder JWT secret with the generated value.

Use separate, strong passwords for the MariaDB application user and root user.

Save the file and restrict its permissions:

```bash
chmod 600 ~/.config/911/env
```

**Important:** Do not commit this file, share its contents publicly, or place credentials directly in `compose.yaml`.

## 3.3 Validate the Configuration

Before starting the application, verify that Docker Compose can read the environment file:

```bash
docker compose --env-file ~/.config/911/env config --quiet
```

If the command completes without an error, Compose was able to parse the configuration.

---

# 4. Local Deployment

This section describes how to deploy the complete application on a local machine.

The examples use macOS, but the same Docker Compose workflow applies to other operating systems with Docker installed.

## Step 1: Clone the Repository

```bash
git clone https://github.com/cloudmesh-ai-luc/sstewart.git
```

Navigate into the project:

```bash
cd sstewart
```

## Step 2: Configure Environment Variables

Create the configuration directory and file:

```bash
mkdir -p ~/.config/911
chmod 700 ~/.config/911
nano ~/.config/911/env
```

Follow the instructions in [Section 3](#3-environment-configuration).

For local deployment, set:

```dotenv
APP_PORT=8080
```

## Step 3: Start MariaDB and Ollama

Start the database and AI services first:

```bash
docker compose --env-file ~/.config/911/env up -d mariadb ollama
```

Check the service status:

```bash
docker compose --env-file ~/.config/911/env ps
```

Wait until MariaDB and Ollama report healthy status.

## Step 4: Download the AI Model

Download the configured Llama model into the Ollama container:

```bash
docker compose --env-file ~/.config/911/env exec ollama \
  ollama pull llama3.2:1b
```

This may take several minutes depending on network speed.

The model is stored in the persistent `ollama_data` volume, so it does not need to be downloaded again every time the containers restart.

Verify that the model is available:

```bash
docker compose --env-file ~/.config/911/env exec ollama \
  ollama list
```

You should see `llama3.2:1b` in the model list.

## Step 5: Build and Start the Application

Build the backend and frontend images and start the remaining services:

```bash
docker compose --env-file ~/.config/911/env up -d --build
```

This command:

1. Builds the FastAPI backend image.
2. Builds the React frontend.
3. Starts the application services.
4. Waits for required service health checks.
5. Runs database migrations through the backend entrypoint.
6. Starts the application.

Check the containers:

```bash
docker compose --env-file ~/.config/911/env ps
```

All four services should eventually report healthy or running status.

## Step 6: Access the Application

Open a browser and navigate to:

```text
http://localhost:8080
```

The application also provides an operator interface at:

```text
http://localhost:8080/operator
```

The frontend communicates with the backend through the Nginx reverse proxy.

---

# 5. Jetstream2 Deployment

This section describes how to deploy the application to a cloud virtual machine using Jetstream2.

The deployment uses the same Docker Compose configuration as the local environment.

## Step 1: Create or Start a Jetstream2 Virtual Machine

Sign in to the Jetstream2 Exosphere dashboard:

https://jetstream2.exosphere.app/

Create a new Ubuntu 24.04 virtual machine or power on an existing instance.

Recommended resources for this project:

| Resource | Recommended Configuration |
|---|---|
| Operating System | Ubuntu 24.04 |
| CPU | 2 vCPUs |
| Memory | Approximately 6–8 GB |
| Storage | Sufficient space for containers, database files, and AI model downloads |
| Network | Public floating IP |
| Access | SSH key authentication |

The project was previously deployed using the instance:

```text
sstewart-week4-chameleon-vm
```

If reusing an existing VM, verify that it is powered on and has a reachable floating IP.

## Step 2: Configure the Security Group

The instance must allow the following inbound traffic:

| Port | Protocol | Purpose |
|---|---|---|
| 22 | TCP | SSH administration |
| 80 | TCP | Access to the web application |

Do not expose MariaDB port 3306 or Ollama port 11434 publicly.

The database and AI service communicate with the backend through the private Docker network.

## Step 3: Connect Through SSH

From your local terminal, connect using the VM's floating IP address:

```bash
ssh ubuntu@YOUR_JETSTREAM_FLOATING_IP
```

Replace `YOUR_JETSTREAM_FLOATING_IP` with the public IP address assigned to your instance.

If a custom SSH key is required:

```bash
ssh -i ~/.ssh/YOUR_PRIVATE_KEY ubuntu@YOUR_JETSTREAM_FLOATING_IP
```

## Step 4: Install Docker and Git

Update the Ubuntu package index:

```bash
sudo apt update
```

Install Docker, the Docker Compose plugin, and Git:

```bash
sudo apt install -y docker.io docker-compose-v2 git
```

Enable Docker:

```bash
sudo systemctl enable --now docker
```

Verify the installation:

```bash
sudo docker --version
sudo docker compose version
git --version
```

The commands below use `sudo docker` so they work without changing Docker group membership.

## Step 5: Clone the Repository

Clone the project onto the virtual machine:

```bash
git clone https://github.com/cloudmesh-ai-luc/sstewart.git
```

Navigate into the project:

```bash
cd sstewart
```

## Step 6: Configure Environment Variables

Create the configuration directory:

```bash
mkdir -p ~/.config/911
chmod 700 ~/.config/911
```

Create the configuration file:

```bash
nano ~/.config/911/env
```

Use the configuration from [Section 3](#3-environment-configuration), with the following Jetstream-specific setting:

```dotenv
APP_PORT=80
```

Generate a unique JWT secret:

```bash
openssl rand -hex 32
```

Use strong, unique database passwords and save the file.

Restrict access:

```bash
chmod 600 ~/.config/911/env
```

## Step 7: Start MariaDB and Ollama

Start the database and AI services:

```bash
sudo docker compose --env-file ~/.config/911/env up -d mariadb ollama
```

Check their status:

```bash
sudo docker compose --env-file ~/.config/911/env ps
```

Wait for the services to become healthy.

## Step 8: Download the AI Model

Download Llama 3.2:1b:

```bash
sudo docker compose --env-file ~/.config/911/env exec ollama \
  ollama pull llama3.2:1b
```

Verify the downloaded model:

```bash
sudo docker compose --env-file ~/.config/911/env exec ollama \
  ollama list
```

The initial download requires an internet connection and sufficient disk space.

## Step 9: Build and Deploy the Application

Build and start the complete application:

```bash
sudo docker compose --env-file ~/.config/911/env up -d --build
```

Check the service status:

```bash
sudo docker compose --env-file ~/.config/911/env ps
```

View the startup logs:

```bash
sudo docker compose --env-file ~/.config/911/env logs -f
```

Press `Ctrl+C` to stop following the logs. The containers will continue running.

## Step 10: Access the Deployed Application

Open a browser and navigate to:

```text
http://YOUR_JETSTREAM_FLOATING_IP
```

The operator interface is available at:

```text
http://YOUR_JETSTREAM_FLOATING_IP/operator
```

Replace the placeholder with the floating IP address assigned to the VM.

---

# 6. Creating the Administrator Account

A new deployment requires an administrator account before operators can authenticate.

The repository includes a script for creating the initial administrator.

Run the following command from the repository root.

### Local

```bash
docker compose --env-file ~/.config/911/env exec api \
  python -m app.create_admin
```

### Jetstream2

```bash
sudo docker compose --env-file ~/.config/911/env exec api \
  python -m app.create_admin
```

The script prompts for:

- Administrator email.
- Administrator password.
- Password confirmation.

The password is entered interactively rather than being included in the command.

The script hashes the password before storing it in MariaDB and creates the account with the `ADMIN` role.

After successful creation, use the administrator credentials to sign in through the operator interface.

---

# 7. Verifying the Deployment

After deployment, verify that the application services are running correctly.

## 7.1 Check Container Status

Local:

```bash
docker compose --env-file ~/.config/911/env ps
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env ps
```

Verify that all four services are running and that the health checks are successful.

## 7.2 Check the API Health Endpoint

The backend exposes a health endpoint at `/health`.

Because the API port is not published directly to the host, test it from inside the API container.

Local:

```bash
docker compose --env-file ~/.config/911/env exec api \
  python -c "import urllib.request; print(urllib.request.urlopen('http://localhost:8000/health', timeout=10).read().decode())"
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env exec api \
  python -c "import urllib.request; print(urllib.request.urlopen('http://localhost:8000/health', timeout=10).read().decode())"
```

Expected response:

```json
{"status":"ok"}
```

The frontend also exposes the proxied health endpoint:

```text
http://localhost:8080/api/health
```

For Jetstream, use:

```text
http://YOUR_JETSTREAM_FLOATING_IP/api/health
```

## 7.3 Verify the Database

Check the MariaDB container logs:

Local:

```bash
docker compose --env-file ~/.config/911/env logs mariadb
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env logs mariadb
```

The backend entrypoint automatically applies database migrations before starting FastAPI.

## 7.4 Verify the AI Service

Check that Ollama is running and the model is available:

Local:

```bash
docker compose --env-file ~/.config/911/env exec ollama ollama list
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env exec ollama ollama list
```

## 7.5 Functional Acceptance Tests

After verifying the infrastructure, test the application itself.

Recommended acceptance checks:

1. Submit a synthetic emergency message through the public interface.
2. Confirm that the message appears in the operator dashboard.
3. Confirm that AI analysis produces a suggested category and priority.
4. Confirm that the AI recommendation is recorded in the message's audit history.
5. Confirm that the actual priority remains unchanged until an authorized human updates it.
6. Confirm that role-based authorization is enforced.

These checks validate application behavior, not real-world emergency response suitability.

---

# 8. Managing the Application

Docker Compose provides a consistent way to manage the application after deployment.

The following commands assume that you are in the repository root.

## 8.1 View Running Services

Local:

```bash
docker compose --env-file ~/.config/911/env ps
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env ps
```

## 8.2 View Logs

View all services:

```bash
docker compose --env-file ~/.config/911/env logs -f
```

View a specific service:

```bash
docker compose --env-file ~/.config/911/env logs -f api
```

Other available services:

```text
frontend
mariadb
ollama
```

On Jetstream, prefix the commands with `sudo`.

## 8.3 Restart the Application

Local:

```bash
docker compose --env-file ~/.config/911/env restart
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env restart
```

## 8.4 Rebuild After Code Changes

Local:

```bash
docker compose --env-file ~/.config/911/env up -d --build
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env up -d --build
```

This rebuilds the application images when source code or Docker build configuration changes.

## 8.5 Stop the Application

Local:

```bash
docker compose --env-file ~/.config/911/env down
```

Jetstream:

```bash
sudo docker compose --env-file ~/.config/911/env down
```

This stops and removes the containers and Compose network while preserving the named database and Ollama volumes.

**Do not add `-v` unless you intentionally want to delete the persistent data.**

## 8.6 Restart After a Jetstream VM Shutdown

If the Jetstream VM was powered off but not deleted:

1. Power the instance back on through the Jetstream dashboard.
2. Reconnect using SSH.
3. Navigate to the project directory.
4. Start the Compose stack.

```bash
cd ~/sstewart

sudo docker compose --env-file ~/.config/911/env up -d
```

If the application images or source code have changed, use:

```bash
sudo docker compose --env-file ~/.config/911/env up -d --build
```

The named volumes preserve the database and Ollama model between ordinary container shutdowns and VM power cycles, provided the underlying storage remains attached and intact.

---

# 9. Troubleshooting

## 9.1 Docker Compose Cannot Find the Environment File

Example:

```text
env file ... not found
```

Verify that the file exists:

```bash
ls -l ~/.config/911/env
```

If it does not exist, create it using the instructions in Section 3.

## 9.2 Missing Environment Variables

Example:

```text
Database name required
JWT secret required
```

Check that the environment file contains all required variables.

Validate Compose configuration:

```bash
docker compose --env-file ~/.config/911/env config --quiet
```

Remember to include a JWT secret of at least 32 characters.

## 9.3 MariaDB Is Not Healthy

Inspect the database logs:

```bash
docker compose --env-file ~/.config/911/env logs mariadb
```

Check the following:

- Database credentials are configured correctly.
- Docker has sufficient available memory and storage.
- MariaDB has completed its initialization.
- The persistent database volume is available.

Do not delete the database volume as a routine troubleshooting step.

## 9.4 Ollama Is Running but the Model Is Missing

Check available models:

```bash
docker compose --env-file ~/.config/911/env exec ollama ollama list
```

Download the required model:

```bash
docker compose --env-file ~/.config/911/env exec ollama \
  ollama pull llama3.2:1b
```

## 9.5 The Frontend Cannot Reach the Backend

Check the API container:

```bash
docker compose --env-file ~/.config/911/env logs api
```

Check the Nginx container:

```bash
docker compose --env-file ~/.config/911/env logs frontend
```

Verify that the API health endpoint responds from inside the API container.

Also confirm that the frontend is using the configured Nginx reverse proxy rather than trying to reach the backend through `localhost`.

## 9.6 The Application Is Not Accessible on Jetstream

Verify the instance's floating IP and security group.

Confirm that:

- The VM is powered on.
- Docker is running.
- The frontend container is running.
- TCP port 80 is allowed inbound.
- `APP_PORT=80` is configured in the environment file.

You can inspect the application containers with:

```bash
sudo docker compose --env-file ~/.config/911/env ps
```

## 9.7 The API Health Check Fails from the Host

The backend does not publish port 8000 to the host in the current Compose configuration.

This is intentional.

Use the internal container health check:

```bash
docker compose --env-file ~/.config/911/env exec api \
  python -c "import urllib.request; print(urllib.request.urlopen('http://localhost:8000/health').read().decode())"
```

Or use the frontend's proxied endpoint:

```text
http://localhost:8080/api/health
```

---

# 10. Data Persistence and Security

## 10.1 Persistent Docker Volumes

The application defines two named Docker volumes:

| Volume | Purpose |
|---|---|
| `mariadb_data` | Stores MariaDB database files. |
| `ollama_data` | Stores downloaded Ollama models. |

These volumes allow application containers to be recreated without automatically deleting their persistent data.

List Docker volumes:

```bash
docker volume ls
```

Inspect a volume:

```bash
docker volume inspect sstewart_mariadb_data
```

The actual Compose-generated volume name may include a project prefix based on the directory or Compose project name.

## 10.2 Environment File Protection

The environment file contains database credentials and the JWT signing secret.

It should:

- Remain outside the Git repository.
- Have restrictive file permissions.
- Use strong, unique passwords.
- Never be included in screenshots or public logs.
- Be backed up securely if the deployment needs to be recreated.

## 10.3 Network Security

Only the frontend's HTTP port is published to the host.

MariaDB and Ollama are not exposed as public services. The backend communicates with them through Docker's internal network.

For a production deployment, additional protections would be required, including HTTPS, hardened authentication, secrets management, monitoring, backups, and a formal security review.

## 10.4 Backups

Persistent Docker volumes are not a substitute for backups.

Database backups should be performed regularly and stored somewhere separate from the VM.

For example, a database dump can be created from the MariaDB container using:

```bash
docker compose --env-file ~/.config/911/env exec mariadb \
  mariadb-dump -u analysis_user -p 911_analysis > backup.sql
```

The command prompts for the database user's password.

Store backups securely and test restoration procedures before relying on them.

---

# 11. References

### Project Repository

- [Synthetic 911 Emergency Message Analysis System](https://github.com/cloudmesh-ai-luc/sstewart)

### Docker and Containerization

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Docker Compose CLI Reference](https://docs.docker.com/reference/cli/docker/compose/)

### Jetstream2

- [Jetstream2 Documentation](https://docs.jetstream-cloud.org/)
- [Launching and Accessing a Virtual Machine](https://docs.jetstream-cloud.org/ui/cli/launch/)
- [Jetstream2 Getting Started Guide](https://docs.jetstream-cloud.org/getting-started/overview/)

### Application Technologies

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [MariaDB Documentation](https://mariadb.com/docs/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [Nginx Documentation](https://nginx.org/en/docs/)

### AI Technologies

- [Ollama Documentation](https://docs.ollama.com/)
- [Llama 3.2 Model Information](https://www.llama.com/docs/model-cards-and-prompt-formats/llama3_2/)
- [Ollama Llama 3.2 Model Library](https://ollama.com/library/llama3.2)

---

## Deployment Summary

| Deployment Step | Local | Jetstream2 |
|---|---|---|
| Install Docker | Docker Desktop | Docker Engine on Ubuntu |
| Obtain source code | Git clone | Git clone over SSH |
| Configure environment | `~/.config/911/env` | `~/.config/911/env` |
| Start database and AI | Docker Compose | Docker Compose |
| Download AI model | Ollama container | Ollama container |
| Build application | Docker Compose | Docker Compose |
| Create administrator | Docker Compose exec | Docker Compose exec |
| Access application | `localhost:8080` | VM floating IP |
| Stop application | `docker compose down` | `docker compose down` |

**The key deployment principle is that both environments use the same application images, Compose configuration, and service architecture. Only the infrastructure and environment-specific settings change.**

