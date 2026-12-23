const MAX_WIDTH = 1200;

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${word}`).width <= maxWidth) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

/** Draw the captions onto the picture so a meme can be stored as one image file. */
export async function renderMemeImage(src: string, top: string, bottom: string): Promise<File> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();

  const scale = Math.min(1, MAX_WIDTH / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const size = Math.max(16, Math.round(canvas.width / 18));
  const lineHeight = size * 1.5;
  ctx.font = `bold ${size}px Arial, Kalpurush, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const drawBlock = (text: string, atBottom: boolean) => {
    const lines = wrapLines(ctx, text, canvas.width * 0.9);
    if (lines.length === 0) return;
    const height = lines.length * lineHeight;
    const y = atBottom ? canvas.height - height : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(0, y, canvas.width, height);
    ctx.fillStyle = '#ffffff';
    lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, y + lineHeight * (i + 0.5)));
  };
  drawBlock(top, false);
  drawBlock(bottom, true);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.88)
  );
  if (!blob) throw new Error('Could not export the meme image.');
  return new File([blob], 'meme.jpg', { type: 'image/jpeg' });
}
