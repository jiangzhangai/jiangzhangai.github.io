import { PIECES_CODE, PIECES_EN_CODE } from "./playlist-pieces.js";

const decodePlaylist = (code) => {
  const key = new TextEncoder().encode("jiangzhang.ca/dao");
  const bytes = Uint8Array.from(atob(code), (c, i) => c.charCodeAt(0) ^ key[i % key.length]);
  return JSON.parse(new TextDecoder().decode(bytes));
};

const PIECES_ZH = decodePlaylist(PIECES_CODE);
const PIECES_EN = decodePlaylist(PIECES_EN_CODE);

export { PIECES_ZH, PIECES_EN };
