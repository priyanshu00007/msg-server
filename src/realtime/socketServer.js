/**
 * Socket.IO Server Setup
 * Handles WebRTC Offer/Answer exchange and real-time communication
 */

class SocketServer {
  constructor(io, { voiceService }) {
    this.io = io;
    this.voiceService = voiceService;
    this.calls = new Map();
    this.setupHandlers();
  }

  setupHandlers() {
    // Main namespace for general messaging
    this.io.on('connection', (socket) => {
      console.log(`User connected: ${socket.id}`);

      // Join a call room
      socket.on('join-call', (data) => {
        const { callId, userId } = data;
        socket.join(callId);
        this.calls.set(callId, {
          ...this.calls.get(callId) || {},
          participants: [...(this.calls.get(callId)?.participants || []), userId],
        });
        socket.broadcast.to(callId).emit('user-joined', { userId });
      });

      // Handle WebRTC offer
      socket.on('webrtc:offer', (data) => {
        const { callId, offer, from, to } = data;
        console.log(`Offer from ${from} to ${to}`);
        this.io.to(callId).emit('webrtc:offer-received', {
          offer,
          from,
          to,
          timestamp: new Date(),
        });
      });

      // Handle WebRTC answer
      socket.on('webrtc:answer', (data) => {
        const { callId, answer, from, to } = data;
        console.log(`Answer from ${from} to ${to}`);
        this.io.to(callId).emit('webrtc:answer-received', {
          answer,
          from,
          to,
          timestamp: new Date(),
        });
      });

      // Handle ICE candidates
      socket.on('webrtc:ice-candidate', (data) => {
        const { callId, candidate, from, to } = data;
        this.io.to(callId).emit('webrtc:ice-candidate-received', {
          candidate,
          from,
          to,
        });
      });

      // Handle call rejection
      socket.on('call:reject', (data) => {
        const { callId, reason } = data;
        socket.broadcast.to(callId).emit('call:rejected', { reason });
      });

      // Handle call ended
      socket.on('call:end', (data) => {
        const { callId } = data;
        socket.broadcast.to(callId).emit('call:ended', { timestamp: new Date() });
        socket.leave(callId);
      });

      // Handle user disconnect
      socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        // Notify all rooms about disconnection
        socket.broadcast.emit('user:disconnected', { socketId: socket.id });
      });

      // Error handling
      socket.on('error', (error) => {
        console.error(`Socket error for ${socket.id}:`, error);
      });
    });
  }
}

module.exports = SocketServer;
