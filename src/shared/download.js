// All browser exports share attachment handling and delayed object-URL cleanup.
export function downloadFile(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // Let the browser start reading the file before releasing its URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
