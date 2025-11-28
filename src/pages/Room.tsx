import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/store/store';
import { fetchRoom } from '@/store/editorSlice';
import { CodeEditor } from '@/components/CodeEditor';
import { UserPresence } from '@/components/UserPresence';
import { ConnectionHealthIndicator } from '@/components/ConnectionHealthIndicator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Copy, Home, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { generateUserId, generateUserName, getUserColor } from '@/utils/userColors';
import { useWebSocket } from '@/hooks/useWebSocket';

interface PresenceUser {
  userId: string;
  userName: string;
  color: string;
  cursorPosition?: { line: number; column: number };
  lastActivity: number;
}

const Room = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  const [presentUsers, setPresentUsers] = useState<PresenceUser[]>([]);
  const [codeEditorConnection, setCodeEditorConnection] = useState({
    isConnected: false,
    isReconnecting: false,
    reconnect: () => {},
    metrics: {
      latency: 0,
      messagesSent: 0,
      messagesReceived: 0,
      lastMessageTime: 0,
      connectionUptime: 0,
    },
  });
  
  // Generate persistent user identity for this session
  const currentUser = useMemo(() => {
    const userId = generateUserId();
    return {
      userId,
      userName: generateUserName(),
      color: getUserColor(userId),
    };
  }, []);
  
  const { language, isConnecting, hasError, errorMessage } = useSelector(
    (state: RootState) => state.editor
  );

  // Set up WebSocket for presence tracking via Realtime
  const { 
    send: sendPresence, 
    isConnected: presenceConnected,
    isReconnecting: presenceReconnecting,
    reconnect: reconnectPresence,
    metrics: presenceMetrics,
  } = useWebSocket({
    roomId: `presence-${roomId}`,
    onMessage: (data) => {
      if (data.type === 'presence_sync') {
        const users: PresenceUser[] = [];
        Object.values(data.presences).forEach((presences: any) => {
          presences.forEach((presence: any) => {
            if (presence.userId !== currentUser.userId) {
              users.push({
                userId: presence.userId,
                userName: presence.userName || 'Anonymous',
                color: presence.color || '#3b82f6',
                lastActivity: Date.now(),
              });
            }
          });
        });
        setPresentUsers(users);
      }
    },
    onOpen: () => {
      // Presence is tracked automatically via Realtime
    },
  });

  useEffect(() => {
    if (!roomId) {
      navigate('/');
      return;
    }

    // Fetch room data
    dispatch(fetchRoom(roomId));

    return () => {
      // Cleanup on unmount
    };
  }, [roomId, dispatch, navigate]);

  useEffect(() => {
    if (hasError) {
      toast({
        title: 'Error',
        description: errorMessage || 'Something went wrong',
        variant: 'destructive',
      });
    }
  }, [hasError, errorMessage, toast]);

  const copyRoomLink = () => {
    const link = window.location.href;
    navigator.clipboard.writeText(link);
    toast({
      title: 'Link copied!',
      description: 'Share this link with your collaborators',
    });
  };

  const handleReconnect = () => {
    reconnectPresence();
    codeEditorConnection.reconnect();
    toast({
      title: 'Reconnecting',
      description: 'Attempting to reconnect to the collaboration server...',
    });
  };

  const isFullyConnected = presenceConnected || codeEditorConnection.isConnected;
  const isAnyReconnecting = presenceReconnecting || codeEditorConnection.isReconnecting;
  const isFullyDisconnected = !presenceConnected && !codeEditorConnection.isConnected;

  if (isConnecting) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold mb-2">LOADING ROOM...</div>
          <div className="text-muted-foreground">Connecting to collaboration session</div>
        </div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-2xl font-bold">ROOM NOT FOUND</div>
          <div className="text-muted-foreground">{errorMessage}</div>
          <Button onClick={() => navigate('/')}>
            <Home className="mr-2 h-4 w-4" />
            GO HOME
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="border-b-2 border-foreground p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="font-bold"
          >
            <Home className="mr-2 h-4 w-4" />
            PAIR.CODE
          </Button>
          <div className="h-6 w-px bg-border" />
          <div className="text-sm">
            <span className="text-muted-foreground">Room:</span>{' '}
            <span className="font-mono font-bold">{roomId?.substring(0, 8)}</span>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">Language:</span>{' '}
            <span className="font-bold uppercase">{language}</span>
          </div>
          <div className="h-6 w-px bg-border" />
          <Badge 
            variant={isFullyConnected ? "default" : isAnyReconnecting ? "secondary" : "destructive"}
            className="gap-1.5"
          >
            {isFullyConnected ? (
              <>
                <Wifi className="h-3 w-3" />
                CONNECTED
              </>
            ) : isAnyReconnecting ? (
              <>
                <RefreshCw className="h-3 w-3 animate-spin" />
                RECONNECTING
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                DISCONNECTED
              </>
            )}
          </Badge>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <UserPresence users={presentUsers} currentUserId={currentUser.userId} />
          
          <ConnectionHealthIndicator
            codeMetrics={codeEditorConnection.metrics}
            presenceMetrics={presenceMetrics}
            isConnected={isFullyConnected}
          />
          
          {isFullyDisconnected && (
            <Button onClick={handleReconnect} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              RECONNECT
            </Button>
          )}
          
          <Button onClick={copyRoomLink} variant="outline" size="sm">
            <Copy className="mr-2 h-4 w-4" />
            COPY LINK
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        <CodeEditor 
          roomId={roomId!} 
          currentUserId={currentUser.userId}
          currentUserName={currentUser.userName}
          onConnectionChange={setCodeEditorConnection}
        />
      </main>
    </div>
  );
};

export default Room;