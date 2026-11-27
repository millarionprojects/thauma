const unit = value => Math.max(0, Math.min(1, value));

// Apply the wax finish to the cropped envelope photograph before its layers are built.
export function tintIvorySeal(canvas) {
  const context = canvas.getContext('2d');
  const centerX = canvas.width * .501;
  const centerY = canvas.height * .573;
  const radiusX = canvas.width * .116;
  const radiusY = canvas.height * .198;
  const left = Math.floor(centerX - radiusX * 1.13);
  const top = Math.floor(centerY - radiusY * 1.13);
  const width = Math.ceil(centerX + radiusX * 1.13) - left;
  const height = Math.ceil(centerY + radiusY * 1.13) - top;
  const pixels = context.getImageData(left, top, width, height);
  const { data } = pixels;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const radius = Math.hypot((left + x - centerX) / radiusX, (top + y - centerY) / radiusY);
      const edge = unit((1.13 - radius) / .16);
      const offset = (y * width + x) * 4;
      const red = data[offset];
      const green = data[offset + 1];
      const blue = data[offset + 2];
      if (!edge || !data[offset + 3] || red <= green || green <= blue) continue;

      const lightness = (red + blue) / 510;
      const range = 1 - Math.abs(2 * lightness - 1);
      const saturation = (red - blue) / (255 * range);
      const coverage = edge * unit((saturation - .21) / .27) * unit((red - green - 8) / 24);
      const chroma = 255 * range * Math.min(.72, saturation * .91);
      const base = 255 * lightness - chroma / 2;
      data[offset] = red + coverage * (base + chroma - red);
      data[offset + 1] = green + coverage * (base - green);
      data[offset + 2] = blue + coverage * (base + chroma / 3 - blue);
    }
  }

  context.putImageData(pixels, left, top);
}
