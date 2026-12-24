const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 200 * 1024;

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não consegui abrir essa foto."));
    };
    image.src = url;
  });
}

function dataUrlBytes(dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.ceil((base64.length * 3) / 4);
}

export async function fileToAvatarDataUrl(file: File) {
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new Error("Use uma foto JPEG, PNG ou WebP.");
  }

  const image = await loadImage(file);
  const size = Math.min(image.naturalWidth, image.naturalHeight);
  if (size < 1) {
    throw new Error("Essa foto chegou vazia. Tente outra.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Não consegui preparar a foto.");
  }

  const sx = (image.naturalWidth - size) / 2;
  const sy = (image.naturalHeight - size) / 2;
  context.drawImage(image, sx, sy, size, size, 0, 0, 256, 256);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  if (dataUrlBytes(dataUrl) > MAX_BYTES) {
    throw new Error("A foto precisa ter no máximo 200 KB depois de compactar.");
  }
  return dataUrl;
}
