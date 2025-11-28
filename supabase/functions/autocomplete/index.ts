import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AutocompleteRequest {
  code: string;
  cursorPosition: number;
  language: string;
}

function generateSuggestion(code: string, cursorPosition: number, language: string): string {
  const lines = code.split('\n');
  const currentLine = lines[lines.length - 1] || '';
  const trimmedLine = currentLine.trim();

  console.log('Generating suggestion for:', { language, currentLine: trimmedLine, cursorPosition });

  // Python-specific suggestions
  if (language === 'python') {
    if (trimmedLine.startsWith('def ') && trimmedLine.endsWith(':')) {
      return '\n    """TODO: Add docstring."""\n    pass';
    }
    
    if (trimmedLine.startsWith('class ') && trimmedLine.endsWith(':')) {
      return '\n    """TODO: Add class docstring."""\n    \n    def __init__(self):\n        pass';
    }
    
    if (trimmedLine.endsWith(':')) {
      return '\n    pass';
    }
    
    if (trimmedLine.startsWith('if ')) {
      return '\n    # TODO: Implement condition logic';
    }
    
    if (trimmedLine.startsWith('for ') || trimmedLine.startsWith('while ')) {
      return '\n    # TODO: Implement loop logic';
    }

    if (trimmedLine.includes('print')) {
      return '';
    }

    return '\nprint("Hello from autocomplete")';
  }

  // JavaScript/TypeScript suggestions
  if (language === 'javascript' || language === 'typescript') {
    if (trimmedLine.startsWith('function ') && trimmedLine.endsWith('{')) {
      return '\n  // TODO: Implement function\n  return null;\n}';
    }
    
    if (trimmedLine.startsWith('const ') && trimmedLine.includes('= (') && trimmedLine.endsWith('{')) {
      return '\n  // TODO: Implement arrow function\n  return null;\n}';
    }
    
    if (trimmedLine.startsWith('if ') && trimmedLine.endsWith('{')) {
      return '\n  // TODO: Implement condition logic\n}';
    }
    
    return '\nconsole.log("Hello from autocomplete");';
  }

  // Generic suggestion for other languages
  return '\n// TODO: Continue implementation';
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { code, cursorPosition, language }: AutocompleteRequest = await req.json();

    console.log('Autocomplete request:', { 
      codeLength: code.length, 
      cursorPosition, 
      language 
    });

    const suggestion = generateSuggestion(code, cursorPosition, language);

    return new Response(
      JSON.stringify({ suggestion }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Autocomplete error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage, suggestion: '' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});