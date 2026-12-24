/** Gives a file to the person: the browser puts it with the downloads. */
export async function saveFile(file: Blob, name: string): Promise<void> {
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Firefox still reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
}
