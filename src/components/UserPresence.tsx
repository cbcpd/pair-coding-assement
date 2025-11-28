import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getUserColor } from '@/utils/userColors';

interface User {
  userId: string;
  userName: string;
  color: string;
  cursorPosition?: { line: number; column: number };
  lastActivity: number;
}

interface UserPresenceProps {
  users: User[];
  currentUserId: string;
}

export const UserPresence = ({ users, currentUserId }: UserPresenceProps) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const activeUsers = users.filter(u => u.userId !== currentUserId);

  const isActive = (user: User) => {
    return now - user.lastActivity < 5000; // Active if activity within 5 seconds
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase();
  };

  return (
    <div className="flex items-center gap-3 px-4 py-2 border-2 border-foreground bg-background">
      <Users className="h-4 w-4" />
      <span className="text-sm font-bold">
        {activeUsers.length + 1} ONLINE
      </span>
      
      <div className="flex items-center gap-2 ml-2">
        <TooltipProvider>
          {/* Current user */}
          <Tooltip>
            <TooltipTrigger>
              <div className="relative">
                <Avatar className="h-8 w-8 border-2" style={{ borderColor: getUserColor(currentUserId) }}>
                  <AvatarFallback style={{ backgroundColor: getUserColor(currentUserId) }}>
                    <span className="text-xs font-bold text-background">YOU</span>
                  </AvatarFallback>
                </Avatar>
                <div 
                  className="absolute bottom-0 right-0 w-2 h-2 rounded-full border border-background"
                  style={{ backgroundColor: '#4ADE80' }}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="font-bold">You (Active)</p>
            </TooltipContent>
          </Tooltip>

          {/* Other users */}
          {activeUsers.map((user) => (
            <Tooltip key={user.userId}>
              <TooltipTrigger>
                <div className="relative">
                  <Avatar className="h-8 w-8 border-2" style={{ borderColor: user.color }}>
                    <AvatarFallback style={{ backgroundColor: user.color }}>
                      <span className="text-xs font-bold text-background">
                        {getInitials(user.userName)}
                      </span>
                    </AvatarFallback>
                  </Avatar>
                  <div 
                    className="absolute bottom-0 right-0 w-2 h-2 rounded-full border border-background"
                    style={{ 
                      backgroundColor: isActive(user) ? '#4ADE80' : '#94A3B8' 
                    }}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-bold">
                  {user.userName} ({isActive(user) ? 'Active' : 'Idle'})
                </p>
              </TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
      </div>
    </div>
  );
};
