import React, { useState } from 'react';
import { Scene, Character, DialogueLine } from '../types';
import { generateSceneVideo, generateSpeech } from '../services/gemini';
import { Play, Video, Loader2, Music, Film } from 'lucide-react';

interface SceneCardProps {
  scene: Scene;
  characters: Character[];
  onUpdate: (updatedScene: Scene) => void;
}

export const SceneCard: React.FC<SceneCardProps> = ({ scene, characters, onUpdate }) => {
  const [videoLoading, setVideoLoading] = useState(false);
  const [playingAudio, setPlayingAudio] = useState<number | null>(null); // Index of dialogue playing
  const [audioError, setAudioError] = useState<string | null>(null);

  const handleGenerateVideo = async () => {
    if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            try {
                await window.aistudio.openSelectKey();
            } catch (e) {
                console.error("Key selection failed/cancelled", e);
                return;
            }
        }
    }

    setVideoLoading(true);
    onUpdate({ ...scene, isGeneratingVideo: true });
    
    try {
      const url = await generateSceneVideo(scene.visualDescription);
      onUpdate({ ...scene, videoUrl: url, isGeneratingVideo: false });
    } catch (err) {
      console.error(err);
      onUpdate({ ...scene, isGeneratingVideo: false });
      alert("Video generation failed. Please try again.");
    } finally {
      setVideoLoading(false);
    }
  };

  const playDialogue = async (line: DialogueLine, index: number) => {
    if (playingAudio !== null) return; // Prevent overlapping

    setPlayingAudio(index);
    setAudioError(null);

    try {
      // Find character voice
      const char = characters.find(c => c.name === line.characterName);
      const voice = char?.voiceId || 'Puck';

      const audioBuffer = await generateSpeech(line.text, voice);
      
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = ctx.createBufferSource();
      const decodedBuffer = await ctx.decodeAudioData(audioBuffer);
      source.buffer = decodedBuffer;
      source.connect(ctx.destination);
      source.onended = () => setPlayingAudio(null);
      source.start(0);

    } catch (e) {
      console.error(e);
      setAudioError("TTS Failed");
      setPlayingAudio(null);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Left: Script & Info */}
        <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
                <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">Scene {scene.id}</span>
                <span className="text-gray-400 text-sm font-mono">{scene.duration}</span>
            </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">{scene.title}</h3>
          
          <div className="mb-4 p-4 bg-gray-50 rounded-lg text-sm text-gray-600 border-l-4 border-purple-400">
            <p className="mb-2"><strong className="text-gray-900">Visuals:</strong> {scene.visualDescription}</p>
            <p className="mb-2"><strong className="text-gray-900">Audio/SFX:</strong> {scene.soundNotes}</p>
            <p><strong className="text-gray-900">Animation:</strong> {scene.animationNotes}</p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Dialogue</h4>
            {scene.dialogueScript.map((line, idx) => (
              <div key={idx} className="flex items-start gap-3 group">
                <button 
                    onClick={() => playDialogue(line, idx)}
                    disabled={playingAudio !== null}
                    className={`mt-1 p-1.5 rounded-full transition-colors ${playingAudio === idx ? 'bg-green-100 text-green-600 animate-pulse' : 'bg-gray-100 text-gray-400 hover:text-purple-600 hover:bg-purple-50'}`}
                >
                    {playingAudio === idx ? <Music size={12} /> : <Play size={12} fill="currentColor" />}
                </button>
                <div className="text-sm">
                  <span className="font-bold text-indigo-600 mr-2">{line.characterName}:</span>
                  <span className="text-gray-800">{line.text}</span>
                  {line.action && <span className="block text-xs text-gray-500 italic mt-0.5">({line.action})</span>}
                </div>
              </div>
            ))}
            {audioError && <p className="text-red-500 text-xs">{audioError}</p>}
          </div>
        </div>

        {/* Right: Media Preview */}
        <div className="w-full md:w-80 flex flex-col gap-4">
          <div className="aspect-video bg-black/90 rounded-lg overflow-hidden relative group">
            {scene.videoUrl ? (
              <video 
                src={scene.videoUrl} 
                controls 
                className="w-full h-full object-contain" 
                poster="https://placehold.co/600x400/1a1a1a/FFF?text=Generated+Scene"
              />
            ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 p-4 text-center">
                    <Film size={40} className="mb-2 opacity-20" />
                    <p className="text-xs">No video generated yet.</p>
                </div>
            )}
            
            {videoLoading && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white z-10">
                <Loader2 size={32} className="animate-spin mb-2 text-purple-400" />
                <span className="text-sm font-medium">Rendering Scene...</span>
                <span className="text-xs text-gray-400 mt-1">This takes ~1-2 mins</span>
              </div>
            )}
          </div>

          <button
            onClick={handleGenerateVideo}
            disabled={videoLoading || !!scene.videoUrl}
            className={`w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all
                ${scene.videoUrl 
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:shadow-lg hover:from-purple-500 hover:to-indigo-500'
                }`}
          >
            {scene.videoUrl ? 'Video Ready' : (videoLoading ? 'Processing...' : <><Video size={18} /> Generate Preview (Veo)</>)}
          </button>
          {!scene.videoUrl && !videoLoading && (
             <p className="text-xs text-center text-gray-400">Uses Veo model. Requires wait time.</p>
          )}
        </div>
      </div>
    </div>
  );
};
