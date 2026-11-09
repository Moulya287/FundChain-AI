// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract FundChain {
    struct Campaign {
        uint256 id;
        string title;
        address creator;
        uint256 goal;
        uint256 totalRaised;
        uint256 deadline;
        uint256 contributorCount;
        bool completed;
    }

    struct Milestone {
        string description;
        uint256 amount;
        string evidenceUrl;
        bytes32 evidenceHash;
        bool approved;
        bool released;
        bool exists;
    }

    uint256 public campaignCount;

    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => uint256) public milestoneCount;
    mapping(uint256 => mapping(uint256 => Milestone)) public milestones;
    mapping(uint256 => uint256) public totalMilestoneAllocation;
    mapping(uint256 => uint256) public totalReleased;

    // 🔥 THE AI ORACLE ADDRESS
    address public oracleAddress;

    event CampaignCreated(uint256 indexed campaignId, string title, address indexed creator, uint256 goal, uint256 deadline);
    event ContributionReceived(uint256 indexed campaignId, address indexed contributor, uint256 amount);
    event MilestoneCreated(uint256 indexed campaignId, uint256 indexed milestoneId, string description, uint256 amount);
    event FundsReleased(uint256 indexed campaignId, uint256 indexed milestoneId, uint256 amount);

    constructor(address _oracleAddress) {
        require(_oracleAddress != address(0), "Invalid Oracle Address");
        oracleAddress = _oracleAddress;
    }

    function createCampaign(string memory _title, uint256 _goal, uint256 _durationDays) external {
        require(bytes(_title).length > 0, "Title required");
        require(_goal > 0, "Goal must be greater than zero");
        require(_durationDays > 0, "Duration must be greater than zero");

        campaignCount++;
        campaigns[campaignCount] = Campaign({
            id: campaignCount,
            title: _title,
            creator: msg.sender,
            goal: _goal,
            totalRaised: 0,
            deadline: block.timestamp + (_durationDays * 1 days),
            contributorCount: 0,
            completed: false
        });

        emit CampaignCreated(campaignCount, _title, msg.sender, _goal, campaigns[campaignCount].deadline);
    }

    function contribute(uint256 _campaignId) external payable {
        require(_campaignId > 0 && _campaignId <= campaignCount, "Campaign does not exist");
        Campaign storage campaign = campaigns[_campaignId];
        require(block.timestamp < campaign.deadline, "Campaign has ended");
        require(msg.value > 0, "Contribution must be greater than zero");

        if (contributions[_campaignId][msg.sender] == 0) {
            campaign.contributorCount++;
        }

        contributions[_campaignId][msg.sender] += msg.value;
        campaign.totalRaised += msg.value;
        emit ContributionReceived(_campaignId, msg.sender, msg.value);
    }

    function createMilestone(uint256 _campaignId, string memory _description, uint256 _amount) external {
        require(_campaignId > 0 && _campaignId <= campaignCount, "Campaign does not exist");
        Campaign storage campaign = campaigns[_campaignId];
        require(msg.sender == campaign.creator, "Only creator can create milestones");
        require(totalMilestoneAllocation[_campaignId] + _amount <= campaign.goal, "Milestone allocation exceeds goal");

        milestoneCount[_campaignId]++;
        uint256 newMilestoneId = milestoneCount[_campaignId];

        milestones[_campaignId][newMilestoneId] = Milestone({
            description: _description,
            amount: _amount,
            evidenceUrl: "",
            evidenceHash: bytes32(0),
            approved: false,
            released: false,
            exists: true
        });

        totalMilestoneAllocation[_campaignId] += _amount;
        emit MilestoneCreated(_campaignId, newMilestoneId, _description, _amount);
    }

    // 🔥 THE AI ORACLE ESCROW FUNCTION 🔥
    function submitProofAndRelease(
        uint256 _campaignId,
        uint256 _milestoneId,
        string memory _evidenceUrl,
        bytes32 _evidenceHash,
        bytes memory _signature
    ) external {
        require(_campaignId > 0 && _campaignId <= campaignCount, "Campaign does not exist");
        Campaign storage campaign = campaigns[_campaignId];
        Milestone storage milestone = milestones[_campaignId][_milestoneId];

        require(msg.sender == campaign.creator, "Only creator can submit proof");
        require(milestone.exists, "Milestone does not exist");
        require(!milestone.released, "Funds already released");
        require(bytes(_evidenceUrl).length > 0, "Evidence URL cannot be empty");

        // 1. Reconstruct the EXACT message the Python AI Oracle signed
        // Format: "APPROVE:<campaignId>:<milestoneId>:<evidenceHashWithout0x>"
        string memory message = string(abi.encodePacked(
            "APPROVE:",
            _uintToString(_campaignId),
            ":",
            _uintToString(_milestoneId),
            ":",
            _bytes32ToHexString(_evidenceHash)
        ));

        bytes32 messageHash = keccak256(abi.encodePacked(
            "\x19Ethereum Signed Message:\n",
            _uintToString(bytes(message).length),
            message
        ));

        // 2. Cryptographically verify the signature came from the AI Oracle
        address signer = recoverSigner(messageHash, _signature);
        require(signer == oracleAddress, "Invalid AI Oracle Signature");

        // 3. Bind the verified evidence to the milestone
        milestone.evidenceUrl = _evidenceUrl;
        milestone.evidenceHash = _evidenceHash;

        // 4. Execute Automated Escrow Release
        require(campaign.totalRaised >= totalReleased[_campaignId] + milestone.amount, "Insufficient funds");

        milestone.approved = true;
        milestone.released = true;
        totalReleased[_campaignId] += milestone.amount;

        (bool success, ) = payable(campaign.creator).call{value: milestone.amount}("");
        require(success, "Fund transfer failed");

        emit FundsReleased(_campaignId, _milestoneId, milestone.amount);
    }

    // 🔧 HELPER FUNCTIONS
    function recoverSigner(bytes32 _ethSignedMessageHash, bytes memory _signature) internal pure returns (address) {
        (bytes32 r, bytes32 s, uint8 v) = splitSignature(_signature);
        return ecrecover(_ethSignedMessageHash, v, r, s);
    }

    function splitSignature(bytes memory sig) internal pure returns (bytes32 r, bytes32 s, uint8 v) {
        require(sig.length == 65, "invalid signature length");
        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
    }

    function _uintToString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) { digits++; temp /= 10; }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }

    function _bytes32ToHexString(bytes32 _bytes32) internal pure returns (string memory) {
        bytes memory bytesArray = new bytes(64);
        for (uint256 i = 0; i < 32; i++) {
            bytesArray[i * 2] = _toHexChar(uint8(_bytes32[i] >> 4));
            bytesArray[i * 2 + 1] = _toHexChar(uint8(_bytes32[i] & 0x0f));
        }
        return string(bytesArray);
    }

    function _toHexChar(uint8 b) internal pure returns (bytes1) {
        if (b < 10) return bytes1(uint8(b) + 0x30);
        else return bytes1(uint8(b) + 0x57);
    }
}