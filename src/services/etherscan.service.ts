import axios from 'axios';
import { env } from '../config/env.js';

const baseUrl = 'https://api.etherscan.io/api';

export const fetchEtherscanTrace = async (address: string): Promise<unknown> => {
  if (!env.etherscanApiKey || env.etherscanApiKey.includes('replace')) {
    return {
      warning: 'ETHERSCAN_API_KEY missing. Configure it in backend/.env for live tracing.',
      address,
      balanceWei: null,
      transactions: [],
      tokenTransfers: [],
      blockchair: `https://blockchair.com/ethereum/address/${address}`,
    };
  }

  const [balanceRes, txRes, tokenRes] = await Promise.all([
    axios.get(baseUrl, {
      params: {
        module: 'account',
        action: 'balance',
        address,
        tag: 'latest',
        apikey: env.etherscanApiKey,
      },
      timeout: 12000,
    }),
    axios.get(baseUrl, {
      params: {
        module: 'account',
        action: 'txlist',
        address,
        startblock: 0,
        endblock: 99999999,
        page: 1,
        offset: 25,
        sort: 'desc',
        apikey: env.etherscanApiKey,
      },
      timeout: 12000,
    }),
    axios.get(baseUrl, {
      params: {
        module: 'account',
        action: 'tokentx',
        address,
        page: 1,
        offset: 25,
        sort: 'desc',
        apikey: env.etherscanApiKey,
      },
      timeout: 12000,
    }),
  ]);

  return {
    address,
    balanceWei: balanceRes.data?.result,
    transactions: txRes.data?.result ?? [],
    tokenTransfers: tokenRes.data?.result ?? [],
    blockchair: `https://blockchair.com/ethereum/address/${address}`,
  };
};