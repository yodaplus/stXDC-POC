# LayerZero OFT Cross-Chain Setup Guide

This document explains how we configured LayerZero for cross-chain token transfers and added a new chain (Hoodi).

---

## 1. Initial Configuration

### 1.1 LayerZero Config File

The main configuration file is `layerzero.config.ts`. It defines:

- **OFT Contracts** on each chain
- **Network Pathways** (which chains can talk to each other)
- **DVN Configuration** (validators)
- **Block Confirmations** (security level)

### 1.2 Hardhat Config

The `hardhat.config.ts` file defines:

- **Network endpoints** (RPC URLs)
- **Network IDs** (EndpointIds from LayerZero)
- **Deployer accounts** (private keys)

---

## 2. Initial Setup (Two Chains)

### Step 1: Define Networks in hardhat.config.ts

```typescript
networks: {
  base_sepolia: {
    eid: EndpointId.BASESEP_V2_TESTNET,     // 40245
    url: 'https://sepolia.base.org',
    accounts: [PRIVATE_KEY],
    oftAdapter: {
      tokenAddress: '0xF42cA0145eD6E5e9324ed0Af8E476C748FfFcef8'
    }
  },
  eth_sepolia: {
    eid: EndpointId.SEPOLIA_V2_TESTNET,    // 40161
    url: 'https://sepolia.infura.io/v3/...',
    accounts: [PRIVATE_KEY]
  }
}
```

### Step 2: Define Contracts in layerzero.config.ts

```typescript
const baseSepContract: OmniPointHardhat = {
  eid: EndpointId.BASESEP_V2_TESTNET,
  contractName: "MyOFTAdapter",
};

const ethSepoliaContract: OmniPointHardhat = {
  eid: EndpointId.SEPOLIA_V2_TESTNET,
  contractName: "MyOFT",
};
```

### Step 3: Define Pathways (Connections Between Chains)

```typescript
const pathways: TwoWayConfig[] = [
  [
    baseSepContract,
    ethSepoliaContract,
    [["LayerZero Labs"], []], // DVN validators
    [1, 1], // [A→B confirmations, B→A confirmations]
    [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS],
  ],
];
```

### Step 4: Deploy Contracts

### Using Custom lz:deploy Task (Recommended)

```bash
# Deploy to all networks
npx hardhat lz:deploy

# Deploy to specific network
npx hardhat lz:deploy --network eth_sepolia
npx hardhat lz:deploy --network base_sepolia
npx hardhat lz:deploy --network hoodi
```

### Using Standard Hardhat Deploy

```bash
npx hardhat deploy
npx hardhat deploy --network eth_sepolia
```

---

## 3. Adding a New Chain (Hoodi)

### Step 1: Add Network to hardhat.config.ts

```typescript
hoodi: {
  eid: EndpointId.HOODI_V2_TESTNET,    // 40449
  url: 'https://0xrpc.io/hoodi',
  accounts: [PRIVATE_KEY]
}
```

### Step 2: Add Contract Definition to layerzero.config.ts

```typescript
const hoodiContract: OmniPointHardhat = {
  eid: EndpointId.HOODI_V2_TESTNET,
  contractName: "MyOFT",
};
```

### Step 3: Add New Pathways

```typescript
const pathways: TwoWayConfig[] = [
  [baseSepContract, ethSepoliaContract, ...],  // Existing
  [baseSepContract, hoodiContract, ...],       // New: Base ↔ Hoodi
  [ethSepoliaContract, hoodiContract, ...],    // New: Sepolia ↔ Hoodi
];
```

### Step 4: Deploy to New Chain

```bash
npx hardhat lz:deploy --network hoodi
```

---

## 3.1 Detailed Guide: Adding Any New Network

This section explains how to add **any new blockchain** to your LayerZero setup.

### Finding the LayerZero EndpointId

