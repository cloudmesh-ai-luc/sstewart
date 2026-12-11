# Synthetic 911 Emergency Message Analysis System
## Project Report

**Project Repository:** [cloudmesh-ai-luc/sstewart](https://github.com/cloudmesh-ai-luc/sstewart)  
**Project Type:** Educational Cloud Computing and DevOps Project  
**Deployment Environment:** Jetstream2  
**Application Architecture:** React frontend, FastAPI backend, MariaDB database, and local AI inference through Ollama

---

## 1. Project Summary

The Synthetic 911 Emergency Message Analysis System is an educational application designed to demonstrate how cloud-hosted software can receive, organize, analyze, and manage emergency-style text messages.

The project simulates a text-to-911 workflow in which a user submits a synthetic emergency message through a web interface. The application stores the message, assigns an initial unclassified status, and uses an AI model to generate a suggested priority and incident category. An authorized human operator can then review the message, examine the AI recommendation, and manage its status and priority.

The primary goal was to build a functioning, containerized, cloud-deployed application while exploring modern software engineering practices, including API development, database management, infrastructure deployment, automated testing, and AI integration.

The system supports the following capabilities:

- Submission and storage of synthetic emergency messages.
- Operator authentication and role-based access.
- Message review and status management.
- AI-assisted priority and incident-category recommendations.
- Persistent storage of AI analysis results.
- Audit events documenting system and operator activity.
- Human-controlled priority decisions.
- Containerized deployment using Docker Compose.

**Important scope limitation:** This application is strictly an educational simulation. It is not connected to a public safety answering point (PSAP), does not contact emergency services, and must not be used to process real emergency requests or make operational dispatch decisions.

## 2. System Architecture

The application uses a multi-container architecture. Each major component runs as a separate service, allowing the frontend, backend, database, and AI inference engine to operate independently while communicating over the Docker network.

### Architecture overview

```text
                 User / Operator
                        |
                        v
              React Web Application
                   (Nginx)
                        |
                        v
                FastAPI REST API
                  /          \
                 /            \
                v              v
          MariaDB Database   Ollama AI Service
                                  |
                                  v
                            Llama 3.2:1b
```

### Application workflow

1. A user submits a synthetic emergency message through the React frontend.
2. The frontend sends the request to the FastAPI backend.
3. The backend validates and stores the message in MariaDB.
4. After the message is committed, FastAPI schedules an AI analysis task in the background.
5. The backend sends the message to the locally hosted Ollama service.
6. Llama 3.2:1b analyzes the message and returns a structured recommendation.
7. The backend validates the response and applies deterministic priority safeguards.
8. The recommendation and an associated audit event are stored in MariaDB.
9. An authorized operator can review the recommendation and make the final priority decision.

This architecture separates the user interface, application logic, persistent storage, and AI inference responsibilities.

## 3. Technologies and Their Uses

### 3.1 Python

Python was used as the primary backend programming language.

Its ecosystem provided the libraries and frameworks needed to implement the REST API, database operations, authentication, AI integration, and automated testing.

Python was selected because of its extensive support for web development, cloud automation, and machine learning integrations.

### 3.2 FastAPI

FastAPI provides the application's backend REST API.

It handles incoming requests from the frontend, validates request data, executes application logic, and returns structured responses.

FastAPI was used for:

- Creating REST endpoints for message submission and retrieval.
- Implementing operator authentication and authorization.
- Managing message status and priority updates.
- Integrating database operations.
- Scheduling background AI analysis.
- Providing health and readiness endpoints.

An important implementation detail is the use of FastAPI's `BackgroundTasks` functionality. AI analysis is scheduled after a message has been successfully committed to the database. This separates message submission from the potentially slower AI inference process.

### 3.3 React

React was used to build the frontend user interface.

The frontend provides the interface through which users submit synthetic messages and operators interact with the application.

React components organize the interface into reusable elements, making it easier to maintain and extend the application.

The frontend uses:

- React 19 for the user interface.
- TypeScript for type checking and improved code maintainability.
- Vite for development and production builds.
- Nginx for serving the compiled frontend and forwarding API requests.

### 3.4 MariaDB

MariaDB serves as the application's relational database.

It provides persistent storage for messages, operators, AI recommendations, and audit events.

The primary database entities include:

| Table | Purpose |
|---|---|
| `operators` | Stores operator accounts, password hashes, and authorization roles. |
| `emergency_messages` | Stores submitted messages, their priorities, statuses, and timestamps. |
| `message_events` | Records message creation, review, status changes, and other audit activity. |
| `message_triage_results` | Stores AI-generated recommendations, explanations, confidence values, and model information. |

Database relationships and constraints help maintain data integrity. Indexes support common message filtering and event-history queries.

MariaDB was selected because it provides relational data management, persistence, and compatibility with SQLAlchemy.

### 3.5 SQLAlchemy and Alembic

SQLAlchemy provides the application's object-relational mapping (ORM) functionality.

Instead of writing every database operation as raw SQL, the backend uses Python models to represent database entities and perform database queries.

Alembic manages database schema migrations.

The application runs migrations during container startup using:

```bash
alembic upgrade head
```

This makes database schema changes repeatable and helps keep development and deployment environments consistent.

### 3.6 Docker and Docker Compose

Docker packages the application components into containers, while Docker Compose defines how those containers are built, configured, connected, and started.

The deployment consists of four primary services:

| Service | Responsibility |
|---|---|
| `frontend` | Builds and serves the React application through Nginx. |
| `api` | Runs the FastAPI backend and application logic. |
| `mariadb` | Stores application data persistently. |
| `ollama` | Hosts the local AI inference service. |

Docker Compose provides service dependencies, health checks, environment configuration, networking, and persistent named volumes.

Two named volumes are especially important:

- `mariadb_data` preserves database information.
- `ollama_data` preserves downloaded AI models.

This approach makes the application easier to deploy and reduces differences between development and cloud environments.

### 3.7 Nginx

Nginx serves the compiled React application and acts as a reverse proxy for backend API requests.

The frontend container listens on port 80. Requests to the `/api/` path are forwarded to the FastAPI service over the internal Docker network.

This allows the frontend and backend to communicate through a consistent application origin without requiring the browser to connect directly to the backend container.

### 3.8 Ollama

Ollama provides a locally hosted interface for running the language model.

Rather than relying on a third-party hosted AI API, the application communicates with an Ollama service running in its own Docker container. It was chosen to support a local implementation of Ollama due to the sensitive information or PPI that may be passed in the message submission.

The backend sends requests to Ollama over the internal Docker network using its HTTP API.

The configured model is `llama3.2:1b`.

This approach provided an opportunity to explore local model hosting, inference resource requirements, and communication between containerized services.

### 3.9 Jetstream2

Jetstream2 was used as the cloud infrastructure platform for deployment.

The application was deployed to an Ubuntu virtual machine provisioned through Jetstream2.

The virtual machine hosted Docker and Docker Compose, allowing the complete application stack to run in a cloud environment rather than exclusively on a local development machine.

The deployment demonstrated:

- Cloud virtual machine provisioning.
- SSH-based remote administration.
- Linux server configuration.
- Containerized application deployment.
- Cloud networking and service connectivity.
- Persistent application data using Docker volumes.

The VM was powered off after deployment and testing were completed. The project source code was pushed to GitHub so development and documentation could continue independently of the running cloud instance.

## 4. How Artificial Intelligence Contributed

Artificial intelligence was integrated as an advisory component to assist with analyzing submitted synthetic emergency messages.

The project uses Meta's Llama 3.2:1b model, hosted locally through Ollama.

### 4.1 Message Analysis

When a message is submitted, the backend sends its text to the AI model with a system prompt explaining the application's educational purpose and the expected response format.

The model is asked to return four pieces of information:

1. **Suggested priority:** One of `UNCLASSIFIED`, `LOW`, `MODERATE`, `HIGH`, or `CRITICAL`.
2. **Suggested category:** One of `MEDICAL`, `FIRE`, `CRIME`, `ACCIDENT`, `HAZARD`, `OTHER`, or `UNKNOWN`.
3. **Explanation:** A brief explanation of the recommendation.
4. **Confidence:** A numerical value between 0.0 and 1.0 representing the model's approximate self-assessment.

The response is validated using a Pydantic model before it is accepted by the application.

### 4.2 Background Processing

AI inference can take longer than ordinary database operations. To avoid making message submission depend on the completion of AI analysis, the backend uses FastAPI background tasks.

The message is first saved to MariaDB. The application then schedules a separate task to analyze it.

This design allows the message-submission process to finish without waiting for the model to generate its recommendation.

### 4.3 Deterministic Priority Safeguards

The project also incorporates deterministic safeguards to address certain high-risk terms.

For example, the application checks for the terms `unconscious` and `unresponsive`.

If either indicator appears without the implemented immediate negation patterns, and the model returns `UNCLASSIFIED`, `LOW`, or `MODERATE`, the application raises the suggested priority to at least `HIGH`.

The safeguard does not downgrade a `CRITICAL` recommendation.

This demonstrates an important software engineering principle: AI-generated output should not be treated as inherently reliable. Application-level validation and deterministic rules can provide additional controls around model behavior.

The implemented safeguards are limited pattern-based checks. They are not a comprehensive natural-language understanding system or a clinically validated emergency triage standard.

### 4.4 Auditability and Failure Handling

AI-generated recommendations are stored separately from the actual message priority.

The application records successful analysis using an `AI_TRIAGE_COMPLETED` event. If the AI service is unavailable or returns an invalid response, the application records an `AI_TRIAGE_FAILED` event.

This makes it possible to distinguish between a completed recommendation and an unsuccessful analysis attempt.

The stored recommendation includes the model name, suggested priority, suggested category, explanation, and confidence value.

### 4.5 Human Oversight

One of the most important design decisions was to ensure that AI does not have authority to change the actual message priority.

The AI model generates a recommendation only.

The message's actual priority remains unchanged until an authorized human makes a decision. Priority updates are restricted to users with the `SUPERVISOR` or `ADMIN` role.

This separation demonstrates the principle of human-in-the-loop AI: automated systems can assist with analysis, but consequential decisions remain under human control.

The AI integration therefore contributes to the project through analysis, structured recommendations, and decision support—not autonomous emergency response.

## 5. Testing and Validation

Testing was used to verify that the application behaved as expected and that important authorization and AI safeguards remained in place.

The project included backend tests and deployment acceptance checks.

### 5.1 Automated Testing

The AI triage tests covered scenarios such as:

- Messages containing the term `unconscious`.
- Messages containing the term `unresponsive`.
- Preservation of an existing `CRITICAL` recommendation.
- Messages without the high-risk indicators.
- Negated references to high-risk conditions.

The message-status tests covered status-update behavior, including avoiding duplicate audit events when a message's status does not change.

The automated test suite was executed using `pytest`.

### 5.2 Deployment Acceptance Tests

The deployed application was validated against four primary acceptance criteria:

| Test | Expected behavior | Result |
|---|---|---|
| High-risk language | High-risk indicators produce at least a HIGH recommendation under the implemented safeguard. | Passed |
| Priority separation | AI analysis does not automatically modify the actual message priority. | Passed |
| Audit logging | Successful AI analysis creates an `AI_TRIAGE_COMPLETED` event. | Passed |
| Human authority | Authorized human users retain control over final priority decisions. | Passed |

These tests validated the application's implemented behavior. They do not establish that its recommendations are suitable for real-world emergency response.

## 6. Challenges and Lessons Learned

Several important engineering concepts were explored during development and deployment.

### 6.1 Container Networking

Running the frontend, backend, database, and AI service in separate containers required an understanding of Docker networking.

Services communicate through their Compose service names rather than relying on public IP addresses or localhost.

For example, the backend accesses the AI service through:

```text
http://ollama:11434
```

This reinforced the distinction between communication inside a container network and communication from the host machine.

### 6.2 Cloud Resource Constraints

The Jetstream2 virtual machine had limited computing resources. Running a language model locally introduced additional memory and CPU requirements.

The project used the relatively small Llama 3.2:1b model to make local inference more practical on the available infrastructure.

This demonstrated the trade-offs between model size, hardware requirements, inference speed, and deployment complexity.

### 6.3 Persistent Storage

The use of Docker containers introduced an important distinction between container lifecycles and persistent application data.

Containers can be recreated during application updates, but database records and downloaded AI models need to survive those changes.

Docker named volumes addressed this requirement.

### 6.4 Separating AI Recommendations from Application State

An important architectural lesson was that AI output should not directly control consequential application state.

Storing AI recommendations separately from actual message priorities made it possible to preserve human authority and maintain an auditable history.

### 6.5 Reliability and Failure Handling

The AI service is an external dependency from the backend's perspective, even though both services run on the same virtual machine.

The application therefore needs to account for unavailable services and invalid model responses.

Recording failed analysis attempts makes those situations visible instead of silently treating them as successful recommendations.

## 7. Conclusion

The Synthetic 911 Emergency Message Analysis System demonstrates how modern application development, cloud infrastructure, containerization, relational databases, and locally hosted AI can be combined into a single working application.

The project provided practical experience building a React frontend, developing a FastAPI backend, designing database models, managing migrations, integrating an AI model, implementing authorization controls, and deploying a multi-container application to Jetstream2.

The AI component demonstrated how language models can assist with structured text analysis while remaining subject to validation, deterministic safeguards, audit logging, and human oversight.

Most importantly, the project reinforced that AI integration is not simply a matter of connecting an application to a model. Responsible integration also requires defining what the model is allowed to do, validating its output, handling failures, and preserving appropriate human authority.

Although the application is limited to synthetic educational scenarios, its architecture provides a foundation for further exploration of cloud deployment, AI-assisted workflows, system reliability, and software security.

---

## 8. References

The following resources document the technologies and platforms used in the project.

### Project Source Code

1. Stewart, S. *Synthetic 911 Emergency Message Analysis System — Project Repository.* GitHub.  
   https://github.com/cloudmesh-ai-luc/sstewart

### Backend and API Development

2. FastAPI Documentation.  
   https://fastapi.tiangolo.com/

3. Python Documentation.  
   https://docs.python.org/3/

4. SQLAlchemy Documentation.  
   https://docs.sqlalchemy.org/

5. Alembic Documentation.  
   https://alembic.sqlalchemy.org/

6. Pydantic Documentation.  
   https://docs.pydantic.dev/

7. Uvicorn Documentation.  
   https://www.uvicorn.org/

### Frontend Development

8. React Documentation.  
   https://react.dev/

9. TypeScript Documentation.  
   https://www.typescriptlang.org/docs/

10. Vite Documentation.  
    https://vite.dev/guide/

11. Nginx Documentation.  
    https://nginx.org/en/docs/

### Database and Infrastructure

12. MariaDB Documentation.  
    https://mariadb.com/docs/

13. Docker Documentation.  
    https://docs.docker.com/

14. Docker Compose Documentation.  
    https://docs.docker.com/compose/

15. Jetstream2 Documentation.  
    https://docs.jetstream-cloud.org/

### Artificial Intelligence

16. Ollama Documentation.  
    https://docs.ollama.com/

17. Meta AI. *Llama 3.2 Model Information.*  
    https://www.llama.com/docs/model-cards-and-prompt-formats/llama3_2/

18. Ollama Model Library — Llama 3.2.  
    https://ollama.com/library/llama3.2

---

*This report describes the educational implementation and testing of the project. It does not constitute evidence of operational readiness, clinical validation, or authorization for use in real emergency communications.*
