import React, { useState } from 'react';
import { Character } from '../types';
import { generateCharacterImage } from '../services/gemini';
import { User, Sparkles, Loader2, Image as ImageIcon } from 'lucide-react';

interface CharacterCardProps {
  character: Character;
  onUpdate: (updatedChar: Character) => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({ character, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateImage = async () => {
    // Check for Paid Key requirement (simulated check as Veo usually triggers this, but high-res image might too)
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await window.aistudio.openSelectKey();
        }
    }

    setLoading(true);
    setError(null);
    try {
      const imageUrl = await generateCharacterImage(character);
      onUpdate({ ...character, imageUrl });
    } catch (err) {
      setError("Failed to gen image");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 flex flex-col h-full transform hover:scale-[1.02] transition-transform duration-200">
      <div className="relative h-64 bg-gray-200 flex items-center justify-center overflow-hidden">
        {character.imageUrl ? (
          <img src={character.imageUrl} alt={character.name} className="w-full h-full object-cover" />
        ) : (
          <div className="text-gray-400 flex flex-col items-center">
            <User size={48} />
            <span className="text-sm mt-2">No Image</span>
          </div>
        )}
        
        {loading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
            <Loader2 className="animate-spin mr-2" /> Generating...
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-xl font-bold text-gray-800">{character.name} <span className="text-sm font-normal text-gray-500">({character.age}y)</span></h3>
        <p className="text-purple-600 text-sm font-medium mb-2">{character.role}</p>
        
        <div className="space-y-2 text-sm text-gray-600 flex-1">
          <p><strong className="text-gray-800">Traits:</strong> {character.personality}</p>
          <p><strong className="text-gray-800">Funny:</strong> {character.funnyTrait}</p>
          <p className="text-xs text-gray-400 mt-2 line-clamp-3 italic">{character.appearance}</p>
        </div>

        <button
          onClick={handleGenerateImage}
          disabled={loading}
          className="mt-4 w-full py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 flex items-center justify-center font-semibold text-sm transition-colors"
        >
            {character.imageUrl ? <><Sparkles size={16} className="mr-2"/> Regenerate 3D Look</> : <><ImageIcon size={16} className="mr-2"/> Generate 3D Look</>}
        </button>
        {error && <p className="text-red-500 text-xs mt-2 text-center">{error}</p>}
      </div>
    </div>
  );
};
