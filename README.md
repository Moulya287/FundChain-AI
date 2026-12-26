# FundChain AI

### AI-Driven Smart Contract Oracle for Milestone-Based Crowdfunding

**FundChain AI** is a blockchain-based crowdfunding platform integrating smart contract escrow, AI-powered trust assessment, and cryptographically authenticated Oracle decisions to improve transparency and accountability in crowdfunding.

Unlike traditional crowdfunding platforms, FundChain AI uses milestone-based escrow management. Campaign creators submit evidence of milestone completion, which is evaluated by an off-chain AI verification service. The resulting decision is cryptographically signed by an Oracle and verified by the Solidity smart contract before eligible funds can be released.

## Live Deployment

| Component | Deployment |
|---|---|
| Frontend | https://fund-chain-ai.vercel.app/ |
| Backend API | https://fundchain-ai.onrender.com |
| API Documentation | https://fundchain-ai.onrender.com/docs |
| Blockchain | Ethereum Sepolia Testnet |
| Smart Contract | `0xb896626ece93fe5492e114a6863f505b4fdc3ec5` |
| Contract Explorer | https://sepolia.etherscan.io/address/0xb896626ece93fe5492e114a6863f505b4fdc3ec5 |

**Note:** The application currently uses Sepolia test ETH. It is a demonstration and research project, not a production financial platform.

---

## Problem Statement

Traditional crowdfunding platforms face challenges related to transparency, accountability, and verification of fund utilisation.

Major concerns include:

- Campaign creators may receive collected funds without completing their promised objectives.
- Contributors may have limited visibility into campaign progress.
- Manual milestone verification can be subjective.
- Blockchain cannot independently verify real-world activities.
- Campaign assessments may not adequately consider historical behaviour.

FundChain AI addresses these challenges by combining blockchain-based escrow management with AI-assisted milestone assessment and authenticated Oracle communication.

## Proposed Solution

The platform follows this workflow:

1. Campaign creators create campaigns with predefined funding goals and milestones.
2. Contributors deposit ETH into smart contract escrow.
3. Campaign creators submit milestone completion evidence.
4. The off-chain AI backend evaluates the submitted information.
5. The AI generates an approval or rejection decision.
6. The Oracle cryptographically signs the decision.
7. The Solidity smart contract verifies the Oracle signature.
8. Eligible funds are released when the required contract conditions are satisfied.

## Key Features

### 1. Decentralized Crowdfunding
- Create and explore crowdfunding campaigns.
- Define funding goals and campaign durations.
- Specify milestone-based fund allocations.
- Allow contributors to support campaigns using ETH.

### 2. Smart Contract-Based Escrow
- Hold contributions in the Solidity smart contract.
- Associate funds with predefined milestones.
- Control fund release through smart contract conditions.
- Release approved milestone allocations to campaign creators.

### 3. AI-Driven Milestone Assessment
- Process submitted milestone evidence.
- Validate proof text against milestone requirements.
- Perform invoice text consistency checks.
- Generate evidence hashes using SHA-256.
- Incorporate available campaign and milestone information into assessments.

### 4. AI Trust Assessment
The platform incorporates campaign behaviour and milestone outcomes into its trust-assessment approach.

Potential assessment parameters include:
- Previous milestone outcomes.
- Submission delays.
- Evidence consistency.
- Campaign progress.
- Historical verification results.

### 5. Cryptographically Authenticated Oracle
- Sign AI decisions using an Oracle private key.
- Bind decisions to campaign and milestone identifiers.
- Include evidence hashes in signed messages.
- Verify the signer through Solidity signature recovery.
- Prevent reuse of previously processed decisions through contract validation.

### 6. Campaign Success Prediction
A separate Random Forest model estimates campaign success probability using campaign-related input features.

This prediction is informational and does not independently authorize milestone fund release.

---

## System Architecture

FundChain AI consists of four main components.

### Frontend
**React, Vite and TypeScript**

Provides:
- Campaign creation and exploration.
- MetaMask wallet connectivity.
- ETH contribution functionality.
- Milestone proof submission.
- AI assessment display.
- Campaign and milestone tracking.

### Blockchain Layer
**Solidity, Hardhat and Viem**

Manages:
- Campaign creation.
- Contributor deposits.
- Escrow balances.
- Milestone allocations.
- Oracle authorization.
- Signature verification.
- Fund release conditions.

### AI Backend
**Python, FastAPI and Scikit-learn**

