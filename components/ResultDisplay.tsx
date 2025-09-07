import React from 'react';

interface ResultDisplayProps {
  originalImageUrl: string | null;
  organizedImageB64?: string | null;
  organizedText?: string | null;
  onImageClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
  focusPoints?: { x: number; y: number }[];
  isInteractive: boolean;
}

const ImageCard: React.FC<{
    title: string;
    imageUrl?: string | null;
    placeholderText: string;
    children?: React.ReactNode;
    onImageClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
    focusPoints?: { x: number; y: number }[];
    isInteractive: boolean;
}> = ({ title, imageUrl, placeholderText, children, onImageClick, focusPoints, isInteractive }) => (
    <div className="bg-gray-800/50 rounded-2xl shadow-xl overflow-hidden flex flex-col backdrop-blur-sm border border-gray-700">
        <h2 className="text-center text-2xl font-bold py-4 bg-gray-900/50">{title}</h2>
        <div className="p-4 flex-grow flex items-center justify-center">
            {imageUrl ? (
                 <div
                    role={isInteractive ? "button" : "img"}
                    aria-label={isInteractive ? "Select focus area" : title}
                    className={`relative ${isInteractive ? 'cursor-pointer' : ''}`}
                    onClick={isInteractive ? onImageClick : undefined}
                >
                    <img src={imageUrl} alt={title} className="max-w-full max-h-[60vh] object-contain rounded-lg" />
                    {focusPoints && isInteractive && focusPoints.map((point, index) => (
                        <div
                            key={index}
                            className="absolute rounded-full w-6 h-6 bg-indigo-500/80 border-2 border-white shadow-lg pointer-events-none"
                            style={{
                                top: `calc(${point.y * 100}% - 12px)`,
                                left: `calc(${point.x * 100}% - 12px)`,
                            }}
                            aria-hidden="true"
                        />
                    ))}
                </div>
            ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500 aspect-square">
                    {placeholderText}
                </div>
            )}
        </div>
        {children}
    </div>
);


const ResultDisplay: React.FC<ResultDisplayProps> = ({ originalImageUrl, organizedImageB64, organizedText, onImageClick, focusPoints, isInteractive }) => {
  const organizedImageUrl = organizedImageB64 ? `data:image/png;base64,${organizedImageB64}` : null;

  const changesList = organizedText
    ? organizedText.split('\n').map(line => line.replace(/^[-*]\s*/, '').trim()).filter(Boolean)
    : [];

  return (
    <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">
      <ImageCard 
        title="Before"
        imageUrl={originalImageUrl}
        placeholderText="Original image will be shown here."
        onImageClick={onImageClick}
        focusPoints={focusPoints}
        isInteractive={isInteractive}
      />
      <ImageCard title="After" imageUrl={organizedImageUrl} placeholderText="Your organized image will appear here." isInteractive={false}>
        {changesList.length > 0 && (
          <div className="p-4 border-t border-gray-700 bg-gray-900/50">
            <h3 className="font-bold text-lg mb-2 text-gray-200">What I Organized:</h3>
            <ul className="list-disc list-inside space-y-1 text-gray-300">
              {changesList.map((change, index) => (
                <li key={index}>{change}</li>
              ))}
            </ul>
          </div>
        )}
      </ImageCard>
    </div>
  );
};

export default ResultDisplay;