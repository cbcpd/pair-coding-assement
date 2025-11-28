import { useEffect, useRef, useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { BACKEND_CONFIG } from '@/config/backend';

interface UseWebSocketOptions {
  roomId: string;
  onMessage?: (data: any) => void;
  onOpen?: () => void;
  onClose?: () => void;
  maxReconnectAttempts?: number;
  reconnectInterval?: number;
  maxReconnectInterval?: number;
}

interface WebSocketState {
  isConnected: boolean;
  isReconnecting: boolean;
  reconnectAttempt: number;
}

interface WebSocketMetrics {
  latency: number;
  messagesSent: number;
  messagesReceived: number;
  lastMessageTime: number;
  connectionUptime: number;
}

export const useWebSocket = ({
  roomId,
  onMessage,
  onOpen,
  onClose,
}: UseWebSocketOptions) => {
  const { toast } = useToast();
  const wsRef = useRef<WebSocket | null>(null);
  const connectionStartTimeRef = useRef<number>(0);
  const isMountedRef = useRef(true);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Use refs for callbacks to prevent reconnection loops
  const onMessageRef = useRef(onMessage);
  const onOpenRef = useRef(onOpen);
  const onCloseRef = useRef(onClose);
  
  // Update refs when callbacks change
  useEffect(() => {
    onMessageRef.current = onMessage;
    onOpenRef.current = onOpen;
    onCloseRef.current = onClose;
  }, [onMessage, onOpen, onClose]);
  
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isReconnecting: false,
    reconnectAttempt: 0,
  });

  const [metrics, setMetrics] = useState<WebSocketMetrics>({
    latency: 0,
    messagesSent: 0,
    messagesReceived: 0,
    lastMessageTime: 0,
    connectionUptime: 0,
  });

  const connect = useCallback(() => {
    if (wsRef.current || !isMountedRef.current) {
      return;
    }

    try {
      const wsUrl = BACKEND_CONFIG.wsUrl || 'ws://localhost:8000';
      const url = `${wsUrl}/ws/${roomId}`;
      console.log('Connecting to WebSocket:', url);
      
      const ws = new WebSocket(url);
      wsRef.current = ws;
      connectionStartTimeRef.current = Date.now();

      ws.onopen = () => {
        if (!isMountedRef.current) return;
        console.log('WebSocket connected');
        setState({
          isConnected: true,
          isReconnecting: false,
          reconnectAttempt: 0,
        });
        setMetrics(prev => ({
          ...prev,
          messagesSent: 0,
          messagesReceived: 0,
          connectionUptime: 0,
        }));
        onOpenRef.current?.();
      };

      ws.onmessage = (event) => {
        if (!isMountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          setMetrics(prev => ({
            ...prev,
            messagesReceived: prev.messagesReceived + 1,
            lastMessageTime: Date.now(),
            connectionUptime: Date.now() - connectionStartTimeRef.current,
          }));
          onMessageRef.current?.(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        if (isMountedRef.current) {
          setState(prev => ({ ...prev, isConnected: false }));
          toast({
            title: 'Connection Error',
            description: 'Failed to connect to collaboration server',
            variant: 'destructive',
          });
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        if (isMountedRef.current) {
          setState(prev => ({ ...prev, isConnected: false }));
          onCloseRef.current?.();
          
          // Auto-reconnect after 3 seconds
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              console.log('Attempting to reconnect...');
              setState(prev => ({ ...prev, isReconnecting: true }));
              connect();
            }
          }, 3000);
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      if (isMountedRef.current) {
        toast({
          title: 'Connection Error',
          description: 'Failed to connect to collaboration server',
          variant: 'destructive',
        });
      }
    }
  }, [roomId, toast]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      console.log('Disconnecting WebSocket');
      wsRef.current.close();
      wsRef.current = null;
    }
    
    if (isMountedRef.current) {
      setState({
        isConnected: false,
        isReconnecting: false,
        reconnectAttempt: 0,
      });
    }
  }, []);

  const send = useCallback((data: any) => {
    if (wsRef.current && state.isConnected) {
      try {
        wsRef.current.send(JSON.stringify(data));
        setMetrics(prev => ({
          ...prev,
          messagesSent: prev.messagesSent + 1,
        }));
        return true;
      } catch (error) {
        console.error('Failed to send message:', error);
        return false;
      }
    }
    return false;
  }, [state.isConnected]);

  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(connect, 100);
  }, [connect, disconnect]);

  useEffect(() => {
    isMountedRef.current = true;
    connect();

    return () => {
      isMountedRef.current = false;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  return {
    send,
    disconnect,
    reconnect,
    isConnected: state.isConnected,
    isReconnecting: state.isReconnecting,
    reconnectAttempt: state.reconnectAttempt,
    metrics,
  };
};