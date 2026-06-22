# Recommended Architectural Changes

## 1. Direct-to-Storage Uploads (Bypass the Upload Service)

The current plan routes chunked video bytes through the API Gateway and the Upload Service before hitting MinIO. Proxying gigabytes of data through Spring Boot threads is an anti-pattern that will quickly exhaust memory and network bandwidth.

The Fix: Change the React frontend to request a set of pre-signed multipart upload URLs from the Upload Service. The client then streams the chunks directly to MinIO. Once finished, the client calls a POST /api/upload/{id}/complete endpoint on the Upload Service, which verifies the MinIO object, updates Postgres, and writes to the Outbox. This keeps the backend incredibly lightweight.

## 2. Isolate FFmpeg Compute (Use Kubernetes Jobs)

Running FFmpeg via ProcessBuilder inside the same container as the Spring Boot Transcoder service is risky. FFmpeg will ruthlessly consume all available CPU, potentially starving the JVM, triggering garbage collection pauses, and causing Kubernetes to OOMKill the pod.

The Fix: Shift the compute model. Have the Transcoder Spring Boot service act as an orchestrator. When it consumes the Kafka event, it uses the Kubernetes Java Client to spin up a transient Kubernetes Job specifically for running the FFmpeg container. Once the Job finishes, it reports back. This isolates the heavy compute from the web framework and allows K8s to schedule the video processing on nodes with available CPU.

## 3. Leverage Java 21 Virtual Threads

To keep the codebase clean and avoid the massive cognitive overhead of reactive programming (WebFlux/Project Reactor), stick to standard Spring Web MVC but enable Virtual Threads.

The Fix: Add spring.threads.virtual.enabled=true in your application.yml. This allows the API Gateway and Streaming Service to handle thousands of concurrent manifest requests or database queries with a microscopic memory footprint, using standard, readable synchronous code.

## 4. Notification Backplane for Real-Time UI

The blueprint mentions the client subscribing via WebSocket/SSE for upload and transcoding progress. In a distributed setup with an API Gateway, a WebSocket connection is pinned to a specific gateway instance. When the Transcoder finishes and emits a Kafka event, the service handling that event might not be on the same instance holding the user's WebSocket.

The Fix: Introduce a lightweight Pub/Sub backplane (using your existing Redis instance). When a video finishes, publish an event to a Redis channel. All instances of your notification service listen to this channel and push the SSE/WebSocket message down to the client if they hold the active connection.

# Which architectural refinement should we map out the implementation for first: the direct-to-MinIO pre-signed upload flow, or the Kubernetes Job orchestration for FFmpeg?

Both of these architectural refinements solve critical scaling bottlenecks that typically cripple monolithic or poorly designed microservices. Understanding the mechanics behind them is key to building a high-performance system.

Here is the breakdown of how both concepts work under the hood.

### 1. Direct-to-MinIO Pre-Signed Upload Flow

In a standard design, a user uploads a 2GB video file by sending it to your API Gateway, which proxies it to your Spring Boot Upload Service, which finally writes it to MinIO. This is a massive bottleneck: it ties up Tomcat worker threads, spikes JVM memory, and doubles your internal network bandwidth.

**The Refinement:**
We remove the Spring Boot service from the heavy data path entirely.

* **Step 1 (Initialize):** The React frontend sends a lightweight JSON request to the Spring Boot Upload Service asking to upload a specific file.
* **Step 2 (Sign):** The Spring Boot service uses the MinIO SDK to generate a "Pre-Signed URL." This is a cryptographically secured, time-limited link that grants direct `PUT` access to a specific location in the staging bucket. Spring Boot returns this URL to React.
* **Step 3 (Direct Upload):** React takes the Pre-Signed URL and uploads the heavy video bytes *directly* to MinIO, completely bypassing the API Gateway and the Spring Boot backend.
* **Step 4 (Confirm):** Once MinIO finishes receiving the file, React sends a quick "Upload Complete" ping to Spring Boot, which then updates Postgres and fires the Kafka event.

**Why it matters:** Your backend remains incredibly lightweight, handling only metadata. You can support thousands of concurrent uploads without needing to scale up your Spring Boot pods.

### 2. Kubernetes Job Orchestration for FFmpeg

In a naive implementation, the Spring Boot Transcoder service listens to Kafka, downloads the video, and runs FFmpeg locally using Java's `ProcessBuilder`. FFmpeg is extremely CPU and memory-intensive. If multiple videos hit the queue, FFmpeg processes will spike the container's resource usage, leading Kubernetes to OOMKill (Out Of Memory Kill) the entire pod, taking down your Spring Boot application and disrupting your Kafka consumers.

**The Refinement:**
We use the "Control Plane / Data Plane" pattern. The Spring Boot service never touches the video bytes.

* **Step 1 (Consume):** The Spring Boot Transcoder service consumes the `video.uploaded` event from Kafka.
* **Step 2 (Orchestrate):** Instead of running FFmpeg, Spring Boot uses the Kubernetes Java Client to dynamically generate and deploy a **Kubernetes `Job**` manifest to the cluster.
* **Step 3 (Isolate):** Kubernetes spins up a brand new, isolated pod dedicated entirely to running an FFmpeg container. This pod downloads the video, transcodes it, and uploads the HLS segments to MinIO.
* **Step 4 (Complete):** Once the Job finishes successfully, it terminates. Spring Boot detects the Job completion, updates Postgres, and emits the `video.transcoded` Kafka event.

**Why it matters:** Perfect resource isolation. Your Spring Boot service remains highly available and responsive. Furthermore, you can configure Kubernetes to schedule these heavy FFmpeg Jobs on specific, high-CPU nodes in your cluster, leaving your core APIs unaffected by the compute load.

---

### Interactive Architecture Comparison

Use this visualizer to step through the exact data flows and see how the refinements decouple the system compared to standard approaches.

---

Both of these are excellent patterns to implement. Starting with the **Direct-to-MinIO Upload Flow** is usually best, as it establishes the foundational ingress path for your data before you tackle the complexities of Kubernetes orchestration.

When we map out the implementation for the one you choose, we will ensure the Java code is kept exceptionally clean, compact, and free of unnecessary verbose logic to maintain maximum efficiency.

Which workflow would you like to build the implementation prompts for first?