Handles:
- Campaign success prediction.
- Milestone evidence processing.
- Evidence consistency checks.
- SHA-256 hashing.
- AI decision generation.
- Oracle signing.

### Oracle Communication
The Oracle connects the off-chain AI service with the smart contract.

It signs structured decision messages, allowing the smart contract to authenticate the Oracle before executing eligible fund-release operations.

---

## AI Trust Engine

### A. Campaign Success Prediction

The Random Forest Classifier is trained using 5,000 synthetic campaign records.

Input features include:
- Funding progress.
- Days remaining.
- Number of backers.
- Approved milestones.
- Creator contribution.

The model produces a campaign success probability.

**Important:** Since the training data is synthetic, predictions require further evaluation using real-world datasets before they can be considered reliable.

### B. Dynamic Trust Assessment

The proposed temporal Trust Engine considers historical campaign behaviour, including:

| Parameter | Purpose |
|---|---|
| Milestone approval history | Tracks successful milestone outcomes |
| Rejection history | Tracks unsuccessful verification attempts |
| Submission delays | Evaluates completion timeliness |
| Evidence consistency | Checks information against requirements |
| Campaign activity | Evaluates progress over time |

### C. Evidence Consistency Checks

The current approach includes:

- **Proof Text Validation:** Checks submitted descriptions for meaningful and relevant information.
- **Keyword Matching:** Compares proof text with milestone descriptions.
- **Invoice Text Consistency:** Compares extracted invoice information with milestone requirements.
- **SHA-256 Evidence Hashing:** Generates hashes to identify identical files and bind Oracle decisions to submitted evidence.

These checks support evidence consistency and integrity. They cannot independently establish that a real-world activity was completed.

---

## Smart Contract Oracle

The Oracle authenticates off-chain AI decisions before the smart contract accepts them.

### Oracle Workflow

1. The creator submits milestone evidence.
2. The FastAPI backend processes the submission.
3. The AI generates an approval or rejection decision.
4. The backend constructs a structured decision message.
5. The Oracle signs the message using its private key.
6. The signed decision is submitted to the smart contract.
7. Solidity verifies the signature against the registered Oracle address.

### Cryptographic Technologies

- `eth-account` for Ethereum-compatible signing.
- `keccak256` for message hashing.
- `ecrecover` for signer recovery and verification.
- SHA-256 for evidence file hashing.

The signature authenticates the decision's origin and integrity. It does not independently prove that the AI assessment or submitted evidence is correct.

---

## Fund Release Mechanism

### Off-Chain Assessment

The AI backend evaluates the submitted milestone information and generates an Oracle decision.

### On-Chain Enforcement

The smart contract validates the authenticated decision and applicable milestone conditions before releasing funds.

These include:
- Valid Oracle signature.
- Correct campaign and milestone identifiers.
- Matching signed evidence hash.
- Decision replay protection.
- Milestone eligibility.
- Available escrow funds.
- Applicable milestone allocation limits.

Approved decisions can trigger eligible milestone fund releases. Rejected decisions do not authorize the release.

---

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript |
| Styling | CSS |
| Blockchain | Solidity, Ethereum Sepolia |
| Smart Contract Development | Hardhat |
| Blockchain Interaction | Viem |
| Wallet Integration | MetaMask |
| AI / Machine Learning | Python, Scikit-learn |
| ML Algorithm | Random Forest Classifier |
| Backend | FastAPI, Pydantic |
| Model Storage | Joblib |
| Cryptographic Signing | eth-account |
| Hashing | SHA-256, keccak256 |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Source Control | Git, GitHub |

---

## Project Structure

```text
FundChain-AI/
│
├── ai-backend/
│   ├── train_and_serve.py
│   ├── requirements.txt
│   ├── fundchain_model.joblib
│   ├── oracle_model.joblib
│   └── success_model.joblib
│
├── contracts/
│   └── FundChain.sol
│
├── scripts/
│   └── deploy.ts
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── pages/
│       ├── utils/
│       ├── App.tsx
│       ├── contract.ts
│       └── FundChainArtifact.json
│
├── test/
├── hardhat.config.ts
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

Install:
- Node.js and npm.
- Python 3.9 or later.
- Git.
- MetaMask browser extension.

### 1. Clone the Repository

```bash
git clone https://github.com/Moulya287/FundChain-AI.git
cd FundChain-AI
```

### 2. Install Blockchain Dependencies

```bash
npm install
```

### 3. Install Frontend Dependencies

```bash
cd frontend
npm install
```

Create a local `frontend/.env.local` file:

```env
VITE_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

