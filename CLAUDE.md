# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Full-stack starter template built on:
- **Backend**: FastAPI + PostgreSQL + Redshift (dual-database) + AWS Cognito auth + EventBridge events
- **Frontend**: Next.js 3-zone monorepo (app + www + wireframes) with pnpm + Turbo
- **Infrastructure**: Pulumi (6 modular stacks: foundation, events, backend, app, www, chatbot)
- **Chatbot**: Spring Boot + AWS Bedrock Knowledge Bases with SSE streaming
- **CI/CD**: GitHub Actions with OIDC-based AWS auth

## Top-Level Structure

```
backend/        FastAPI service
frontend/       Next.js monorepo (pnpm workspace)
infra/          Pulumi TypeScript infrastructure
chatbot/        Spring Boot + Bedrock chatbot service
tools/          Event CLI + ECS log tailer
mocks/          Generic mock server (ID-routing pattern)
.github/        CI/CD workflows
bootstrap-aws/  One-time AWS account bootstrap scripts
docs/           Architecture and dev documentation
```

## Quick Start

```bash
# Backend (Docker Compose — preferred)
docker compose up --build

# Frontend
cd frontend && pnpm install && pnpm dev

# Infra (preview one stack)
cd infra/foundation && pulumi preview --stack stage
```

## Context Docs per Area

- **Backend**: see `backend/CLAUDE.md`
- **Frontend**: see `frontend/CLAUDE.md`
- **Infrastructure**: see `infra/CLAUDE.md`
