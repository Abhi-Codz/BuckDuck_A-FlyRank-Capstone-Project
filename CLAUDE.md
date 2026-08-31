# BuckDuck - AI Development Guidelines

## Project

BuckDuck is an AI-enhanced personal finance awareness application
designed primarily for students and individuals who want to understand
and manage their spending.

## Technology Stack

- React
- TypeScript
- Vite
- React Router
- Vanilla CSS
- Zod
- Vitest
- React Testing Library
- Vercel Serverless Functions
- Groq API

## Architecture

- React components handle presentation and user interaction.
- Application data is managed through the existing local data layer.
- User data is persisted locally where appropriate.
- AI functionality is accessed through the serverless API layer.
- API keys and secrets must never be exposed to client-side code.
- External and persisted data should be validated where appropriate.

## Coding Conventions

- Use functional React components.
- Prefer TypeScript over JavaScript for application code.
- Keep components modular and focused.
- Reuse existing components and utilities where possible.
- Use Vanilla CSS and follow the existing design system.
- Avoid adding dependencies unless there is a clear reason.
- Maintain responsive behavior.
- Maintain accessible HTML semantics.
- Use clear and descriptive names.
- Do not modify unrelated files when implementing a task.

## AI Development Guidelines

Before making changes:

1. Understand the existing implementation.
2. Identify the smallest appropriate change.
3. Reuse existing patterns and components.
4. Avoid unnecessary rewrites.
5. Preserve existing functionality.
6. Verify changes after implementation.

When working on a task, explain important assumptions and
highlight any potentially breaking changes.