### 4. Set Up the AI Backend

From the project root:

```bash
cd ai-backend
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```powershell
venv\Scripts\activate
```

**Mac/Linux:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create `ai-backend/.env`:

```env
ORACLE_PRIVATE_KEY=YOUR_ORACLE_PRIVATE_KEY
```

Never commit this file or share the private key.

Start the backend:

```bash
python -m uvicorn train_and_serve:app --reload --port 8000
```

The backend will be available at:

`http://localhost:8000`

API documentation:

`http://localhost:8000/docs`

### 5. Blockchain Deployment

The deployed demonstration uses Ethereum Sepolia.

The Hardhat configuration requires these secure environment variables:

- `SEPOLIA_RPC_URL`
- `SEPOLIA_PRIVATE_KEY`

Configure them through the Hardhat keystore rather than hardcoding private keys.

Compile contracts:

```bash
npx hardhat compile
```

Deploy using the configured Sepolia network:

```bash
npx hardhat run scripts/deploy.ts --build-profile production --network sepolia
```

The frontend contract configuration must point to the deployed contract address.

---

## Production Deployment

### Frontend – Vercel

The React frontend is hosted on Vercel.

- Root directory: `frontend`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

Production environment variable:

```env
VITE_API_URL=https://fundchain-ai.onrender.com
```

### Backend – Render

The FastAPI backend is hosted on Render.

- Root directory: `ai-backend`
- Build command: `pip install -r requirements.txt`
- Start command:

```bash
uvicorn train_and_serve:app --host 0.0.0.0 --port $PORT
```

Configure the following environment variable securely in Render:

```env
ORACLE_PRIVATE_KEY=YOUR_ORACLE_PRIVATE_KEY
```

The backend CORS configuration should allow the deployed frontend origin:

```python
allow_origins=["https://fund-chain-ai.vercel.app"],
```

---

## Security Considerations

- Never commit `.env` files or private keys.
- Keep deployment credentials in secure environment-variable storage or the Hardhat keystore.
- Do not expose private keys in source code, screenshots, documentation, or GitHub commits.
- Use Sepolia test ETH for demonstration.
- Verify smart contract conditions and Oracle signatures before fund-release operations.
- Conduct independent security audits and testing before considering mainnet deployment.

---

## Research Contributions

FundChain AI explores the integration of:

1. **Temporal Trust Assessment:** Evaluating campaign reliability using historical milestone behaviour.
2. **Evidence Consistency Analysis:** Applying hashing and structured checks to improve evidence integrity.
3. **AI-Driven Oracle Decisions:** Generating milestone approval or rejection decisions using off-chain AI.
4. **Cryptographic Decision Authentication:** Binding signed Oracle decisions to campaign milestones and submitted evidence.
5. **Automated Escrow Enforcement:** Enforcing authenticated decisions through Solidity smart contracts.

These contributions require further experimental evaluation to establish their effectiveness and research novelty.

---

## Future Enhancements

### 1. Advanced Evidence Verification
- Computer vision for image-content analysis.
- Vision-Language Models for evidence assessment.
- Advanced OCR and document understanding.
- Detection of manipulated or inconsistent evidence.

### 2. Decentralized Oracle Network
- Multiple independent verification nodes.
- Consensus-based Oracle decisions.
- Reduced dependence on a single Oracle operator.

### 3. Advanced Temporal Trust Modelling
- Time-series machine learning.
- Explainable AI.
- Trust-score stability and reliability evaluation.

### 4. Real-World Training Data
- Evaluate larger real-world crowdfunding datasets.
- Develop independently labelled milestone verification datasets.
- Compare multiple machine learning approaches.
- Measure false approval and false rejection rates.

### 5. Privacy-Preserving Verification
Explore Zero-Knowledge Proofs and privacy-preserving verification techniques.

### 6. Multimodal AI Verification
Combine image, invoice, document, and text analysis to provide more comprehensive milestone evidence assessments.

---

## Limitations

- The current Random Forest success prediction model uses synthetic training data.
- SHA-256 hashing identifies identical files but does not verify evidence truthfulness.
- Keyword matching and invoice consistency checks cannot independently prove real-world milestone completion.
- Oracle signatures authenticate the source and integrity of decisions, not their correctness.
- A single Oracle service introduces a central point of trust and potential failure.
- AI predictions can produce false approvals and false rejections.
- Further testing using independently labelled real-world evidence is necessary.

---

## License

This project is developed for educational and research purposes. A formal open-source license can be added when one is selected.
