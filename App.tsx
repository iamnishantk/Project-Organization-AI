import React, { useState, useCallback, useMemo, useEffect } from 'react';
import Header from './components/Header';
import ImageUploader from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import Loader from './components/Loader';
import { organizeImageWithGemini } from './services/geminiService';
import { fileToBase64, drawMarkersOnImage } from './utils/imageUtils';
import { UndoIcon, RedoIcon } from './components/icons';

interface OrganizedResult {
  imageB64?: string;
  text?: string;
}

const styles = [
    { name: 'Standard', description: 'A clean and classic tidy-up.' },
    { name: 'Minimalist', description: 'Less is more. Focus on essentials.' },
    { name: 'Bohemian', description: 'Earthy, eclectic, and relaxed vibe.' },
    { name: 'Modern', description: 'Clean lines and simple forms.' },
];

function App() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [organizedResult, setOrganizedResult] = useState<OrganizedResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  
  // State management for undo/redo functionality
  const [history, setHistory] = useState<{ x: number; y: number }[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  
  const [imageWithMarkerData, setImageWithMarkerData] = useState<{ base64: string; mimeType: string } | null>(null);

  const focusPoints = useMemo(() => history[historyIndex] || [], [history, historyIndex]);

  const originalObjectUrl = useMemo(() => {
    if (originalFile) {
      return URL.createObjectURL(originalFile);
    }
    return null;
  }, [originalFile]);

  const displayImageUrl = useMemo(() => {
    if (imageWithMarkerData) {
      return `data:${imageWithMarkerData.mimeType};base64,${imageWithMarkerData.base64}`;
    }
    return originalObjectUrl;
  }, [originalObjectUrl, imageWithMarkerData]);


  useEffect(() => {
    // Clean up the object URL when the component unmounts or the file changes
    return () => {
      if (originalObjectUrl) {
        URL.revokeObjectURL(originalObjectUrl);
      }
    };
  }, [originalObjectUrl]);
  
  const isInteractive = !isLoading && !organizedResult;

  // Effect to draw markers whenever focusPoints change due to user action, undo, or redo.
  useEffect(() => {
    if (!originalFile || !isInteractive) return;

    if (focusPoints.length > 0) {
      drawMarkersOnImage(originalFile, focusPoints)
        .then(setImageWithMarkerData)
        .catch(err => {
          const errorMessage = err instanceof Error ? err.message : 'Could not update markers on image.';
          setError(errorMessage);
        });
    } else {
      setImageWithMarkerData(null); // Clear markers if there are no points
    }
  }, [focusPoints, originalFile, isInteractive]);

  const updateHistory = useCallback((newPoints: { x: number, y: number }[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newPoints);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const handleImageUpload = (file: File) => {
    setOriginalFile(file);
    setOrganizedResult(null);
    setError(null);
    setSelectedStyle(null);
    setHistory([[]]);
    setHistoryIndex(0);
    setImageWithMarkerData(null);
  };

  const handleImageClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!originalFile || !isInteractive) return;

    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    
    const newPoint = { x, y };
    const updatedPoints = [...focusPoints, newPoint];
    updateHistory(updatedPoints);

  }, [originalFile, isInteractive, focusPoints, updateHistory]);

  const handleOrganize = useCallback(async () => {
    if (!originalFile || !selectedStyle) return;

    setIsLoading(true);
    setError(null);
    setOrganizedResult(null);

    try {
      const imageData = imageWithMarkerData ?? await fileToBase64(originalFile);
      const focusInstruction = focusPoints.length > 0 ? "Focus on marked areas" : "";
      
      const result = await organizeImageWithGemini(imageData.base64, imageData.mimeType, selectedStyle, focusInstruction);
      setOrganizedResult(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(errorMessage);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [originalFile, selectedStyle, focusPoints, imageWithMarkerData]);

  const handleReset = () => {
    setOriginalFile(null);
    setOrganizedResult(null);
    setError(null);
    setIsLoading(false);
    setSelectedStyle(null);
    setHistory([[]]);
    setHistoryIndex(0);
    setImageWithMarkerData(null);
  };

  const handleClearPoints = () => {
    if (focusPoints.length > 0) {
      updateHistory([]);
    }
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
    }
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <Header />
        <main className="mt-8">
          {!originalFile && <ImageUploader onImageUpload={handleImageUpload} />}
          
          {originalFile && (
            <div className="flex flex-col items-center gap-8">
              {error && (
                <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative w-full max-w-4xl text-center">
                  <strong className="font-bold">Error:</strong>
                  <span className="block sm:inline ml-2">{error}</span>
                </div>
              )}
              
              <ResultDisplay
                originalImageUrl={displayImageUrl}
                organizedImageB64={organizedResult?.imageB64}
                organizedText={organizedResult?.text}
                onImageClick={handleImageClick}
                focusPoints={focusPoints}
                isInteractive={isInteractive}
              />

              {!isLoading && !organizedResult && (
                 <div className="w-full max-w-4xl text-center flex flex-col items-center">
                    <h2 className="text-xl font-bold text-gray-200 mb-4">Choose an Organization Style</h2>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                        {styles.map((style) => (
                        <button
                            key={style.name}
                            onClick={() => setSelectedStyle(style.name)}
                            className={`p-4 rounded-lg transition-all duration-200 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-opacity-50 ${
                            selectedStyle === style.name
                                ? 'bg-indigo-600 text-white shadow-lg border-2 border-indigo-400 focus:ring-indigo-400'
                                : 'bg-gray-700 text-gray-200 hover:bg-gray-600 border-2 border-transparent focus:ring-gray-500'
                            }`}
                        >
                            <h3 className="font-bold text-lg">{style.name}</h3>
                            <p className="text-sm opacity-80">{style.description}</p>
                        </button>
                        ))}
                    </div>

                    {selectedStyle && (
                      <div className="w-full max-w-2xl mt-8 p-4 bg-gray-800/50 rounded-lg">
                          <p className="text-lg font-medium text-gray-200">
                              Now, click on the 'Before' image to select focus areas.
                          </p>
                          <p className="mt-1 text-sm text-gray-400">This step is optional. You can click multiple times to mark several objects for the AI to prioritize.</p>
                      </div>
                    )}
                </div>
              )}

              {isLoading && <Loader />}

              <div className="flex flex-col items-center gap-4 mt-4 w-full">
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleOrganize}
                    disabled={isLoading || !selectedStyle}
                    className="bg-indigo-600 text-white font-bold py-3 px-8 rounded-full hover:bg-indigo-500 disabled:bg-indigo-800 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300 ease-in-out shadow-lg transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-indigo-400 focus:ring-opacity-50"
                  >
                    {isLoading ? 'Organizing...' : '✨ Organize My Space'}
                  </button>
                  <button
                    onClick={handleReset}
                    className="bg-gray-700 text-gray-200 font-bold py-3 px-8 rounded-full hover:bg-gray-600 transition-colors duration-300 ease-in-out shadow-lg transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-500 focus:ring-opacity-50"
                  >
                    Start Over
                  </button>
                </div>
                {isInteractive && history.length > 1 && (
                  <div className="flex items-center gap-2 mt-4 p-1.5 bg-gray-800 rounded-full shadow-md">
                    <button onClick={handleUndo} disabled={!canUndo} className="flex items-center gap-2 font-semibold text-sm py-2 px-4 rounded-full disabled:opacity-50 disabled:cursor-not-allowed bg-gray-700 hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400" aria-label="Undo last point">
                      <UndoIcon className="w-5 h-5" />
                      Undo
                    </button>
                    <button onClick={handleRedo} disabled={!canRedo} className="flex items-center gap-2 font-semibold text-sm py-2 px-4 rounded-full disabled:opacity-50 disabled:cursor-not-allowed bg-gray-700 hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400" aria-label="Redo last point">
                      <RedoIcon className="w-5 h-5" />
                      Redo
                    </button>
                    {focusPoints.length > 0 && (
                      <>
                        <div className="w-px h-6 bg-gray-600 mx-1"></div>
                        <button onClick={handleClearPoints} className="font-semibold text-sm py-2 px-4 rounded-full bg-red-800 hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500">
                          Clear All
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;