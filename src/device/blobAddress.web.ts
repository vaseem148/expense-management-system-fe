/** An address that an image can show. The browser keeps the bytes until the address is released. */
export const addressOf = async (file: Blob): Promise<string> => URL.createObjectURL(file);

export const release = (address: string): void => URL.revokeObjectURL(address);
