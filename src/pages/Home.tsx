import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { createRoom } from '@/store/editorSlice';
import { AppDispatch } from '@/store/store';
import { useToast } from '@/hooks/use-toast';
import { Code2, Users, Zap } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateRoom = async () => {
    setIsCreating(true);
    try {
      const result = await dispatch(createRoom('python')).unwrap();
      navigate(`/room/${result.id}`);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create room. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b-2 border-foreground py-6 px-6">
        <div className="container mx-auto">
          <h1 className="text-4xl font-bold tracking-tight">PAIR.CODE</h1>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-6 py-16">
        <div className="max-w-4xl mx-auto space-y-16">
          <section className="text-center space-y-6">
            <h2 className="text-6xl font-bold tracking-tight">
              CODE TOGETHER
              <br />
              IN REAL-TIME
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Collaborative code editor with AI-powered autocomplete. Create a room, share the link, and start coding.
            </p>
            <Button
              size="lg"
              onClick={handleCreateRoom}
              disabled={isCreating}
              className="text-lg px-8 py-6 h-auto shadow-md"
            >
              {isCreating ? 'CREATING...' : 'CREATE ROOM'}
            </Button>
          </section>

          <section className="grid md:grid-cols-3 gap-8">
            <Card className="p-8 border-2 shadow-sm">
              <Code2 className="w-12 h-12 mb-4" />
              <h3 className="text-xl font-bold mb-3">LIVE SYNC</h3>
              <p className="text-muted-foreground">
                Changes sync instantly across all connected users. No lag, no conflicts.
              </p>
            </Card>

            <Card className="p-8 border-2 shadow-sm">
              <Zap className="w-12 h-12 mb-4" />
              <h3 className="text-xl font-bold mb-3">AUTOCOMPLETE</h3>
              <p className="text-muted-foreground">
                Smart suggestions help you write code faster and with fewer errors.
              </p>
            </Card>

            <Card className="p-8 border-2 shadow-sm">
              <Users className="w-12 h-12 mb-4" />
              <h3 className="text-xl font-bold mb-3">COLLABORATE</h3>
              <p className="text-muted-foreground">
                Multiple developers can work together seamlessly in the same file.
              </p>
            </Card>
          </section>
        </div>
      </main>

      <footer className="border-t-2 border-foreground py-8 px-6">
        <div className="container mx-auto text-center text-muted-foreground">
          <p>Built with Lovable Cloud • Real-time collaboration powered by Supabase</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;