# Unified Communication Server

Backend server for the unified communication platform supporting OTP, Email, SMS, and WebRTC capabilities.

## Features

- **OTP Service**: 6-digit OTP generation with MongoDB storage & TTL expiry
- **Email Service**: Nodemailer integration for email delivery with fallback simulation
- **SMS Gateway**: MSG91 integration for SMS delivery with development mode simulation
- **WebRTC**: Socket.IO-based real-time voice/video signaling with full SDP exchange
- **Rate Limiting**: Express rate limit middleware for API protection
- **Logging**: Winston and Morgan logging setup with file & console outputs
- **Database**: MongoDB with Mongoose ODM for flexible schema
- **No Redis**: MongoDB handles all caching and session management
- **Production Ready**: Docker support with health checks and graceful shutdown

## Tech Stack

- **Runtime**: Node.js >= 14
- **Database**: MongoDB 7.0+
- **Caching**: MongoDB (no separate Redis needed)
- **Email**: Nodemailer
- **SMS**: MSG91 API
- **Realtime**: Socket.IO
- **Logging**: Winston + Morgan
- **Containerization**: Docker & Docker Compose

## Project Structure

```
src/
├── api/              # Express Route Handlers
│   ├── auth.js      # API Key validation
│   ├── otp.js       # OTP send/verify endpoints
│   ├── email.js     # Email send endpoints
│   └── rtc.js       # WebRTC signaling endpoints
├── services/        # Core Business Logic
│   ├── otpService.js       # OTP generation & validation
│   ├── mailerService.js    # Email sending
│   └── voiceService.js     # WebRTC call management
├── infrastructure/ # External Integrations
│   ├── postgres.js  # MongoDB client (renamed from postgres)
│   ├── redis.js     # MongoDB cache layer (replaced Redis)
│   └── msg91.js     # SMS gateway client
├── realtime/        # Socket.IO handlers
│   └── socketServer.js     # WebRTC signaling
├── middleware/      # Cross-cutting Concerns
│   ├── rateLimiter.js      # Request throttling
│   └── logger.js           # Logging setup
├── app.js          # Express Application Entry
└── index.js        # Server startup
```

## Quick Start

### Prerequisites

- Node.js >= 14
- MongoDB >= 7.0
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Start the server:
   ```bash
   npm run dev   # Development mode with auto-reload
   npm start     # Production mode
   ```

### Using Docker

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/validate-key` - Validate API Key
- Required Header: `X-API-Key: your-api-key`

### OTP Management
- `POST /api/v1/otp/send` - Send OTP
  ```json
  { "identifier": "+1234567890", "type": "sms" }
  ```
- `POST /api/v1/otp/verify` - Verify OTP
  ```json
  { "identifier": "+1234567890", "otp": "123456", "type": "sms" }
  ```
- `GET /api/v1/otp/status/:identifier` - Get OTP status

### Email
- `POST /api/v1/email/send` - Send email
  ```json
  { "to": "user@example.com", "subject": "Test", "text": "Message" }
  ```
- `POST /api/v1/email/send-otp` - Send OTP via email
  ```json
  { "to": "user@example.com", "otp": "123456" }
  ```
- `GET /api/v1/email/status/:messageId` - Get email status

### WebRTC
- `POST /api/v1/rtc/initiate` - Initiate a call
  ```json
  { "initiatorId": "user1", "recipientId": "user2" }
  ```
- `POST /api/v1/rtc/end` - End a call
- `GET /api/v1/rtc/status/:callId` - Get call status

### Health Check
- `GET /health` - System health status

## Socket.IO Events

### Client → Server
- `join-call` - Join a call room
- `webrtc:offer` - Send WebRTC offer
- `webrtc:answer` - Send WebRTC answer
- `webrtc:ice-candidate` - Send ICE candidate
- `call:reject` - Reject incoming call
- `call:end` - End call

### Server → Client
- `user-joined` - User joined the call
- `webrtc:offer-received` - Offer received from peer
- `webrtc:answer-received` - Answer received from peer
- `webrtc:ice-candidate-received` - ICE candidate received
- `call:rejected` - Call was rejected
- `call:ended` - Call has ended
- `user:disconnected` - User disconnected

## Environment Variables

```env
# Server
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/unified_comm

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@unified-comm.com

# OTP
OTP_LENGTH=6
OTP_EXPIRY_MINUTES=5

# SMS (MSG91)
MSG91_API_KEY=your_msg91_api_key

# Security
JWT_SECRET=your-secret-key
API_KEY=your-api-key-here

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

## Development

### Run Tests
```bash
npm test
npm run test:watch    # Watch mode
```

### Linting
```bash
npm run lint          # Check code style
npm run lint:fix      # Fix code style
```

### Database

MongoDB will be automatically initialized on first connection. Mongoose schemas handle:
- OTP storage with TTL expiry
- Email delivery logs
- SMS delivery logs
- Call history and metadata
- Cache/temporary data

## Production Deployment

1. Ensure all environment variables are set securely
2. Use strong JWT_SECRET and API_KEY values
3. Configure proper SMTP credentials
4. Set NODE_ENV=production
5. Use Docker for containerization:
   ```bash
   docker build -t unified-comm-server .
   docker run -p 5000:5000 --env-file .env unified-comm-server
   ```

## Architecture Highlights

- **Service-Oriented**: Business logic separated from data access
- **Middleware Pattern**: Cross-cutting concerns handled gracefully
- **Stateless Design**: Easily scalable horizontally
- **MongoDB-First**: Single database for all storage needs
- **Real-time**: Socket.IO for instant signaling
- **Resilient**: Graceful error handling and shutdown
- **Observable**: Comprehensive logging and health checks

## Troubleshooting

- **MongoDB Connection**: Ensure MongoDB is running on port 27017
- **SMTP Issues**: Verify credentials and enable "Less secure apps" for Gmail
- **SMS Simulation**: In development, SMS is logged to console (no credentials needed)
- **WebRTC**: Use HTTPS in production for camera/microphone access
- **CORS**: Adjust FRONTEND_URL to match your frontend domain

## License

MIT

