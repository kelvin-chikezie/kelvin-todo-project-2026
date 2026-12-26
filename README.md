# Kelvin Todo Project 2026

A responsive task manager built for the Baraka third semester frontend project. Daymark keeps the task list focused, provides a quick title search, and makes it easy to see what is active or done.

## Live preview

https://kelvin-todo-project-2026.vercel.app/

## Features

- Fetches tasks from the Oluwasetemi API and displays ten items per page.
- Search by task title, description, or category; filter all, to do, and completed tasks.
- Open a nested task detail route and update completion status.
- Add tasks, with inline loading, error, empty, and unavailable API states.
- Assign Low, Medium, or High priority when creating tasks.
- Move cards across To do, In progress, Done, and Cancelled stages; a checkmark sends a task to Done.
- Responsive mobile layout, semantic landmarks, keyboard focus states, and reduced motion support.
- Custom 404 page for unknown routes and task IDs.
- React error boundary with a demonstration route at `/__error-demo`.

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Vite prints the local development URL. To create and preview a production build:

```bash
npm run build
npm run preview
```

## Technology and architecture

- React 19 with functional components and hooks
- React Router 7 for nested task URLs and fallback routes
- Vite for local development and production bundling
- Lucide React icons and custom CSS for the interface
- REST API at `https://api.oluwasetemi.dev`

Tasks are fetched from `GET /tasks?all=true` and normalized to a small view model so common API field names are handled consistently. Creation sends `name`, `description`, `status`, and `priority` to `POST /tasks`; status changes use `PATCH /tasks/:id`. Search, status filtering, sorting, and the ten-item page window run client side. If the API is unavailable, a clearly labeled sample workspace keeps the interface explorable.

## API notes

The project brief lists `https://api.oluwasetemi.dev` as the API base. Task priority values are `LOW`, `MEDIUM`, and `HIGH`; statuses are `TODO`, `IN_PROGRESS`, `DONE`, and `CANCELLED`. The list request opts into the complete collection, then applies the requested client-side pagination. API access may be limited by browser network policy or CORS configuration; the app displays a notice and sample list in that case.

## Deployment

Deploy the repository to Vercel with the included SPA rewrite, or use Netlify with the same build settings:

- Build command: `npm run build`
- Publish directory: `dist`

The Vercel rewrite serves the app shell on nested routes such as `/tasks/123`.

## Error handling

The app-level React error boundary presents a recovery screen for render errors. Visit `/__error-demo` to trigger the boundary intentionally; use **Back to tasks** to return to the board.

## Known limitations and future improvements

- Sample task updates are held in memory and reset when the page reloads.
- Task categories are currently shown as `Inbox` when the API provides no category field.
- Add persistent local drafts, due dates, sorting, and automated coverage for API edge cases.
