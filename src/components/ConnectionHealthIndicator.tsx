import { Activity, ArrowDown, ArrowUp, Clock, Zap } from 'lucide-react';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

interface ConnectionMetrics {
  latency: number;
  messagesSent: number;
  messagesReceived: number;
  lastMessageTime: number;
  connectionUptime: number;
}

interface ConnectionHealthIndicatorProps {
  codeMetrics: ConnectionMetrics;
  presenceMetrics: ConnectionMetrics;
  isConnected: boolean;
}

const formatUptime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
};

const getLatencyColor = (latency: number): string => {
  if (latency < 100) return 'text-green-500';
  if (latency < 300) return 'text-yellow-500';
  return 'text-red-500';
};

const getLatencyLabel = (latency: number): string => {
  if (latency < 100) return 'EXCELLENT';
  if (latency < 300) return 'GOOD';
  return 'POOR';
};

export const ConnectionHealthIndicator = ({
  codeMetrics,
  presenceMetrics,
  isConnected,
}: ConnectionHealthIndicatorProps) => {
  const avgLatency = Math.round((codeMetrics.latency + presenceMetrics.latency) / 2);
  const totalSent = codeMetrics.messagesSent + presenceMetrics.messagesSent;
  const totalReceived = codeMetrics.messagesReceived + presenceMetrics.messagesReceived;
  const maxUptime = Math.max(codeMetrics.connectionUptime, presenceMetrics.connectionUptime);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Activity className="h-4 w-4" />
          <span className={getLatencyColor(avgLatency)}>{avgLatency}ms</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 border-2 border-foreground" align="end">
        <div className="space-y-4">
          <div className="border-b-2 border-border pb-2">
            <h3 className="font-bold text-lg">CONNECTION HEALTH</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Real-time performance metrics
            </p>
          </div>

          {!isConnected && (
            <div className="bg-destructive/10 border border-destructive p-3">
              <p className="text-sm font-bold text-destructive">DISCONNECTED</p>
            </div>
          )}

          {isConnected && (
            <>
              {/* Latency */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    <span className="font-bold text-sm">LATENCY</span>
                  </div>
                  <span className={`font-mono font-bold ${getLatencyColor(avgLatency)}`}>
                    {getLatencyLabel(avgLatency)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-muted p-2 border border-border">
                    <div className="text-muted-foreground">Code Editor</div>
                    <div className="font-mono font-bold">{codeMetrics.latency}ms</div>
                  </div>
                  <div className="bg-muted p-2 border border-border">
                    <div className="text-muted-foreground">Presence</div>
                    <div className="font-mono font-bold">{presenceMetrics.latency}ms</div>
                  </div>
                </div>
              </div>

              {/* Throughput */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  <span className="font-bold text-sm">THROUGHPUT</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-muted p-2 border border-border">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <ArrowUp className="h-3 w-3" />
                      Sent
                    </div>
                    <div className="font-mono font-bold">{totalSent}</div>
                  </div>
                  <div className="bg-muted p-2 border border-border">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <ArrowDown className="h-3 w-3" />
                      Received
                    </div>
                    <div className="font-mono font-bold">{totalReceived}</div>
                  </div>
                </div>
              </div>

              {/* Uptime */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span className="font-bold text-sm">UPTIME</span>
                  </div>
                  <span className="font-mono font-bold text-sm">
                    {formatUptime(maxUptime)}
                  </span>
                </div>
              </div>

              {/* Detailed Breakdown */}
              <div className="border-t-2 border-border pt-3 space-y-2">
                <h4 className="font-bold text-xs text-muted-foreground">DETAILED BREAKDOWN</h4>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>Code Editor Messages</span>
                    <span className="font-mono">
                      ↑{codeMetrics.messagesSent} ↓{codeMetrics.messagesReceived}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Presence Messages</span>
                    <span className="font-mono">
                      ↑{presenceMetrics.messagesSent} ↓{presenceMetrics.messagesReceived}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
