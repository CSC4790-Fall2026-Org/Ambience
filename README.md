# MusicApp
A music and social app built with React Native, Expo, and Next.js.

### Frontend
* React Native
* Expo
* Expo Router
* TypeScript

### Backend
* Next.js
* TypeScript
* Supabase

## Prerequisites
These should be installed:

* Node.js
* npm
* Git
* Expo Go

## Installation
Clone the repository:

```bash
git clone https://github.com/CSC4790-Fall2026-Org/MusicVibe.git
cd musicapp
```

Install dependencies for the frontend:

```bash
cd frontend
npm install
```

Install dependencies for the backend:

```bash
cd ../backend
npm install
```

## Running the Application
Use the main branch.

### 1. Start the Backend

From `backend`:

```bash
npm run dev
```

Keep this terminal running.

### 2. Start the Frontend

Open a new terminal and navigate to the frontend:

```bash
cd musicapp/frontend
npm start
```

This starts the Expo development server. You can run the application on Expo Go on a phone by scanning the QR code in the terminal.

## Building the Backend

```bash
cd backend
npm run build
npm start
```

## Environment Variables
Create a `.env.local` file in the backend directory for the Gemini API Key, Gemini Model, Gemini Backup Models, Supabase URL, Supabase Publishable Key, Supabase Service Role Key, Spotify Client ID, Spotify Client Secret ID, Clerk Publishable Key, and Clerk Secret Key

Create a `.env` file in the frontend directory for the Spotify Client ID, Gemini API Key, and Clerk Publishable Key
