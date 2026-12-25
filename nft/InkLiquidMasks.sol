// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title Ink Liquid Masks
/// @notice 777 collectible masks. Nothing here promises value, income or any rights beyond the artwork.
/// Not affiliated with Ink or Kraken.
contract InkLiquidMasks is ERC721, ERC2981, Ownable2Step {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 777;
    /// @notice Masks the owner may give away, for rewards. Part of the 777.
    uint256 public constant RESERVED = 27;
    /// @notice The royalty can never go above 5%.
    uint96 public constant MAX_ROYALTY = 500;

    /// @notice SHA-256 of the full, ordered list of artwork hashes, fixed before the first mint.
    bytes32 public immutable provenance;

    /// @notice Price of one mask in wei. The mint cannot open until it is set.
    uint256 public price;
    uint256 public maxPerWallet = 5;
    uint256 public totalSupply;
    uint256 public gifted;
    bool public earlyOpen;
    bool public mintOpen;
    bool public mintEnded;
    bool public drawn;
    bool public revealed;
    bool public frozen;
    /// @notice Random shift between mask number and artwork, drawn once after the mint ends.
    uint256 public shift;
    uint256 public revealBlock;

    string private _base;
    string private _hidden;
    string private _contractURI;

    mapping(address wallet => uint256) public minted;
    /// @notice Wallets that can buy while only early access is open.
    mapping(address wallet => bool) public early;

    event EarlyOpen(bool open);
    event MintOpen(bool open);
    event PriceSet(uint256 price);
    event MintEnded(uint256 supply);
    event Drawn(uint256 shift);
    event Frozen();
    event ContractURIUpdated();
    event BatchMetadataUpdate(uint256 fromTokenId, uint256 toTokenId);

    error NotOpen();
    error NotOnList();
    error SoldOut();
    error WrongPayment();
    error NoPrice();
    error SendFailed();
    error TooMany();
    error WrongStep();
    error IsFrozen();

    constructor(bytes32 provenance_, string memory hidden_, string memory contractURI_)
        ERC721("Ink Liquid Masks", "MASK")
        Ownable(msg.sender)
    {
        provenance = provenance_;
        _hidden = hidden_;
        _contractURI = contractURI_;
    }

    /* ---------- mint ---------- */

    /// @notice Buy one or more masks. Send exactly price * count, so a price change can never overcharge you.
    function mint(uint256 count) external payable {
        if (!mintOpen) {
            if (!earlyOpen) revert NotOpen();
            if (!early[msg.sender]) revert NotOnList();
        }
        if (count == 0 || minted[msg.sender] + count > maxPerWallet) revert TooMany();
        if (totalSupply + count > MAX_SUPPLY - (RESERVED - gifted)) revert SoldOut();
        if (msg.value != price * count) revert WrongPayment();
        minted[msg.sender] += count;
        uint256 first = totalSupply + 1;
        totalSupply += count;
        for (uint256 i; i < count; ++i) _safeMint(msg.sender, first + i);
    }

    /// @notice Give reserved masks away, for example to weekly winners.
    function gift(address[] calldata to) external onlyOwner {
        if (mintEnded) revert WrongStep();
        if (gifted + to.length > RESERVED) revert TooMany();
        gifted += to.length;
        for (uint256 i; i < to.length; ++i) _mint(to[i], ++totalSupply);
    }

    /* ---------- owner steps, in order ---------- */

    /// @notice Price in wei. It can only change while the mint is closed.
    function setPrice(uint256 price_) external onlyOwner {
        if (mintOpen || earlyOpen || mintEnded) revert WrongStep();
        price = price_;
        emit PriceSet(price_);
    }

    function setMaxPerWallet(uint256 max_) external onlyOwner {
        maxPerWallet = max_;
    }

    /// @notice Add or remove early access wallets.
    function setEarly(address[] calldata wallets, bool allowed) external onlyOwner {
        for (uint256 i; i < wallets.length; ++i) early[wallets[i]] = allowed;
    }

    /// @notice Open or close early access, for listed wallets only.
    function setEarlyOpen(bool open) external onlyOwner {
        if (mintEnded) revert WrongStep();
        if (open && price == 0) revert NoPrice();
        earlyOpen = open;
        emit EarlyOpen(open);
    }

    function setMintOpen(bool open) external onlyOwner {
        if (mintEnded) revert WrongStep();
        if (open && price == 0) revert NoPrice();
        mintOpen = open;
        emit MintOpen(open);
    }

    /// @notice Ends the mint for good. No more masks can ever be made.
    function endMint() external onlyOwner {
        if (mintEnded) revert WrongStep();
        earlyOpen = false;
        mintOpen = false;
        mintEnded = true;
        revealBlock = block.number + 5;
        emit MintEnded(totalSupply);
    }

    /// @notice Draws the random shift. Anyone can call this, and it only works once.
    function draw() external {
        if (!mintEnded || drawn || block.number <= revealBlock) revert WrongStep();
        bytes32 h = blockhash(revealBlock);
        // Block hashes are only kept for 256 blocks. If nobody called in time, pick a new block.
        if (h == bytes32(0)) {
            revealBlock = block.number + 5;
            return;
        }
        drawn = true;
        shift = uint256(keccak256(abi.encode(h, provenance))) % MAX_SUPPLY;
        emit Drawn(shift);
    }

    /// @notice Shows the art, once the shift is fixed.
    function reveal(string calldata base_) external onlyOwner {
        if (!drawn || revealed) revert WrongStep();
        revealed = true;
        _base = base_;
        if (totalSupply > 0) emit BatchMetadataUpdate(1, totalSupply);
    }

    /// @notice Move the art to a new address, until it is frozen.
    function setBase(string calldata base_) external onlyOwner {
        if (frozen) revert IsFrozen();
        if (!revealed) revert WrongStep();
        _base = base_;
        if (totalSupply > 0) emit BatchMetadataUpdate(1, totalSupply);
    }

    /// @notice Lock the art address forever.
    function freeze() external onlyOwner {
        if (!revealed) revert WrongStep();
        frozen = true;
        emit Frozen();
    }

    /// @notice Sends everything in the contract to the owner's wallet.
    function withdraw() external onlyOwner {
        (bool sent,) = payable(owner()).call{value: address(this).balance}("");
        if (!sent) revert SendFailed();
    }

    function setContractURI(string calldata uri) external onlyOwner {
        _contractURI = uri;
        emit ContractURIUpdated();
    }

    function setRoyalty(address to, uint96 basisPoints) external onlyOwner {
        if (basisPoints > MAX_ROYALTY) revert TooMany();
        if (basisPoints == 0) _deleteDefaultRoyalty();
        else _setDefaultRoyalty(to, basisPoints);
    }

    /* ---------- reading ---------- */

    function contractURI() external view returns (string memory) {
        return _contractURI;
    }

    /// @notice Which artwork a mask shows, from 0 to 776.
    function artOf(uint256 id) public view returns (uint256) {
        _requireOwned(id);
        if (!revealed) revert WrongStep();
        return (id - 1 + shift) % MAX_SUPPLY;
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        if (!revealed) return _hidden;
        return string.concat(_base, artOf(id).toString(), ".json");
    }

    function supportsInterface(bytes4 id) public view override(ERC721, ERC2981) returns (bool) {
        return id == 0x49064906 || super.supportsInterface(id);
    }
}
