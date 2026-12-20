// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {CommunityToken} from "./CommunityToken.sol";

/// @title ASDTTokenFactory
/// @notice Lets anyone deploy a fixed-supply CommunityToken (ERC-20) and keeps
///         an on-chain registry of every token it created.
/// @dev No owner, no fees, no upgradeability. Inputs are bounded so the
///      registry stays clean and tokens stay wallet-compatible (MetaMask
///      accepts symbols of at most 11 characters).
contract ASDTTokenFactory {
    uint256 public constant MAX_NAME_LENGTH = 32;
    uint256 public constant MIN_SYMBOL_LENGTH = 2;
    uint256 public constant MAX_SYMBOL_LENGTH = 11;
    uint8 public constant MAX_DECIMALS = 18;
    /// @notice Max supply in whole tokens (scaled by 10**decimals on-chain).
    uint256 public constant MAX_WHOLE_SUPPLY = 1_000_000_000;

    address[] private _tokens;
    mapping(address => address[]) private _tokensByCreator;
    /// @notice True for every token deployed by this factory.
    mapping(address => bool) public isFactoryToken;

    event TokenCreated(
        address indexed token,
        address indexed creator,
        address indexed recipient,
        string name,
        string symbol,
        uint8 decimals,
        uint256 initialSupply
    );

    error InvalidName();
    error InvalidSymbol();
    error InvalidDecimals();
    error InvalidSupply();
    error InvalidRecipient();

    /// @param initialSupply Supply in base units (already scaled by decimals).
    function createToken(
        string calldata name,
        string calldata symbol,
        uint8 decimals,
        uint256 initialSupply,
        address recipient
    ) external returns (address token) {
        _validateName(bytes(name));
        _validateSymbol(bytes(symbol));
        if (decimals > MAX_DECIMALS) revert InvalidDecimals();
        if (initialSupply == 0 || initialSupply > MAX_WHOLE_SUPPLY * 10 ** decimals) revert InvalidSupply();
        if (recipient == address(0)) revert InvalidRecipient();

        token = address(new CommunityToken(name, symbol, decimals, initialSupply, recipient, msg.sender));
        _tokens.push(token);
        _tokensByCreator[msg.sender].push(token);
        isFactoryToken[token] = true;

        emit TokenCreated(token, msg.sender, recipient, name, symbol, decimals, initialSupply);
    }

    function tokenCount() external view returns (uint256) {
        return _tokens.length;
    }

    /// @notice Paginated registry read, oldest first.
    function getTokens(uint256 offset, uint256 limit) external view returns (address[] memory page) {
        uint256 total = _tokens.length;
        if (offset >= total) return new address[](0);
        uint256 end = offset + limit > total ? total : offset + limit;
        page = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) page[i - offset] = _tokens[i];
    }

    function getTokensByCreator(address creator) external view returns (address[] memory) {
        return _tokensByCreator[creator];
    }

    /// @dev 1..32 bytes; printable ASCII or UTF-8 (no control characters),
    ///      and must not start or end with a space.
    function _validateName(bytes calldata n) private pure {
        if (n.length == 0 || n.length > MAX_NAME_LENGTH) revert InvalidName();
        if (n[0] == 0x20 || n[n.length - 1] == 0x20) revert InvalidName();
        for (uint256 i = 0; i < n.length; i++) {
            uint8 c = uint8(n[i]);
            if (c < 0x20 || c == 0x7f) revert InvalidName();
        }
    }

    /// @dev 2..11 characters of A-Z or 0-9.
    function _validateSymbol(bytes calldata s) private pure {
        if (s.length < MIN_SYMBOL_LENGTH || s.length > MAX_SYMBOL_LENGTH) revert InvalidSymbol();
        for (uint256 i = 0; i < s.length; i++) {
            uint8 c = uint8(s[i]);
            bool ok = (c >= 0x41 && c <= 0x5a) || (c >= 0x30 && c <= 0x39);
            if (!ok) revert InvalidSymbol();
        }
    }
}
