/**
 * Voice Service
 * WebRTC signaling coordinator and call management
 */

const mongoose = require('mongoose');

// Call Log Schema
const callLogSchema = new mongoose.Schema(
  {
    callId: { type: String, required: true, unique: true, index: true },
    initiator: { type: String, required: true },
    recipient: { type: String, required: true },
    startTime: Date,
    endTime: Date,
    duration: Number, // in seconds
    status: { type: String, enum: ['initiated', 'ongoing', 'completed', 'rejected', 'missed'], default: 'initiated' },
    iceCandidates: [mongoose.Schema.Types.Mixed],
    offer: mongoose.Schema.Types.Mixed,
    answer: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

const CallLogModel = mongoose.model('CallLog', callLogSchema, 'call_logs');

class VoiceService {
  constructor() {
    this.activeCalls = new Map();
    this.model = CallLogModel;
  }

  async createSignalingChannel(callId) {
    try {
      const callLog = new this.model({
        callId,
        status: 'initiated',
      });
      await callLog.save();
      
      this.activeCalls.set(callId, {
        callId,
        status: 'initiated',
        participants: [],
        iceCandidates: [],
        createdAt: new Date(),
      });

      console.log(`Signaling channel created for call: ${callId}`);
      return { callId, status: 'channel_created' };
    } catch (error) {
      console.error('Create signaling channel error:', error);
      throw error;
    }
  }

  async processOffer(callId, offer) {
    try {
      const call = this.activeCalls.get(callId);
      if (!call) {
        throw new Error('Call not found');
      }

      await this.model.updateOne(
        { callId },
        { offer, status: 'ongoing' }
      );

      call.offer = offer;
      call.status = 'ongoing';

      console.log(`Offer processed for call: ${callId}`);
      return { success: true, callId };
    } catch (error) {
      console.error('Process offer error:', error);
      throw error;
    }
  }

  async processAnswer(callId, answer) {
    try {
      const call = this.activeCalls.get(callId);
      if (!call) {
        throw new Error('Call not found');
      }

      await this.model.updateOne(
        { callId },
        { answer, startTime: new Date() }
      );

      call.answer = answer;

      console.log(`Answer processed for call: ${callId}`);
      return { success: true, callId };
    } catch (error) {
      console.error('Process answer error:', error);
      throw error;
    }
  }

  async addIceCandidate(callId, candidate) {
    try {
      const call = this.activeCalls.get(callId);
      if (!call) {
        throw new Error('Call not found');
      }

      call.iceCandidates.push(candidate);

      await this.model.updateOne(
        { callId },
        { $push: { iceCandidates: candidate } }
      );

      return { success: true, callId };
    } catch (error) {
      console.error('Add ICE candidate error:', error);
      throw error;
    }
  }

  async endCall(callId) {
    try {
      const call = this.activeCalls.get(callId);
      if (!call) {
        throw new Error('Call not found');
      }

      const endTime = new Date();
      const duration = Math.round((endTime - call.createdAt) / 1000);

      await this.model.updateOne(
        { callId },
        { endTime, duration, status: 'completed' }
      );

      this.activeCalls.delete(callId);

      console.log(`Call ended: ${callId}, Duration: ${duration}s`);
      return { success: true, callId, duration };
    } catch (error) {
      console.error('End call error:', error);
      throw error;
    }
  }

  getCallStatus(callId) {
    return this.activeCalls.get(callId) || null;
  }

  getAllActiveCalls() {
    return Array.from(this.activeCalls.values());
  }
}

module.exports = VoiceService;
