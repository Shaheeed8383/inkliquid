// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

/// Ink Liquid · ReceiptAnchor for Ink.
///
/// Once an hour the server publishes one Merkle root covering every sealed-trade receipt and proof
/// link created in that hour. Roots are write-once: nobody, including the owner, can change a batch
/// after it is anchored. The contract holds no money and accepts none.
contract ReceiptAnchor {
    struct Batch {
        uint248 root;
        uint32 count;
        uint64 time;
    }

    address public immutable owner;
    uint32 public lastBatch;
    uint64 public totalReceipts;
    mapping(uint32 => Batch) private batches;

    event Anchored(uint32 indexed batch, uint248 root, uint32 count);

    error NotOwner();
    error EmptyRoot();
    error EmptyBatch();
    error AlreadyAnchored();

    constructor() {
        owner = msg.sender;
    }

    /// Publish the root for one batch (UTC hour as YYYYMMDDHH). Owner only, once per batch.
    function anchor(uint32 batch, uint248 root, uint32 count) external {
        if (msg.sender != owner) revert NotOwner();
        if (root == 0) revert EmptyRoot();
        if (count == 0) revert EmptyBatch();
        if (batches[batch].root != 0) revert AlreadyAnchored();
        batches[batch] = Batch(root, count, uint64(block.timestamp));
        if (batch > lastBatch) lastBatch = batch;
        totalReceipts += count;
        emit Anchored(batch, root, count);
    }

    /// (root, number of receipts, block timestamp). Root is 0 if the batch was never anchored.
    function getAnchor(uint32 batch) external view returns (uint248, uint32, uint64) {
        Batch storage b = batches[batch];
        return (b.root, b.count, b.time);
    }
}
