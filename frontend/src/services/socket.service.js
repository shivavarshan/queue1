import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(token) {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      path: '/socket.io',
      auth: {
        token
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 30000
    });

    this.socket.on('connect', () => {
      this.isConnected = true;
      console.log('Socket connected');
      
      // Sync queue state on reconnect
      if (this.onReconnectCallback) {
        this.socket.emit('sync_queue', (response) => {
          if (response && response.success && this.onReconnectCallback) {
            this.onReconnectCallback(response);
          }
        });
      }
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      console.log('Socket disconnected:', reason);
      // Let socket.io handle reconnection/backoff automatically.
      // Avoid manual reconnects which may cause rapid reconnect storms.
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
      this.isConnected = true;
    });

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('Reconnection attempt', attemptNumber);
    });

    this.socket.on('reconnect_error', (error) => {
      console.error('Reconnection error:', error);
    });

    this.socket.on('reconnect_failed', () => {
      console.error('Reconnection failed after all attempts');
      this.isConnected = false;
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    return this.socket;
  }
  
  /**
   * Set callback for queue sync on reconnect
   */
  setReconnectCallback(callback) {
    this.onReconnectCallback = callback;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  emit(event, data, acknowledge) {
    if (this.socket && this.isConnected) {
      if (acknowledge && typeof acknowledge === 'function') {
        this.socket.emit(event, data, acknowledge);
      } else {
        this.socket.emit(event, data);
      }
    } else {
      console.warn('Socket not connected, cannot emit:', event);
      if (acknowledge && typeof acknowledge === 'function') {
        acknowledge({ success: false, error: 'Socket not connected' });
      }
    }
  }

  getSocket() {
    return this.socket;
  }
}

// Export singleton instance
export default new SocketService();


