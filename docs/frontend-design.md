# Frontend Design Documentation

## 1. Overview

LivePoll provides a responsive web application for hosts and
participants to conduct real-time polls and quizzes.

## 2. Technology Stack

- React with TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Axios
- Socket.IO Client
- React Hook Form
- Zod
- Recharts
- Lucide React
- Sonner

## 3. Architecture

The frontend follows a feature-based architecture.

- api: API communication
- components: Reusable UI components
- config: Environment configuration
- constants: Shared application constants
- features: Feature-specific business logic
- hooks: Reusable React hooks
- types: TypeScript interfaces
- utils: Shared utility functions

## 4. Authentication and Authorization

The frontend supports role-based navigation for Admin, Host,
and Participant users.

Protected routes prevent unauthorized navigation.
Backend authorization remains the authoritative security layer.

JWT access tokens are stored in sessionStorage.
Expired tokens trigger authentication cleanup.

## 5. Host Features

- Session creation, editing and deletion
- Session lifecycle management
- Poll and quiz creation
- Single-choice and multiple-choice questions
- Rating and short-text questions
- Poll opening and closing
- Participant join codes
- Live results
- Quiz leaderboard
- Session and question analytics
- CSV export

## 6. Participant Features

- Account registration and login
- Joining sessions using a join code
- Viewing active questions
- Submitting answers
- Tracking submission processing status
- Viewing available results
- Viewing quiz leaderboard

## 7. Real-Time Communication

Socket.IO provides real-time notifications for session
lifecycle changes, poll updates, results, leaderboard
updates and submission processing.

The frontend invalidates relevant cached queries when
real-time events arrive.

Periodic frontend polling is avoided.

Connection status and reconnection mechanisms are provided.

## 8. State Management

TanStack Query manages server state, caching,
query invalidation and request deduplication.

React Context manages authentication state.

Local component state manages temporary UI interactions.

## 9. User Experience

- Responsive layouts
- Mobile-friendly navigation
- Loading indicators
- Empty states
- Error states
- Form validation
- Submission protection
- Accessible form controls

## 10. Production Build

Vite generates optimized static frontend assets.
Tailwind CSS is compiled during the production build.

Nginx serves the frontend and proxies API and
WebSocket requests to backend services.

## 11. Known Limitations

- JWT access tokens expire after 15 minutes.
- Refresh token functionality is not yet implemented.
- Users must authenticate again after token expiration.
- Cross-device submission status recovery is limited.
- Further real-time performance optimization may be needed
  for sustained high-frequency event traffic.

## 12. Planned Improvements

- Secure refresh token rotation
- Automatic access token renewal
- Authentication session persistence
- WebSocket reconnection with renewed credentials
- Improved real-time event coalescing
