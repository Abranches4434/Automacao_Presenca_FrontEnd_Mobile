// Datas vêm do back como "2026-11-05T19:03:12" (horário local, sem fuso). Fatiamos o texto para evitar bugs de fuso.
export const fmtData = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export const fmtHora = (iso: string) => iso.slice(11, 19); // HH:mm:ss
export const fmtHM = (iso: string) => iso.slice(11, 16);   // HH:mm
