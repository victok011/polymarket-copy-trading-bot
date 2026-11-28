export interface userInfo {
  _id?: string;
  name?: string;
  wallet?: string;
  avatar?: string;
  isLedger?: boolean;
  [key: string]: any;
}

export interface msgInfo {
  _id?: string;
  coinId?: string;
  sender?: userInfo | string;
  content?: string;
  reply?: msgInfo;
  date?: string;
  [key: string]: any;
}

export interface coinInfo {
  _id?: string;
  name?: string;
  ticker?: string;
  description?: string;
  token?: string;
  url?: string;
  creator?: userInfo | string;
  decimals?: number;
  tokenReserves?: number;
  lamportReserves?: number;
  progressMcap?: number;
  date?: string;
  limit?: number;
  bondingCurve?: boolean;
  [key: string]: any;
}

export interface replyInfo {
  coinId?: string;
  sender?: string;
  msg?: string;
  img?: string;
  [key: string]: any;
}

export interface tradeInfo {
  _id?: string;
  coinId?: string;
  holder?: userInfo | string;
  time?: string;
  tokenAmount?: number;
  lamportAmount?: number;
  swapDirection?: number;
  price?: number;
  tx?: string;
  [key: string]: any;
}
