
# Tommy Shelby AI V54

An intelligent AI assistant built using Node.js, Express,
OpenAI API, and a mobile-friendly web interface.

## Features

- Real AI-powered conversations
- English, Swahili, Sheng, and multilingual support
- Context-aware conversation history
- AI reasoning and problem-solving
- Coding and technical assistance
- Basic anti-repetition through model instructions
- Session-based conversation memory
- Mobile-friendly dark interface
- Progressive Web App support
- Service worker caching
- API error handling
- Backend API key protection

## Project Structure

tommy-shelby-ai/
├── public/
│   ├── index.html
│   ├── manifest.json
│   └── sw.js
├── server.js
├── memory.js
├── package.json
└── README.md

## Requirements

- Node.js 20 or newer
- npm
- OpenAI API key
- GitHub account
- Render account

## Installation

Install the project dependencies:

    npm install

## Environment Variables

Configure the following environment variables:

    OPENAI_API_KEY=your_actual_api_key
    OPENAI_MODEL=gpt-4o-mini

Never publish your API key in GitHub source files.

## Run Locally

Start Tommy:

    npm start

The application runs on:

    http://localhost:10000

## API Endpoints

### GET /

Returns the Tommy Shelby AI web interface.

### GET /health

Returns server health and AI configuration information.

### POST /api/chat

Example request:

    {
      "conversationId": "tommy_session_12345678",
      "messages": [
        {
          "role": "user",
          "content": "Hello Tommy"
        }
      ]
    }

Example response:

    {
      "success": true,
      "name": "Tommy Shelby AI",
      "version": "V54",
      "conversationId": "tommy_session_12345678",
      "reply": "Hello. What do you need?"
    }

### POST /api/memory/clear

Clears the server-side conversation memory
associated with a conversation ID.

## Render Deployment

1. Upload the project to GitHub.
2. Create a Render Web Service.
3. Connect your GitHub repository.
4. Set the build command:

       npm install

5. Set the start command:

       npm start

6. Add OPENAI_API_KEY to Render Environment Variables.
7. Add OPENAI_MODEL with value gpt-4o-mini.
8. Deploy the application.

## Important Limitations

- Session memory is stored in server RAM.
- Server memory resets when the process restarts.
- Browser history is stored locally on the device.
- Permanent cross-device memory requires a database.
- Web search requires an additional search integration.
- Voice requires speech input and output integrations.
- AI performance depends on the configured model and API access.
- The PWA interface can open offline, but AI responses
  require an active internet connection.

## Security

- Keep API keys in Render environment variables.
- Do not commit .env files.
- Do not expose server secrets in frontend code.
- Add authentication and rate limiting before public
  production use.

## Version

Tommy Shelby AI V54.0.0

Node.js + Express + OpenAI API
