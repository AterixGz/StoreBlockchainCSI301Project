import { BrowserProvider, Contract, formatEther, parseEther } from "ethers";

// Toggle to false once MarketplaceEscrow is deployed and CONTRACT_ADDRESS is updated
export const USE_MOCK = false;
export const CONTRACT_ADDRESS = "0x3aD8307AC44cfEc75669aD969d3a869050A2bC68";
export const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111

export const CONTRACT_ABI = [
  "function listProduct(string name, string description, string ipfsHash, uint256 price)",
  "function buyProduct(uint256 productId) payable",
  "function markAsShipped(uint256 productId)",
  "function confirmDelivery(uint256 productId)",
  "function submitReview(uint256 productId, uint8 rating, string comment)",
  "function getAllProducts() view returns (tuple(uint256 id, string name, string description, string ipfsHash, uint256 price, address seller, address buyer, uint8 status)[])",
  "function getProductReviews(uint256 productId) view returns (tuple(address reviewer, uint8 rating, string comment, uint256 timestamp)[])",
];

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

// Product statuses: 0 = Available, 1 = Paid (In Escrow), 2 = Shipped, 3 = Delivered
let mockProducts = [
  {
    id: 1,
    name: "Minimalist Mechanical Keyboard",
    description: "Wireless 75% hot-swappable aluminum mechanical keyboard in matte white.",
    ipfsHash: "QmPlaceholderKeyboardHash001",
    price: parseEther("0.045").toString(),
    seller: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    buyer: ZERO_ADDRESS,
    status: 0,
  },
  {
    id: 2,
    name: "Studio Monitor Headphones",
    description: "Open-back reference headphones with braided cable and carrying case.",
    ipfsHash: "QmPlaceholderHeadphonesHash002",
    price: parseEther("0.08").toString(),
    seller: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    buyer: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    status: 2,
  },
  {
    id: 3,
    name: "Ceramic Pour-Over Dripper",
    description: "Hand-glazed matte white ceramic coffee dripper with wooden stand.",
    ipfsHash: "QmPlaceholderCoffeeHash003",
    price: parseEther("0.015").toString(),
    seller: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    buyer: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    status: 3,
  },
];

let mockReviews = {
  3: [
    {
      reviewer: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
      rating: 5,
      comment: "Arrived safely in great packaging. Escrow release was seamless.",
      timestamp: Math.floor(Date.now() / 1000) - 86400,
    },
  ],
};

function requireEthereum() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask is not installed. Please install MetaMask to continue.");
  }
  return window.ethereum;
}

async function ensureSepoliaNetwork(ethereum) {
  const currentChainId = await ethereum.request({ method: "eth_chainId" });
  if (currentChainId?.toLowerCase() === SEPOLIA_CHAIN_ID) {
    return;
  }

  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID }],
    });
  } catch (switchError) {
    if (switchError?.code === 4902) {
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: SEPOLIA_CHAIN_ID,
            chainName: "Sepolia Test Network",
            nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://rpc.sepolia.org"],
            blockExplorerUrls: ["https://sepolia.etherscan.io"],
          },
        ],
      });
    } else {
      throw switchError;
    }
  }
}

async function getActiveAddress() {
  if (typeof window !== "undefined" && window.ethereum) {
    const accounts = await window.ethereum.request({ method: "eth_accounts" });
    if (accounts && accounts.length > 0) {
      return accounts[0];
    }
  }
  return "0x90F79bf6EB2c4f870365E785982E1f101E93b906";
}

async function getContract(withSigner = false) {
  const ethereum = requireEthereum();
  await ensureSepoliaNetwork(ethereum);
  const provider = new BrowserProvider(ethereum);

  if (withSigner) {
    const signer = await provider.getSigner();
    return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  }
  return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
}

function normalizeProduct(product) {
  return {
    id: Number(product.id),
    name: product.name,
    description: product.description,
    ipfsHash: product.ipfsHash,
    price: product.price.toString(),
    seller: product.seller,
    buyer: product.buyer,
    status: Number(product.status),
  };
}

function normalizeReview(review) {
  return {
    reviewer: review.reviewer,
    rating: Number(review.rating),
    comment: review.comment,
    timestamp: Number(review.timestamp),
  };
}

/**
 * Connects MetaMask, switches to Sepolia if needed, and returns { address, balance }.
 */
