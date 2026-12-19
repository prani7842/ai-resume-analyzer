"""Curated technical and soft skill taxonomy and boundary-aware skill extraction."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class SkillSpec:
    name: str
    aliases: tuple[str, ...]
    category: str
    kind: str  # "technical" or "soft"
    why_it_matters: str
    learning_direction: str


SKILL_CATALOG: tuple[SkillSpec, ...] = (
    # Programming Languages
    SkillSpec(
        "Python", ("python", "python3", "py"), "Programming Languages", "technical",
        "Python is widely used for backend APIs, automation, data analysis, and machine learning pipelines.",
        "Build small end-to-end scripts and APIs covering data structures, testing, and virtual environments.",
    ),
    SkillSpec(
        "JavaScript", ("javascript", "es6", "ecmascript", "vanilla js"), "Programming Languages", "technical",
        "JavaScript powers interactive web frontends and full-stack Node.js services.",
        "Strengthen asynchronous patterns, closures, modules, and browser DOM fundamentals.",
    ),
    SkillSpec(
        "TypeScript", ("typescript", "ts"), "Programming Languages", "technical",
        "TypeScript adds static types to reduce runtime defects in large web codebases.",
        "Convert a small JavaScript project to strict TypeScript with interfaces and generics.",
    ),
    SkillSpec(
        "Java", ("java", "core java", "java 17", "java 21", "jdk"), "Programming Languages", "technical",
        "Java supports enterprise backend services and high-reliability distributed APIs.",
        "Review OOP, collections, concurrency, and build a REST API with Spring Boot.",
    ),
    SkillSpec(
        "C++", ("c++", "cpp"), "Programming Languages", "technical",
        "C++ enables high-performance systems, robotics, gaming, and compute-heavy tooling.",
        "Practice STL containers, RAII, memory management, and algorithmic profiling.",
    ),
    SkillSpec(
        "C#", ("c#", "csharp", ".net", "dotnet"), "Programming Languages", "technical",
        "C# and .NET underpin enterprise web applications and cloud microservices.",
        "Build a typed ASP.NET Core Web API with Entity Framework and unit tests.",
    ),
    SkillSpec(
        "SQL", ("sql", "structured query language", "t-sql", "pl/sql"), "Programming Languages", "technical",
        "SQL is essential for querying, transforming, and verifying relational business data.",
        "Practice joins, CTEs, window functions, indexing, and query plans.",
    ),
    SkillSpec(
        "Go", ("golang", "go language"), "Programming Languages", "technical",
        "Go is popular for fast, concurrent cloud-native services and CLI tooling.",
        "Implement a concurrent HTTP service using goroutines, channels, and contexts.",
    ),
    SkillSpec(
        "R", ("r programming", "rstudio", "tidyverse", "ggplot2"), "Programming Languages", "technical",
        "R supports statistical analysis, experimentation, and publication-ready charts.",
        "Practice data manipulation with dplyr and visualizations with ggplot2.",
    ),
    SkillSpec(
        "HTML/CSS", ("html", "html5", "css", "css3", "sass", "scss"), "Programming Languages", "technical",
        "Semantic HTML and modern CSS drive accessibility and responsive layouts.",
        "Focus on Flexbox, CSS Grid, responsive breakpoints, and WCAG contrast.",
    ),
    # Frameworks & Libraries
    SkillSpec(
        "React", ("react", "react.js", "reactjs"), "Frameworks & Libraries", "technical",
        "React is a leading library for building modular, responsive web interfaces.",
        "Practice hooks, component composition, state architecture, and accessibility.",
    ),
    SkillSpec(
        "Next.js", ("next.js", "nextjs"), "Frameworks & Libraries", "technical",
        "Next.js extends React with routing, server rendering, and API handling.",
        "Build an app comparing server rendering, static generation, and data caching.",
    ),
    SkillSpec(
        "Node.js", ("node.js", "nodejs", "node js"), "Frameworks & Libraries", "technical",
        "Node.js powers fast API backends and shared TypeScript full-stack tooling.",
        "Study the event loop, streams, error middleware, and REST API design.",
    ),
    SkillSpec(
        "Django", ("django", "django rest framework", "drf"), "Frameworks & Libraries", "technical",
        "Django speeds up secure, database-backed Python web platforms.",
        "Build a REST API using Django ORM, serializers, migrations, and permissions.",
    ),
    SkillSpec(
        "Flask", ("flask",), "Frameworks & Libraries", "technical",
        "Flask is a lightweight Python framework popular for microservices and model APIs.",
        "Wrap a Python pipeline in a blueprint-structured Flask API with validation.",
    ),
    SkillSpec(
        "FastAPI", ("fastapi", "fast api"), "Frameworks & Libraries", "technical",
        "FastAPI delivers fast, type-validated Python APIs well suited for ML backends.",
        "Create async endpoints with Pydantic schemas, dependency injection, and pytest.",
    ),
    SkillSpec(
        "Streamlit", ("streamlit",), "Frameworks & Libraries", "technical",
        "Streamlit turns Python scripts and ML models into interactive web apps quickly.",
        "Build a clean app managing session state, uploads, and interactive Plotly charts.",
    ),
    SkillSpec(
        "REST APIs", ("rest api", "rest apis", "restful", "openapi", "swagger"), "Frameworks & Libraries", "technical",
        "REST APIs connect web frontends, mobile clients, and distributed backend services.",
        "Practice HTTP semantics, pagination, input validation, and OpenAPI docs.",
    ),
    SkillSpec(
        "GraphQL", ("graphql", "apollo"), "Frameworks & Libraries", "technical",
        "GraphQL allows clients to query exact data shapes without over-fetching.",
        "Implement a typed schema with queries, mutations, and batch loaders.",
    ),
    # Data & Machine Learning
    SkillSpec(
        "Machine Learning", ("machine learning", "supervised learning", "unsupervised learning"), "Data & Machine Learning", "technical",
        "Machine learning powers classification, ranking, forecasting, and automation.",
        "Build end-to-end pipelines covering baselines, validation splits, and error analysis.",
    ),
    SkillSpec(
        "Deep Learning", ("deep learning", "neural networks", "cnn", "rnn", "transformers"), "Data & Machine Learning", "technical",
        "Deep learning drives modern NLP, vision, speech, and multimodal systems.",
        "Train compact models while practicing regularization and evaluation diagnostics.",
    ),
    SkillSpec(
        "NLP", ("nlp", "natural language processing", "text mining", "text classification", "ner"), "Data & Machine Learning", "technical",
        "NLP enables document parsing, keyword extraction, search, and text analytics.",
        "Implement tokenization, TF-IDF, cosine similarity, and embedding-based search.",
    ),
    SkillSpec(
        "TF-IDF", ("tf-idf", "tfidf", "term frequency"), "Data & Machine Learning", "technical",
        "TF-IDF provides transparent, interpretable weighting for text relevance.",
        "Tune n-grams, stopwords, and sublinear TF scaling with Scikit-learn.",
    ),
    SkillSpec(
        "Scikit-learn", ("scikit-learn", "sklearn", "scikit learn"), "Data & Machine Learning", "technical",
        "Scikit-learn is the standard library for classical ML models and pipelines.",
        "Use Pipeline, ColumnTransformer, cross-validation, and precision/recall reports.",
    ),
    SkillSpec(
        "Pandas", ("pandas",), "Data & Machine Learning", "technical",
        "Pandas enables fast tabular cleaning, joins, aggregation, and exploratory analysis.",
        "Practice vectorized transforms, groupby summaries, and missing-value handling.",
    ),
    SkillSpec(
        "NumPy", ("numpy",), "Data & Machine Learning", "technical",
        "NumPy underpins fast numerical arrays and vector math in Python.",
        "Master broadcasting, slicing, linear algebra helpers, and vectorized code.",
    ),
    SkillSpec(
        "PyTorch", ("pytorch", "torch"), "Data & Machine Learning", "technical",
        "PyTorch is widely used for training and deploying custom neural networks.",
        "Write clean training loops with DataLoader, checkpointing, and evaluation.",
    ),
    SkillSpec(
        "TensorFlow", ("tensorflow", "keras"), "Data & Machine Learning", "technical",
        "TensorFlow and Keras support scalable training and production serving.",
        "Train a classifier using Keras callbacks, metrics logging, and export.",
    ),
    SkillSpec(
        "LLMs & Generative AI", ("llm", "llms", "large language models", "generative ai", "genai", "rag", "langchain"), "Data & Machine Learning", "technical",
        "LLM and retrieval workflows power modern document assistants and automation.",
        "Study grounded retrieval (RAG), structured outputs, and evaluation harnesses.",
    ),
    SkillSpec(
        "Data Visualization", ("data visualization", "plotly", "matplotlib", "seaborn", "tableau", "power bi"), "Data & Machine Learning", "technical",
        "Clear charts communicate insights and model performance to stakeholders.",
        "Design legible visuals choosing appropriate scales, colors, and annotations.",
    ),
    SkillSpec(
        "Statistics", ("statistics", "statistical analysis", "a/b testing", "hypothesis testing", "regression"), "Data & Machine Learning", "technical",
        "Statistical rigor prevents flawed conclusions from experiments and metrics.",
        "Review confidence intervals, sample sizing, A/B testing, and regression diagnostics.",
    ),
    SkillSpec(
        "ETL / Data Pipelines", ("etl", "elt", "data pipeline", "data pipelines", "airflow", "dbt", "spark", "pyspark", "kafka"), "Data & Machine Learning", "technical",
        "Reliable pipelines keep analytics and ML features accurate and timely.",
        "Build idempotent ingestion jobs with data quality checks and scheduling.",
    ),
    # Cloud & DevOps
    SkillSpec(
        "AWS", ("aws", "amazon web services", "ec2", "s3", "lambda", "rds", "sagemaker"), "Cloud & DevOps", "technical",
        "AWS hosts scalable applications, storage, serverless jobs, and ML workloads.",
        "Deploy a sample service using least-privilege IAM, S3, and managed compute.",
    ),
    SkillSpec(
        "Google Cloud (GCP)", ("gcp", "google cloud", "bigquery", "cloud run", "vertex ai"), "Cloud & DevOps", "technical",
        "GCP excels at containerized apps, BigQuery analytics, and AI infrastructure.",
        "Deploy a container to Cloud Run and practice IAM and logging basics.",
    ),
    SkillSpec(
        "Azure", ("azure", "microsoft azure", "azure devops"), "Cloud & DevOps", "technical",
        "Azure is widely used across enterprises for web, identity, and data systems.",
        "Explore App Service, Storage, Key Vault, and RBAC fundamentals.",
    ),
    SkillSpec(
        "Docker", ("docker", "containerization", "containers", "dockerfile"), "Cloud & DevOps", "technical",
        "Docker packages code and dependencies consistently across environments.",
        "Write slim multi-stage Dockerfiles and test local stacks with Docker Compose.",
    ),
    SkillSpec(
        "Kubernetes", ("kubernetes", "k8s", "helm"), "Cloud & DevOps", "technical",
        "Kubernetes automates scaling, rollouts, and recovery for containerized apps.",
        "Practice Pods, Deployments, Services, and ConfigMaps on a local cluster.",
    ),
    SkillSpec(
        "CI/CD", ("ci/cd", "cicd", "github actions", "gitlab ci", "jenkins"), "Cloud & DevOps", "technical",
        "Automated pipelines run tests and deploys consistently to reduce release risk.",
        "Build a workflow that lints, tests, and verifies builds on every pull request.",
    ),
    SkillSpec(
        "Terraform", ("terraform", "infrastructure as code", "iac"), "Cloud & DevOps", "technical",
        "Terraform makes cloud infrastructure repeatable, reviewable, and versioned.",
        "Practice modular templates, remote state locking, and plan previews.",
    ),
    SkillSpec(
        "Linux", ("linux", "ubuntu", "unix", "bash", "shell scripting"), "Cloud & DevOps", "technical",
        "Most production servers, containers, and runners operate on Linux.",
        "Practice permissions, process checks, networking tools, and shell scripting.",
    ),
    # Databases
    SkillSpec(
        "PostgreSQL", ("postgresql", "postgres", "psql"), "Databases", "technical",
        "PostgreSQL is a reliable relational database with strong indexing and JSON support.",
        "Practice schema modeling, migrations, composite indexes, and EXPLAIN plans.",
    ),
    SkillSpec(
        "MySQL", ("mysql", "mariadb"), "Databases", "technical",
        "MySQL underpins many transactional web services and analytics replicas.",
        "Review indexing, transactions, isolation levels, and backup strategies.",
    ),
    SkillSpec(
        "MongoDB", ("mongodb", "mongo", "nosql"), "Databases", "technical",
        "MongoDB supports flexible document schemas for rapid product iteration.",
        "Practice aggregation pipelines, document modeling, and index coverage.",
    ),
    SkillSpec(
        "Redis", ("redis", "caching", "memcached"), "Databases", "technical",
        "Redis reduces API latency via fast caching, queues, and rate limits.",
        "Implement cache-aside patterns, TTL expiration, and safe invalidation.",
    ),
    # Tools & Methodologies
    SkillSpec(
        "Git", ("git", "github", "gitlab", "bitbucket", "version control"), "Tools & Methodologies", "technical",
        "Git enables collaborative code reviews, branching, and traceable releases.",
        "Practice clean commit histories, pull requests, and conflict resolution.",
    ),
    SkillSpec(
        "Automated Testing", ("unit testing", "integration testing", "pytest", "jest", "vitest", "cypress", "playwright", "tdd"), "Tools & Methodologies", "technical",
        "Automated tests catch regressions early and keep refactoring safe.",
        "Write focused unit tests for core logic and end-to-end checks for main flows.",
    ),
    SkillSpec(
        "Agile & Scrum", ("agile", "scrum", "kanban", "jira", "sprint planning"), "Tools & Methodologies", "technical",
        "Agile delivery structures iterative planning and cross-functional feedback.",
        "Familiarize yourself with backlog refinement and concise sprint retrospectives.",
    ),
    SkillSpec(
        "System Design", ("system design", "software architecture", "scalability"), "Tools & Methodologies", "technical",
        "System design ensures applications handle growth, failures, and latency goals.",
        "Sketch architectures covering load balancing, caching, queues, and storage.",
    ),
    # Soft Skills
    SkillSpec(
        "Communication", ("communication", "written communication", "verbal communication", "presentation skills"), "Soft Skills", "soft",
        "Clear communication aligns technical and non-technical stakeholders.",
        "Highlight examples of writing specs, explaining trade-offs, or presenting findings.",
    ),
    SkillSpec(
        "Collaboration & Teamwork", ("collaboration", "teamwork", "cross-functional", "team player"), "Soft Skills", "soft",
        "Most real-world products depend on smooth cross-functional teamwork.",
        "Describe projects where you partnered closely with product, design, or data peers.",
    ),
    SkillSpec(
        "Problem Solving", ("problem solving", "problem-solving", "analytical thinking", "critical thinking", "troubleshooting"), "Soft Skills", "soft",
        "Hiring teams value evidence of structured root-cause diagnosis.",
        "Frame bullets around the problem diagnosed, action taken, and verified outcome.",
    ),
    SkillSpec(
        "Leadership & Mentoring", ("leadership", "mentoring", "mentorship", "ownership", "tech lead"), "Soft Skills", "soft",
        "Ownership and mentoring demonstrate readiness to guide projects and peers.",
        "Note examples of leading code reviews, onboarding, or owning launches end-to-end.",
    ),
    SkillSpec(
        "Stakeholder Management", ("stakeholder management", "stakeholders", "client facing"), "Soft Skills", "soft",
        "Managing expectations keeps project scope grounded and builds trust.",
        "Summarize how you gathered requirements and communicated schedule trade-offs.",
    ),
    SkillSpec(
        "Time Management", ("time management", "prioritization", "deadline"), "Soft Skills", "soft",
        "Prioritization keeps critical deliverables on track under changing scope.",
        "Explain how you sequenced competing tasks to hit milestones reliably.",
    ),
)


def _alias_in_text(normalized_text: str, alias: str) -> bool:
    escaped = re.escape(alias.lower())
    if alias in {"py", "ts"}:
        pattern = rf"(^|[\s,;/()]){escaped}($|[\s,;/()])"
    else:
        pattern = rf"(^|[^a-z0-9+#.]){escaped}($|[^a-z0-9+#])"
    return re.search(pattern, normalized_text, flags=re.IGNORECASE) is not None


def count_alias_occurrences(text: str, spec: SkillSpec) -> int:
    normalized = f" {text.lower()} "
    total = 0
    for alias in spec.aliases:
        escaped = re.escape(alias.lower())
        pattern = rf"(^|[^a-z0-9+#.]){escaped}($|[^a-z0-9+#])"
        total += len(re.findall(pattern, normalized, flags=re.IGNORECASE))
    return total


def extract_skills(text: str, catalog: Iterable[SkillSpec] = SKILL_CATALOG) -> list[SkillSpec]:
    """Return skills explicitly detected in text using boundary-aware matching."""
    normalized = f" {text.lower()} "
    found: list[SkillSpec] = []
    seen: set[str] = set()

    for spec in catalog:
        if spec.name in seen:
            continue
        if any(_alias_in_text(normalized, alias) for alias in spec.aliases):
            seen.add(spec.name)
            found.append(spec)

    return found
