import { useEffect, useState } from 'react';

interface RemoteCursorProps {
  userName: string;
  color: string;
  position: { line: number; column: number };
  editorElement: HTMLElement | null;
}

export const RemoteCursor = ({ userName, color, position, editorElement }: RemoteCursorProps) => {
  const [cursorPosition, setCursorPosition] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!editorElement || !position) return;

    // Find the Monaco editor's view lines
    const viewLines = editorElement.querySelector('.view-lines');
    if (!viewLines) return;

    // Calculate cursor position (approximate)
    const lineHeight = 19; // Monaco default line height
    const charWidth = 7.7; // Monaco default character width for monospace
    
    const top = (position.line - 1) * lineHeight;
    const left = (position.column - 1) * charWidth;

    setCursorPosition({ top, left });
  }, [position, editorElement]);

  if (!cursorPosition) return null;

  return (
    <div
      className="absolute pointer-events-none z-10 transition-all duration-100"
      style={{
        top: `${cursorPosition.top}px`,
        left: `${cursorPosition.left}px`,
      }}
    >
      {/* Cursor line */}
      <div
        className="absolute w-0.5 h-5"
        style={{
          backgroundColor: color,
          animation: 'blink 1s infinite',
        }}
      />
      
      {/* User label */}
      <div
        className="absolute top-0 left-2 px-2 py-0.5 text-xs font-bold whitespace-nowrap"
        style={{
          backgroundColor: color,
          color: '#000',
        }}
      >
        {userName}
      </div>

      <style>{`
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
};