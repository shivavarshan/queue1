import { useEffect, useRef } from 'react';
import socketService from '../services/socket.service';
import { useAuth } from './useAuth';

export const useSocket = (eventHandlers = {}) => {
  const { token } = useAuth();
  const handlersRef = useRef(eventHandlers);

  // Update handlers ref when they change
  useEffect(() => {
    handlersRef.current = eventHandlers;
  }, [eventHandlers]);

  useEffect(() => {
    if (!token) return;

    // Connect socket
    const socket = socketService.connect(token);

    // Register event handlers
    const registeredHandlers = Object.entries(handlersRef.current).map(([event, handler]) => {
      if (typeof handler === 'function') {
        socket.on(event, handler);
        return { event, handler };
      }
      return null;
    }).filter(Boolean);

    // Cleanup on unmount
    return () => {
      registeredHandlers.forEach(({ event, handler }) => {
        socket.off(event, handler);
      });
    };
  }, [token]);

  return {
    socket: socketService.getSocket(),
    isConnected: socketService.isConnected,
    emit: socketService.emit.bind(socketService),
    on: socketService.on.bind(socketService),
    off: socketService.off.bind(socketService)
  };
};


