// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title BuildRegistry
 * @notice Public list of ERC-20 tokens that ASDT team members built themselves
 *         (with an AI coding agent) and submitted through the /build page.
 *
 * The registry only records submissions. Quality checks (ERC-20 behaviour,
 * Etherscan verification, risky functions) are run by the frontend and shown
 * as a report card, so they are always re-evaluated against the live contract.
 *
 * Anti-spam: the submitter must hold a non-zero balance of the token, and each
 * token can be registered once. No admin, no fees, no upgrade path.
 */
contract BuildRegistry {
    struct Entry {
        address submitter;
        uint64 registeredAt;
    }

    mapping(address token => Entry) private _entries;
    address[] private _tokens;

    event TokenRegistered(address indexed token, address indexed submitter);

    error NotAContract(address token);
    error AlreadyRegistered(address token);
    error NotATokenHolder(address token, address submitter);

    function register(address token) external {
        if (token.code.length == 0) revert NotAContract(token);
        if (_entries[token].submitter != address(0)) revert AlreadyRegistered(token);

        uint256 balance;
        try IERC20(token).balanceOf(msg.sender) returns (uint256 b) {
            balance = b;
        } catch {
            revert NotATokenHolder(token, msg.sender);
        }
        if (balance == 0) revert NotATokenHolder(token, msg.sender);

        _entries[token] = Entry({submitter: msg.sender, registeredAt: uint64(block.timestamp)});
        _tokens.push(token);
        emit TokenRegistered(token, msg.sender);
    }

    function isRegistered(address token) external view returns (bool) {
        return _entries[token].submitter != address(0);
    }

    function entryOf(address token) external view returns (Entry memory) {
        return _entries[token];
    }

    function tokenCount() external view returns (uint256) {
        return _tokens.length;
    }

    /// @notice Paginated list, oldest first.
    function getTokens(uint256 offset, uint256 limit) external view returns (address[] memory page) {
        uint256 n = _tokens.length;
        if (offset >= n) return new address[](0);
        uint256 end = offset + limit > n ? n : offset + limit;
        page = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) page[i - offset] = _tokens[i];
    }
}