export async function connectWallet() {
  const ethereum = requireEthereum();
  const accounts = await ethereum.request({ method: "eth_requestAccounts" });
  if (!accounts || accounts.length === 0) {
    throw new Error("No MetaMask account authorized.");
  }

  await ensureSepoliaNetwork(ethereum);

  const provider = new BrowserProvider(ethereum);
  const address = accounts[0];
  const rawBalance = await provider.getBalance(address);
  const balance = Number(formatEther(rawBalance)).toFixed(4);

  return { address, balance };
}

/**
 * Fetches the Sepolia ETH balance for a connected address.
 */
export async function getWalletBalance(address) {
  if (!address || typeof window === "undefined" || !window.ethereum) {
    return "0.0000";
  }
  const provider = new BrowserProvider(window.ethereum);
  const rawBalance = await provider.getBalance(address);
  return Number(formatEther(rawBalance)).toFixed(4);
}

/**
 * Returns all marketplace products.
 */
export async function getAllProducts() {
  if (USE_MOCK) {
    return mockProducts.map((product) => ({ ...product }));
  }

  const contract = await getContract(false);
  const products = await contract.getAllProducts();
  return products.map(normalizeProduct);
}

/**
 * Lists a new product with price converted from ETH to Wei.
 */
export async function listProduct(name, description, ipfsHash, priceInEth) {
  const priceInWei = parseEther(String(priceInEth));

  if (USE_MOCK) {
    const seller = await getActiveAddress();
    const newProduct = {
      id: mockProducts.length > 0 ? Math.max(...mockProducts.map((p) => p.id)) + 1 : 1,
      name,
      description,
      ipfsHash,
      price: priceInWei.toString(),
      seller,
      buyer: ZERO_ADDRESS,
      status: 0,
    };
    mockProducts = [...mockProducts, newProduct];
    return { ...newProduct };
  }

  const contract = await getContract(true);
  const tx = await contract.listProduct(name, description, ipfsHash, priceInWei);
  return await tx.wait();
}

/**
 * Purchases a product by sending exact Wei value into escrow.
 */
export async function buyProduct(productId, priceInWei) {
  if (USE_MOCK) {
    const buyer = await getActiveAddress();
    mockProducts = mockProducts.map((product) =>
      product.id === Number(productId)
        ? { ...product, buyer, status: 1 }
        : product
    );
    return { productId: Number(productId), buyer, status: 1 };
  }

  const contract = await getContract(true);
  const tx = await contract.buyProduct(productId, { value: priceInWei });
  return await tx.wait();
}

/**
 * Marks a purchased product as shipped (seller action).
 */
export async function markAsShipped(productId) {
  if (USE_MOCK) {
    mockProducts = mockProducts.map((product) =>
      product.id === Number(productId) ? { ...product, status: 2 } : product
    );
    return { productId: Number(productId), status: 2 };
  }

  const contract = await getContract(true);
  const tx = await contract.markAsShipped(productId);
  return await tx.wait();
}

/**
 * Confirms delivery and releases escrow funds to the seller (buyer action).
 */
export async function confirmDelivery(productId) {
  if (USE_MOCK) {
    mockProducts = mockProducts.map((product) =>
      product.id === Number(productId) ? { ...product, status: 3 } : product
    );
    return { productId: Number(productId), status: 3 };
  }

  const contract = await getContract(true);
  const tx = await contract.confirmDelivery(productId);
  return await tx.wait();
}

/**
 * Submits an on-chain review for a delivered product.
 */
export async function submitReview(productId, rating, comment) {
  if (USE_MOCK) {
    const reviewer = await getActiveAddress();
    const id = Number(productId);
    const entry = {
      reviewer,
      rating: Number(rating),
      comment,
      timestamp: Math.floor(Date.now() / 1000),
    };
    mockReviews[id] = [...(mockReviews[id] || []), entry];
    return entry;
  }

  const contract = await getContract(true);
  const tx = await contract.submitReview(productId, rating, comment);
  return await tx.wait();
}

/**
 * Retrieves all reviews for a given productId.
 */
export async function getProductReviews(productId) {
  if (USE_MOCK) {
    return (mockReviews[Number(productId)] || []).map((review) => ({ ...review }));
  }

  const contract = await getContract(false);
  const reviews = await contract.getProductReviews(productId);
  return reviews.map(normalizeReview);
}

export const web3Service = {
  USE_MOCK,
  CONTRACT_ADDRESS,
  SEPOLIA_CHAIN_ID,
  CONTRACT_ABI,
  connectWallet,
  getWalletBalance,
  getAllProducts,
  listProduct,
  buyProduct,
  markAsShipped,
  confirmDelivery,
  submitReview,
  getProductReviews,
};

export default web3Service;
