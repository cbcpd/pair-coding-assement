import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Editor, { Monaco, OnMount } from '@monaco-editor/react';
import { AppDispatch, RootState } from '@/store/store';
import { setCode, requestAutocomplete, clearSuggestion } from '@/store/editorSlice';
import { Button } from './ui/button';
import { Lightbulb, WifiOff } from 'lucide-react';
import { RemoteCursor } from './RemoteCursor';
import { useWebSocket } from '@/hooks/useWebSocket';
import { getUserColor } from '@/utils/userColors';

interface CodeEditorProps {
  roomId: string;
  currentUserId: string;
  currentUserName: string;
  onConnectionChange?: (connection: {
    isConnected: boolean;
    isReconnecting: boolean;
    reconnect: () => void;
    metrics: {
      latency: number;
      messagesSent: number;
      messagesReceived: number;
      lastMessageTime: number;
      connectionUptime: number;
    };
  }) => void;
}

type IStandaloneCodeEditor = Parameters<OnMount>[0];

interface RemoteUser {
  userId: string;
  userName: string;
  color: string;
  cursorPosition: { line: number; column: number };
}

export const CodeEditor = ({ roomId, currentUserId, currentUserName, onConnectionChange }: CodeEditorProps) => {
  const dispatch = useDispatch<AppDispatch>();
  const { code, language, suggestion } = useSelector((state: RootState) => state.editor);
  const editorRef = useRef<IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const autocompleteTimeoutRef = useRef<NodeJS.Timeout>();
  const [remoteUsers, setRemoteUsers] = useState<RemoteUser[]>([]);
  const [editorElement, setEditorElement] = useState<HTMLElement | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  const { send, isConnected, isReconnecting, reconnect, reconnectAttempt, metrics } = useWebSocket({
    roomId,
    onMessage: (data) => {
      if (data.type === 'init') {
        dispatch(setCode(data.code));
      } else if (data.type === 'code_update') {
        if (data.userId !== currentUserId) {
          dispatch(setCode(data.code));
        }
      } else if (data.type === 'cursor_update') {
        if (data.userId !== currentUserId) {
          setRemoteUsers(prev => {
            const filtered = prev.filter(u => u.userId !== data.userId);
            return [...filtered, {
              userId: data.userId,
              userName: data.userName,
              color: data.color || getUserColor(data.userId),
              cursorPosition: {
                line: data.position.lineNumber,
                column: data.position.column,
              },
            }];
          });
        }
      }
    },
  });

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Get editor DOM element
    const domNode = editor.getDomNode();
    if (domNode) {
      setEditorElement(domNode);
    }

    // Track cursor position
    editor.onDidChangeCursorPosition((e) => {
      lastActivityRef.current = Date.now();
      
      // Broadcast cursor position
      send({
        type: 'cursor_update',
        userId: currentUserId,
        userName: currentUserName,
        color: getUserColor(currentUserId),
        position: {
          lineNumber: e.position.lineNumber,
          column: e.position.column,
        },
      });
    });
  };

  const handleEditorChange = (value: string | undefined) => {
    if (value === undefined) return;

    dispatch(setCode(value));

    // Send code update
    send({
      type: 'code_update',
      code: value,
      userId: currentUserId,
    });

    // Debounce autocomplete requests
    if (autocompleteTimeoutRef.current) {
      clearTimeout(autocompleteTimeoutRef.current);
    }

    autocompleteTimeoutRef.current = setTimeout(() => {
      const position = editorRef.current?.getPosition();
      const offset = editorRef.current?.getModel()?.getOffsetAt(position!) || 0;
      
      dispatch(requestAutocomplete({
        code: value,
        cursorPosition: offset,
        language,
      }));
    }, 600);
  };

  const applySuggestion = () => {
    if (!suggestion || !editorRef.current) return;

    const position = editorRef.current.getPosition();
    if (!position) return;

    const model = editorRef.current.getModel();
    if (!model) return;

    editorRef.current.executeEdits('autocomplete', [
      {
        range: {
          startLineNumber: position.lineNumber,
          startColumn: position.column,
          endLineNumber: position.lineNumber,
          endColumn: position.column,
        },
        text: suggestion,
      },
    ]);

    dispatch(clearSuggestion());
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (autocompleteTimeoutRef.current) {
        clearTimeout(autocompleteTimeoutRef.current);
      }
    };
  }, []);

  // Notify parent of connection status changes
  useEffect(() => {
    onConnectionChange?.({
      isConnected,
      isReconnecting,
      reconnect,
      metrics,
    });
  }, [isConnected, isReconnecting, reconnect, metrics, onConnectionChange]);

  return (
    <div className="h-full flex flex-col relative">
      {/* Connection status indicator removed; Room header shows connection state */}
      {/* Remote cursors */}
      {remoteUsers.map((user) => (
        <RemoteCursor
          key={user.userId}
          userName={user.userName}
          color={user.color}
          position={user.cursorPosition}
          editorElement={editorElement}
        />
      ))}

      {suggestion && (
        <div className="absolute top-4 right-4 z-10 max-w-md">
          <div className="bg-card border-2 border-foreground p-4 shadow-lg">
            <div className="flex items-start gap-3">
              <Lightbulb className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div className="flex-1 space-y-2">
                <div className="text-sm font-bold">AUTOCOMPLETE SUGGESTION</div>
                <pre className="text-xs font-mono bg-muted p-2 border border-border overflow-x-auto">
                  {suggestion}
                </pre>
                <div className="flex gap-2">
                  <Button onClick={applySuggestion} size="sm">
                    APPLY
                  </Button>
                  <Button
                    onClick={() => dispatch(clearSuggestion())}
                    size="sm"
                    variant="outline"
                  >
                    DISMISS
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <Editor
        height="100%"
        defaultLanguage={language}
        language={language}
        value={code}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        theme="vs-dark"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: 'Space Mono, monospace',
          lineNumbers: 'on',
          rulers: [80],
          wordWrap: 'on',
          automaticLayout: true,
          scrollBeyondLastLine: false,
          tabSize: 2,
        }}
      />
    </div>
  );
};