Visit: [LayerZero Docs - Deployed Contracts](https://docs.layerzero.network/v2/developers/evm/technical-reference/deployed-contracts)

Find your network in the table and get its EndpointId. Common testnet chains:

| Chain            | EndpointId | RPC                                 |
| ---------------- | ---------- | ----------------------------------- |
| Arbitrum Sepolia | 40231      | https://sepolia-rpc.arbitrum.io/rpc |
| Optimism Sepolia | 40232      | https://sepolia.optimism.io         |
| Polygon Amoy     | 40243      | https://rpc-amoy.polygon.technology |
| Base Sepolia     | 40245      | https://sepolia.base.org            |
| Eth Sepolia      | 40161      | https://sepolia.infura.io/v3/...    |
| Hoodi            | 40449      | https://0xrpc.io/hoodi              |

### Example: Adding Arbitrum Sepolia

#### Step 1: Add Network to hardhat.config.ts

Open `hardhat.config.ts` and add your network in the `networks` section:

```typescript
const config: HardhatUserConfig = {
    // ... other config ...
    networks: {
        base_sepolia: { ... },  // existing
        eth_sepolia: { ... },   // existing
        hoodi: { ... },         // existing

        // NEW NETWORK:
        arbitrum_sepolia: {
            eid: EndpointId.ARB_SEPOLIA_V2_TESTNET,
            url: 'https://sepolia-rpc.arbitrum.io/rpc',
            accounts,
            // OPTIONAL: If deploying an OFT Adapter instead of native OFT
            // oftAdapter: {
            //     tokenAddress: '0x...',  // address of existing ERC20 token
            // }
        },
    },
}
```

**Notes:**

- `eid`: EndpointId from LayerZero (use exact constant from imports)
- `url`: RPC endpoint for the network
- `accounts`: Uses accounts from MNEMONIC or PRIVATE_KEY
- `oftAdapter`: Only required if wrapping an existing ERC20 token

#### Step 2: Add Contract Definition to layerzero.config.ts

Open `layerzero.config.ts` and add a contract definition:

```typescript
// New contract definition
const arbitrumSepContract: OmniPointHardhat = {
  eid: EndpointId.ARB_SEPOLIA_V2_TESTNET,
  contractName: "MyOFT", // or 'MyOFTAdapter' if wrapping existing token
};
```

#### Step 3: Add Pathways (Connections to Other Chains)

In `layerzero.config.ts`, update the `pathways` array to connect your new network:

```typescript
const pathways: TwoWayConfig[] = [
  // Existing pathway (don't remove)
  [
    baseSepContract,
    ethSepoliaContract,
    [["LayerZero Labs"], []],
    [1, 1],
    [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS],
  ],

  // NEW: Connect Arbitrum to Base
  [
    baseSepContract, // Chain A
    arbitrumSepContract, // Chain B (new)
    [["LayerZero Labs"], []], // DVNs
    [1, 1], // confirmations
    [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS],
  ],

  // NEW: Connect Arbitrum to Eth Sepolia
  [
    ethSepoliaContract, // Chain A
    arbitrumSepContract, // Chain B (new)
    [["LayerZero Labs"], []], // DVNs
    [1, 1], // confirmations
    [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS],
  ],
];
```

**Important:**

- Add **one pathway for EACH connection** you want
- Pathways are **bidirectional** (A↔B enables transfers both ways)
- Order: `[contractA, contractB, DVNs, confirmations, options]`

#### Step 4: Update Contract Export

Make sure the contract export includes your new network:

```typescript
export default async function () {
  const connections = await generateConnectionsConfig(pathways);
  return {
    contracts: [
      { contract: baseSepContract },
      { contract: ethSepoliaContract },
      { contract: hoodi },
      { contract: arbitrumSepContract }, // ADD YOUR NEW NETWORK HERE
    ],
    connections,
  };
}
```

#### Step 5: Deploy

```bash
# Deploy to all networks
npx hardhat lz:deploy

# Or just your new network
npx hardhat lz:deploy --network arbitrum_sepolia
```

**Expected output:**

```
🚀 LayerZero OFT Deployment Started

📦 Deploying to base_sepolia...
✅ base_sepolia deployment completed

📦 Deploying to eth_sepolia...
✅ eth_sepolia deployment completed

📦 Deploying to hoodi...
✅ hoodi deployment completed

📦 Deploying to arbitrum_sepolia...
✅ arbitrum_sepolia deployment completed

✅ LayerZero OFT Deployment Completed
```

#### Step 6: Verify Deployment

```bash
# Check that deployment was created
ls -la deployments/arbitrum_sepolia/

# View contract address
cat deployments/arbitrum_sepolia/MyOFT.json | grep "address"
# Output: "address": "0x1234...",
```

### Understanding OFT vs OFTAdapter

#### MyOFT (Native OFT)

Creates a **new token** that is LayerZero-aware. Used for new token projects.

```typescript
arbitrum_sepolia: {
    eid: EndpointId.ARB_SEPOLIA_V2_TESTNET,
    url: '...',
    accounts,
    // NO oftAdapter = native OFT
}
```

#### MyOFTAdapter (Wrapper for Existing Token)

Wraps an **existing ERC20 token** to make it cross-chain. Used when you already have a token on one chain.

```typescript
arbitrum_sepolia: {
    eid: EndpointId.ARB_SEPOLIA_V2_TESTNET,
    url: '...',
    accounts,
    oftAdapter: {
        tokenAddress: '0xF42cA0145eD6E5e9324ed0Af8E476C748FfFcef8'  // REQUIRED
    }
}
```

### Testing Your New Network

Once deployed, test transfers:

```bash
# Send tokens FROM your new network
npx hardhat lz:oft:send \
  --src-eid 40231 \
  --dst-eid 40161 \
  --amount 50 \
  --to 0xc1390C02E5ee490bBdEa478AB9f9483967D0462A

# Send tokens TO your new network
npx hardhat lz:oft:send \
  --src-eid 40161 \
  --dst-eid 40231 \
  --amount 50 \
  --to 0xc1390C02E5ee490bBdEa478AB9f9483967D0462A

# Check peer configuration
npx hardhat lz:oft:peers --src-eid 40231
```

### Common Errors When Adding Networks

**Error: "EndpointId.NETWORK_V2_TESTNET is undefined"**

- Make sure you imported EndpointId from `@layerzerolabs/lz-definitions`

```typescript
import { EndpointId } from "@layerzerolabs/lz-definitions";
```

**Error: "Network arbitrum_sepolia not found"**

- Make sure network name in `lz:deploy --network arbitrum_sepolia` matches hardhat.config.ts key

**Error: "NoPeer" when sending tokens**

- Run `npx hardhat lz:deploy` again to set up peer connections

**Error: "Contract address undefined"**

- Make sure contract name in layerzero.config.ts matches `contracts/` filename

### File Checklist

After adding a new network, verify these files were updated:

- [ ] `hardhat.config.ts` - Network added with eid and url
- [ ] `layerzero.config.ts` - Contract definition added
- [ ] `layerzero.config.ts` - Pathways added for connections
- [ ] `layerzero.config.ts` - Export includes new contract
- [ ] `deployments/<network>/` - Folder created after deploy
- [ ] `deployments/<network>/MyOFT.json` - Contract artifact file exists

---

## 4. Network Details

| Chain        | EID   | Contract     | Type        |
| ------------ | ----- | ------------ | ----------- |
| Base Sepolia | 40245 | MyOFTAdapter | OFT Adapter |
| Eth Sepolia  | 40161 | MyOFT        | Native OFT  |
| Hoodi        | 40449 | MyOFT        | Native OFT  |

---

## 5. Cross-Chain Transfer

### Command Format

```bash
npx hardhat lz:oft:send \
  --src-eid <SOURCE_EID> \
  --dst-eid <DESTINATION_EID> \
  --amount <AMOUNT> \
  --to <RECIPIENT_ADDRESS>
```

### Example: Send 50 tokens from Eth Sepolia (40161) to Hoodi (40449)

```bash
npx hardhat lz:oft:send \
  --src-eid 40161 \
  --dst-eid 40449 \
  --amount 50 \
  --to 0xc1390C02E5ee490bBdEa478AB9f9483967D0462A
```

### What Happens:

1. **Quote Fee** - Calculate the LayerZero messaging fee
2. **Approve Tokens** - If needed (OFT Adapter only)
3. **Send Transaction** - Send tokens to LayerZero endpoint
4. **Relayers Process** - Off-chain relayers deliver the message
5. **Receive** - Destination chain receives and mints tokens

---

## 6. Deployment Artifacts

After deployment, each network has a `deployments/<network>/` folder:

```
deployments/
├── base_sepolia/
│   └── MyOFTAdapter.json      # Adapter contract ABI + address
├── eth_sepolia/
│   └── MyOFT.json             # OFT contract ABI + address
└── hoodi/
    └── MyOFT.json             # OFT contract ABI + address
```

---

## 7. Common Commands

```bash
# Deploy all contracts to all networks
npx hardhat lz:deploy

# Deploy to specific network
npx hardhat lz:deploy --network eth_sepolia
npx hardhat lz:deploy --network base_sepolia

# Alternative: Use standard hardhat deploy
npx hardhat deploy
npx hardhat deploy --network eth_sepolia

# Check OFT balance
npx hardhat --network eth_sepolia \
  eval "console.log(await ethers.getContractAt('MyOFT', '0x...').balanceOf('0x...'))"

# View configured peers
npx hardhat lz:oft:peers --src-eid 40161

# Send tokens
npx hardhat lz:oft:send --src-eid 40161 --dst-eid 40449 --amount 50 --to 0x...

# Check LayerZero scan
# Visit: https://testnet.layerzeroscan.com/
```

---

## 8. Common Issues & Solutions

### Issue 1: "OFT: undefined"

- **Cause**: No tokens on source chain
- **Solution**: Send tokens to the source OFT contract first

### Issue 2: "execution reverted"

- **Cause**: ERC20InsufficientBalance - sender has 0 tokens
- **Solution**: Fund your wallet with tokens on the source chain

### Issue 3: Address Changed After Deploy

- **Cause**: `skipIfAlreadyDeployed: false` in deploy scripts
- **Solution**: Change to `true` to keep same address on redeploy

### Issue 4: "NoPeer" Error

- **Cause**: Source and destination contracts not linked
- **Solution**: Run `npx hardhat deploy` to set up all peers

---

## 9. Security Levels (POC vs Production)

### Current POC Configuration

```typescript
([1, 1], // 1 block confirmation
  [["LayerZero Labs"], []]); // 1 DVN only
```

### Recommended Production Configuration

```typescript
([2, 2], // 2 block confirmations
  [["LayerZero Labs", "chainlink"], ["google-cloud"], 1]); // Multiple DVNs
```

To upgrade to production:

1. Update `layerzero.config.ts` with production DVN settings
2. Run `npx hardhat deploy` to apply new configuration

---

## 10. Workflow Summary

```
Setup
  ↓
Configure networks in hardhat.config.ts
  ↓
Define contracts in layerzero.config.ts
  ↓
Define pathways (connections) in layerzero.config.ts
  ↓
Deploy contracts: npx hardhat deploy
  ↓
Fund sender wallet with tokens on source chain
  ↓
Send cross-chain: npx hardhat lz:oft:send --src-eid X --dst-eid Y --amount Z --to ADDRESS
  ↓
Monitor on LayerZero Scan
```

---

## Files Modified for Hoodi Addition

1. **hardhat.config.ts** - Added hoodi network definition
2. **layerzero.config.ts** - Added hoodi contract and pathways
3. **deploy/MyOFT.ts** - No changes (auto-deployed to hoodi)

---

## Testing Transfers

Current state:

- ✅ Base Sepolia ↔ Eth Sepolia (configured)
- ✅ Base Sepolia ↔ Hoodi (configured)
- ✅ Eth Sepolia ↔ Hoodi (configured)

To test:

```bash
# Make sure sender has tokens first
npx hardhat lz:oft:send --src-eid 40161 --dst-eid 40449 --amount 1 --to 0x<ADDRESS>
```
