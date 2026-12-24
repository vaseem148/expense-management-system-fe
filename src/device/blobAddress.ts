/** An address that an image can show. React Native has no object URLs that images understand, so the bytes go into the address. */
export function addressOf(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The picture cannot be read'));
    reader.readAsDataURL(file);
  });
}

export function release(_address: string): void {}
