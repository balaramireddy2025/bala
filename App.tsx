import React, { useState } from 'react';
import { generateEpisodeScript, getRandomVoice } from './services/gemini';
import { Episode, Character, Scene } from './types';
import { CharacterCard } from './components/CharacterCard';
import { SceneCard } from './components/SceneCard';
import { Sparkles, Clapperboard, RotateCcw, PenTool } from 'lucide-react';

const App: React.FC = () => {
  const [theme, setTheme] = useState('');
  const [loading, setLoading] = useState(false);
  const [episode, setEpisode] = useState<Episode | null>(null);

  const predefinedThemes = [
    "A classroom prank involving a robot hamster",
    "Lunchtime food fight with zero gravity",
    "The teacher turns into a cartoon character",
    "A magical pencil that draws real objects"
  ];

  const handleGenerate = async () => {
    if (!theme.trim()) return;
    setLoading(true);
    setEpisode(null);
    try {
      const result = await generateEpisodeScript(theme);
      // Assign random voices
      result.characters = result.characters.map(c => ({
        ...c,
        voiceId: getRandomVoice()
      }));
      setEpisode(result);
    } catch (e) {
      console.error(e);
      alert("Failed to generate script. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateCharacter = (updatedChar: Character) => {
    if (!episode) return;
    const newChars = episode.characters.map(c => c.name === updatedChar.name ? updatedChar : c);
    setEpisode({ ...episode, characters: newChars });
  };

  const updateScene = (updatedScene: Scene) => {
    if (!episode) return;
    const newScenes = episode.scenes.map(s => s.id === updatedScene.id ? updatedScene : s);
    setEpisode({ ...episode, scenes: newScenes });
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-purple-200">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-purple-600 to-indigo-600 text-white p-2 rounded-lg">
                <Clapperboard size={20} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-600">
              ToonCraft Studio
            </h1>
          </div>
          {episode && (
             <button 
                onClick={() => { setEpisode(null); setTheme(''); }}
                className="text-sm font-medium text-gray-500 hover:text-red-500 flex items-center gap-1"
             >
                <RotateCcw size={14} /> Start New
             </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        
        {/* INPUT SECTION */}
        {!episode && (
          <div className="max-w-2xl mx-auto mt-12 text-center">
            <h2 className="text-4xl font-black text-gray-800 mb-4">Create Your Comic Episode</h2>
            <p className="text-lg text-gray-600 mb-8">
              Describe a funny school story theme, and our AI will generate the characters, script, and scenes for a 3D animated comic video.
            </p>

            <div className="bg-white p-2 rounded-2xl shadow-xl border border-gray-100 flex flex-col md:flex-row gap-2">
              <input
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="e.g., A funny misunderstanding with the science teacher..."
                className="flex-1 px-6 py-4 text-lg bg-transparent border-none outline-none placeholder-gray-400"
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              />
              <button
                onClick={handleGenerate}
                disabled={loading || !theme.trim()}
                className="px-8 py-4 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <span className="animate-pulse">Writing Script...</span> : <><Sparkles size={20} /> Generate</>}
              </button>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-2">
                {predefinedThemes.map((t, i) => (
                    <button 
                        key={i} 
                        onClick={() => setTheme(t)}
                        className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm text-gray-600 hover:border-purple-300 hover:bg-purple-50 transition-colors"
                    >
                        {t}
                    </button>
                ))}
            </div>
          </div>
        )}

        {/* LOADING ANIMATION */}
        {loading && !episode && (
            <div className="mt-20 flex flex-col items-center justify-center text-gray-400 animate-pulse">
                <PenTool size={64} className="mb-6 text-purple-300" />
                <p className="text-xl font-medium">Crafting characters...</p>
                <p className="text-sm mt-2">Writing funny dialogue...</p>
            </div>
        )}

        {/* RESULTS DASHBOARD */}
        {episode && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            {/* Title & Info */}
            <div className="text-center space-y-2">
                <h2 className="text-3xl font-black text-gray-900">"{episode.title}"</h2>
                <p className="text-indigo-600 font-medium bg-indigo-50 inline-block px-4 py-1 rounded-full">{episode.moral}</p>
            </div>

            {/* Characters Section */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                 <div className="h-px bg-gray-200 flex-1"></div>
                 <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest">The Cast</h3>
                 <div className="h-px bg-gray-200 flex-1"></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {episode.characters.map((char, idx) => (
                  <CharacterCard key={idx} character={char} onUpdate={updateCharacter} />
                ))}
              </div>
            </section>

            {/* Script / Storyboard Section */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                 <div className="h-px bg-gray-200 flex-1"></div>
                 <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest">Storyboard & Scenes</h3>
                 <div className="h-px bg-gray-200 flex-1"></div>
              </div>
              
              <div className="space-y-6">
                {episode.scenes.map((scene) => (
                    <SceneCard 
                        key={scene.id} 
                        scene={scene} 
                        characters={episode.characters}
                        onUpdate={updateScene} 
                    />
                ))}
              </div>
            </section>

            {/* Footer Message */}
            <div className="text-center py-12 text-gray-400 text-sm">
                Generated with Gemini 2.5 Flash (Script), Gemini 3 Pro (Images), Veo (Video), and Gemini TTS.
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;
