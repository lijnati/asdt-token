// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title CommunityToken
/// @notice A fixed-supply ERC-20 created by a CSEC-ASTU team member through
///         ASDTTokenFactory. Educational Sepolia test token: not an official
///         currency of anyone.
/// @dev The whole supply is minted once in the constructor. There is no owner,
///      no mint and no burn function, so the supply can never change.
///      Metadata is kept in regular storage (not immutables) so every instance
///      has identical runtime bytecode, which lets Etherscan verify them all as
///      a "similar match" once one instance is verified.
contract CommunityToken is ERC20 {
    uint8 private _decimals;
    /// @notice Wallet that called the factory to create this token.
    address public creator;
    /// @notice Factory that deployed this token.
    address public factory;

    constructor(
        string memory name_,
        string memory symbol_,
        uint8 decimals_,
        uint256 initialSupply,
        address recipient,
        address creator_
    ) ERC20(name_, symbol_) {
        _decimals = decimals_;
        creator = creator_;
        factory = msg.sender;
        _mint(recipient, initialSupply);
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }
}
