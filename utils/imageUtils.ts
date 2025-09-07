export const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      if (!base64) {
        return reject(new Error("Failed to read file as Base64."));
      }
      resolve({ base64, mimeType: file.type });
    };
    reader.onerror = (error) => reject(error);
  });
};

export const drawMarkersOnImage = (
  file: File,
  points: { x: number; y: number }[]
): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const img = new Image();
      img.src = reader.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Could not get canvas context.'));
        }

        // Draw the original image
        ctx.drawImage(img, 0, 0);

        // Calculate a dynamic radius for the marker based on image size
        const radius = Math.max(10, img.width * 0.015);
        
        // Draw a marker for each point
        points.forEach(point => {
            // Draw the marker (a white outer circle and an indigo inner circle)
            // This design makes it visible on both light and dark backgrounds.
            ctx.beginPath();
            ctx.arc(point.x * img.width, point.y * img.height, radius, 0, 2 * Math.PI, false);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(point.x * img.width, point.y * img.height, radius * 0.6, 0, 2 * Math.PI, false);
            ctx.fillStyle = 'rgba(79, 70, 229, 0.95)'; // Indigo-600
            ctx.fill();
        });

        const dataUrl = canvas.toDataURL(file.type, 0.95); // Use high quality JPEG or original type
        const base64 = dataUrl.split(',')[1];
        if (!base64) {
          return reject(new Error("Failed to convert canvas to Base64."));
        }
        resolve({ base64, mimeType: file.type });
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};