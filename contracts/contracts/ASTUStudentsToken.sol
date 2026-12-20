// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title ASTU Students Token (ASDT)
/// @notice Educational fixed-supply ERC-20 token for the CSEC-ASTU Blockchain Team.
///         This is a Sepolia testnet demonstration token, NOT an official
///         university-issued currency.
/// @dev The entire supply is minted once, in the constructor, to the deployer.
///      There is no external mint function, no owner and no admin role, so the
///      supply can never increase after deployment.
contract ASTUStudentsToken is ERC20 {
    /// @notice Fixed total supply: 100,000 ASDT with 18 decimals.
    uint256 public constant INITIAL_SUPPLY = 100_000 * 10 ** 18;

    constructor() ERC20("ASTU Students Token", "ASDT") {
        _mint(msg.sender, INITIAL_SUPPLY);
    }
}
